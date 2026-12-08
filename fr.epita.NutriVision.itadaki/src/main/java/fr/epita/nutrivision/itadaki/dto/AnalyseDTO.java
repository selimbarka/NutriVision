package fr.epita.nutrivision.itadaki.dto;

import fr.epita.nutrivision.itadaki.model.Analyse;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Analyse nutritionnelle d'une photo de plat")
public record AnalyseDTO(

        @Schema(description = "Identifiant de l'analyse", example = "1")
        Long id,

        @Schema(description = "Identifiant de la photo analysée", example = "1")
        Long photoId,

        @Schema(description = "Nom du plat identifié", example = "Pâtes carbonara")
        String nomPlat,

        @Schema(description = "Glucides estimés, en grammes", example = "75.0")
        Double glucides,

        @Schema(description = "Lipides estimés, en grammes", example = "22.5")
        Double lipides,

        @Schema(description = "Protéines estimées, en grammes", example = "25.0")
        Double proteines,

        @Schema(description = "Énergie estimée, en kcal", example = "610.0")
        Double calories,

        @Schema(description = "Date et heure de l'analyse", example = "2026-12-07T12:30:00")
        LocalDateTime dateAnalyse,

        @Schema(description = "true si cette analyse résulte d'une correction de l'utilisateur", example = "false")
        boolean corrigee
) {

    public static AnalyseDTO depuis(Analyse analyse) {
        return new AnalyseDTO(
                analyse.getId(),
                analyse.getPhoto().getId(),
                analyse.getNomPlat(),
                analyse.getGlucides(),
                analyse.getLipides(),
                analyse.getProteines(),
                analyse.getCalories(),
                analyse.getDateAnalyse(),
                analyse.isCorrigee());
    }
}
