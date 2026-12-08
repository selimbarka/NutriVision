package fr.epita.nutrivision.itadaki.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.InvalidMimeTypeException;
import org.springframework.util.MimeType;
import org.springframework.util.MimeTypeUtils;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;

/**
 * Stocke les photos sur disque pour pouvoir les renvoyer au modèle lors d'une correction.
 * Le chemin enregistré en base est relatif au dossier d'upload.
 */
@Service
public class StockagePhotoService {

    /** Formats d'image acceptés par les modèles vision de Groq. */
    private static final Map<String, String> EXTENSION_PAR_TYPE = Map.of(
            "image/jpeg", "jpg",
            "image/jpg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            "image/gif", "gif");

    public record ImageStockee(Resource contenu, MimeType typeMime) {
    }

    private final Path dossier;

    public StockagePhotoService(@Value("${itadaki.upload-dir}") String dossier) {
        this.dossier = Path.of(dossier).toAbsolutePath().normalize();
    }

    /** Enregistre l'image et renvoie son chemin relatif au dossier d'upload. */
    public String enregistrer(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Aucune image fournie.");
        }
        String extension = extensionPour(image.getContentType());
        String nomFichier = UUID.randomUUID() + "." + extension;
        // Copie (et non transferTo) : le fichier temporaire reste lisible pour l'analyse
        try (InputStream contenu = image.getInputStream()) {
            Files.createDirectories(dossier);
            Files.copy(contenu, dossier.resolve(nomFichier));
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible d'enregistrer l'image.", e);
        }
        return nomFichier;
    }

    public ImageStockee charger(String chemin) {
        Path fichier = dossier.resolve(chemin).normalize();
        if (!fichier.startsWith(dossier) || !Files.isReadable(fichier)) {
            throw new IllegalStateException("Fichier image introuvable : " + chemin);
        }
        String extension = StringUtils.getFilenameExtension(chemin);
        MimeType typeMime = "jpg".equals(extension)
                ? MimeTypeUtils.IMAGE_JPEG
                : MimeType.valueOf("image/" + extension);
        return new ImageStockee(new FileSystemResource(fichier), typeMime);
    }

    public void supprimer(String chemin) {
        try {
            Files.deleteIfExists(dossier.resolve(chemin).normalize());
        } catch (IOException e) {
            // Sans conséquence : au pire un fichier orphelin reste dans le dossier
        }
    }

    private static String extensionPour(String contentType) {
        String type;
        try {
            MimeType mimeType = MimeTypeUtils.parseMimeType(contentType);
            type = mimeType.getType() + "/" + mimeType.getSubtype();
        } catch (InvalidMimeTypeException e) {
            type = null;
        }
        String extension = type == null ? null : EXTENSION_PAR_TYPE.get(type.toLowerCase());
        if (extension == null) {
            throw new IllegalArgumentException(
                    "Format d'image non supporté (" + contentType + ") : JPEG, PNG, WebP ou GIF attendu.");
        }
        return extension;
    }
}
