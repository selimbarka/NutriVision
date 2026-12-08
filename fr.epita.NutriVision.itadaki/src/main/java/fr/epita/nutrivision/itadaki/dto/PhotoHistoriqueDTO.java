package fr.epita.nutrivision.itadaki.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Photo envoyée par l'utilisateur, avec toutes ses analyses")
public record PhotoHistoriqueDTO(

        @Schema(description = "Identifiant de la photo", example = "1")
        Long photoId,

        @Schema(description = "URL relative de l'image, utilisable dans une balise <img>",
                example = "/api/photos/1/image")
        String imageUrl,

        @Schema(description = "Date et heure d'envoi de la photo", example = "2026-12-07T12:29:58")
        LocalDateTime dateUpload,

        @Schema(description = "Analyses de la photo, de la plus récente (analyse en vigueur) à la plus ancienne")
        List<AnalyseDTO> analyses
) {

    /** URL servie par GET /api/photos/{id}/image (PhotoController). */
    public static String urlImage(Long photoId) {
        return "/api/photos/" + photoId + "/image";
    }
}
