package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Version d'analyse nutritionnelle d'un repas")
public record MealAnalysisDto(
        @Schema(example = "1")
        Long id,

        @Schema(description = "Numéro de version (1 = initiale, 2+ = corrections)", example = "1")
        int version,

        @Schema(description = "Origine de cette version : AI_INITIAL, AI_REFINED ou USER_MANUAL")
        AnalysisSource source,

        @Schema(example = "Poke Bowl Saumon Avocat")
        String dishName,

        List<IngredientDto> ingredients,

        @Schema(description = "Glucides en grammes", example = "58.0")
        double carbsG,

        @Schema(description = "Lipides en grammes", example = "26.0")
        double fatG,

        @Schema(description = "Protéines en grammes", example = "36.2")
        double proteinG,

        @Schema(description = "Énergie exacte en kcal (Atwater : 4G + 4P + 9L)", example = "610.8")
        double calories,

        @Schema(description = "Conseil santé associé au plat")
        String healthTip,

        @Schema(description = "Indication ou note de correction fournie par l'utilisateur (null pour AI_INITIAL)")
        String userFeedback,

        LocalDateTime analyzedAt
) {
    public static MealAnalysisDto from(MealAnalysis analysis) {
        return new MealAnalysisDto(
                analysis.id(),
                analysis.version(),
                analysis.source(),
                analysis.dishName(),
                analysis.ingredients().stream().map(IngredientDto::from).toList(),
                analysis.macros().carbsG(),
                analysis.macros().fatG(),
                analysis.macros().proteinG(),
                analysis.calories(),
                analysis.healthTip(),
                analysis.userFeedback(),
                analysis.analyzedAt()
        );
    }
}
