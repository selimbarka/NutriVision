package fr.epita.nutrivision.itadaki.adapters.storage;

import fr.epita.nutrivision.itadaki.domain.exception.ResourceNotFoundException;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalFileStorageAdapterTest {

    @TempDir
    Path tempDir;

    @Test
    void resizesLargeTransparentPngToMax1024Jpeg() throws Exception {
        LocalFileStorageAdapter adapter = new LocalFileStorageAdapter(tempDir.toString());
        byte[] largePng = createPng(2000, 1000);

        String path = adapter.store(largePng, "image/png");

        assertThat(path).endsWith(".jpg");
        StoredImage stored = adapter.load(path);
        assertThat(stored.contentType()).isEqualTo("image/jpeg");

        BufferedImage result = ImageIO.read(new ByteArrayInputStream(stored.bytes()));
        assertThat(result).isNotNull();
        assertThat(result.getWidth()).isEqualTo(1024);
        assertThat(result.getHeight()).isEqualTo(512);

        adapter.delete(path);
        assertThatThrownBy(() -> adapter.load(path))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rejectsNonImageMimeType() {
        LocalFileStorageAdapter adapter = new LocalFileStorageAdapter(tempDir.toString());

        assertThatThrownBy(() -> adapter.store(new byte[]{1, 2, 3}, "application/pdf"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Format d'image non supporté");
    }

    @Test
    void blocksPathTraversalOnLoad() {
        LocalFileStorageAdapter adapter = new LocalFileStorageAdapter(tempDir.toString());

        assertThatThrownBy(() -> adapter.load("../../etc/passwd"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private static byte[] createPng(int width, int height) throws Exception {
        BufferedImage img = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(40, 160, 90, 180));
        g.fillRect(0, 0, width, height);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }
}
