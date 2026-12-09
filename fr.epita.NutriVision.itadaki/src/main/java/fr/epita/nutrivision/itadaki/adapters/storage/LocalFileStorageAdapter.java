package fr.epita.nutrivision.itadaki.adapters.storage;

import fr.epita.nutrivision.itadaki.domain.exception.ResourceNotFoundException;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.InvalidMimeTypeException;
import org.springframework.util.MimeType;
import org.springframework.util.MimeTypeUtils;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.Set;
import java.util.UUID;

/**
 * Stockage local sur disque : valide le type MIME, redimensionne à max 1024px,
 * compresse en JPEG (qualité 0.85) et protège contre la traversée de répertoire.
 */
@Component
public class LocalFileStorageAdapter implements ImageStoragePort {

    static final int MAX_DIMENSION_PX = 1024;
    static final float JPEG_QUALITY = 0.85f;

    private static final Set<String> SUPPORTED_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );

    private final Path rootDir;

    public LocalFileStorageAdapter(@Value("${itadaki.upload-dir}") String uploadDir) {
        this.rootDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    @Override
    public String store(byte[] rawBytes, String contentType) {
        if (rawBytes == null || rawBytes.length == 0) {
            throw new IllegalArgumentException("Aucune image fournie.");
        }
        String normalizedType = normalizeMimeType(contentType);

        try {
            Files.createDirectories(rootDir);
            BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(rawBytes));
            if (decoded != null) {
                byte[] jpegBytes = resizeAndCompressToJpeg(decoded);
                String filename = UUID.randomUUID() + ".jpg";
                Files.write(rootDir.resolve(filename), jpegBytes);
                return filename;
            }
            // Fallback WebP si aucun plugin ImageIO WebP n'est présent dans le JRE
            if ("image/webp".equals(normalizedType) && looksLikeWebp(rawBytes)) {
                String filename = UUID.randomUUID() + ".webp";
                Files.write(rootDir.resolve(filename), rawBytes);
                return filename;
            }
            throw new IllegalArgumentException("Fichier image illisible ou corrompu.");
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible d'enregistrer l'image.", e);
        }
    }

    @Override
    public StoredImage load(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) {
            throw new ResourceNotFoundException("Chemin d'image invalide.");
        }
        Path target = rootDir.resolve(relativePath).normalize();
        if (!target.startsWith(rootDir) || !Files.isRegularFile(target) || !Files.isReadable(target)) {
            throw new ResourceNotFoundException("Fichier image introuvable : " + relativePath);
        }
        try {
            byte[] bytes = Files.readAllBytes(target);
            String type = relativePath.toLowerCase().endsWith(".webp") ? "image/webp" : "image/jpeg";
            return new StoredImage(bytes, type);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de lire l'image stockée.", e);
        }
    }

    @Override
    public void delete(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) {
            return;
        }
        Path target = rootDir.resolve(relativePath).normalize();
        if (!target.startsWith(rootDir)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // Nettoyage best-effort
        }
    }

    private static byte[] resizeAndCompressToJpeg(BufferedImage source) throws IOException {
        int srcW = source.getWidth();
        int srcH = source.getHeight();
        int targetW = srcW;
        int targetH = srcH;

        int maxSide = Math.max(srcW, srcH);
        if (maxSide > MAX_DIMENSION_PX) {
            double scale = (double) MAX_DIMENSION_PX / maxSide;
            targetW = Math.max(1, (int) Math.round(srcW * scale));
            targetH = Math.max(1, (int) Math.round(srcH * scale));
        }

        // Convertit vers RGB (aplatit la transparence PNG/GIF sur fond blanc pour JPEG)
        BufferedImage rgb = new BufferedImage(targetW, targetH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        try {
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, targetW, targetH);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.drawImage(source, 0, 0, targetW, targetH, null);
        } finally {
            g.dispose();
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) {
            ImageIO.write(rgb, "jpg", baos);
            return baos.toByteArray();
        }
        ImageWriter writer = writers.next();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();
            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(JPEG_QUALITY);
            }
            writer.write(null, new IIOImage(rgb, null, null), param);
        } finally {
            writer.dispose();
        }
        return baos.toByteArray();
    }

    private static String normalizeMimeType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            throw new IllegalArgumentException("Format d'image non supporté : type MIME manquant.");
        }
        try {
            MimeType parsed = MimeTypeUtils.parseMimeType(contentType);
            String normalized = (parsed.getType() + "/" + parsed.getSubtype()).toLowerCase();
            if (!SUPPORTED_TYPES.contains(normalized)) {
                throw new IllegalArgumentException(
                        "Format d'image non supporté (" + contentType + ") : JPEG, PNG, WebP ou GIF attendu.");
            }
            return normalized;
        } catch (InvalidMimeTypeException e) {
            throw new IllegalArgumentException("Format d'image invalide : " + contentType, e);
        }
    }

    private static boolean looksLikeWebp(byte[] bytes) {
        return bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
    }
}
