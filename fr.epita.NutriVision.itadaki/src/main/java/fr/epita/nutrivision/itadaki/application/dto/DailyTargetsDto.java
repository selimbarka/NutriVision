package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Objectifs journaliers calculés par l'équation de Mifflin-St Jeor")
public record DailyTargetsDto(
        @Schema(description = "Métabolisme de base (BMR) en kcal", example = "1674.0")
        double bmr,
        @Schema(description = "Dépense énergétique journalière totale (TDEE) en kcal", example = "2594.0")
        double tdee,
        @Schema(description = "Objectif calorique journalier ajusté selon l'objectif", example = "2594.0")
        double targetCalories,
        @Schema(description = "Objectif glucides (g/jour)", example = "291.8")
        double targetCarbsG,
        @Schema(description = "Objectif lipides (g/jour)", example = "86.5")
        double targetFatG,
        @Schema(description = "Objectif protéines (g/jour)", example = "162.1")
        double targetProteinG
) {
    public static DailyTargetsDto from(DailyTargets targets) {
        return new DailyTargetsDto(
                targets.bmr(),
                targets.tdee(),
                targets.targetCalories(),
                targets.targetMacros().carbsG(),
                targets.targetMacros().fatG(),
                targets.targetMacros().proteinG()
        );
    }
}
