package fr.epita.nutrivision.itadaki.domain.port.out;

public interface ImageStoragePort {

    record StoredImage(byte[] bytes, String contentType) {
    }

    /** Valide, redimensionne (<= 1024px) et stocke l'image en JPEG. Renvoie le chemin relatif. */
    String store(byte[] rawBytes, String contentType);

    StoredImage load(String relativePath);

    void delete(String relativePath);
}
