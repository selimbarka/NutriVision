package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.Meal;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Détail complet d'un repas avec toutes ses versions d'analyses")
public record MealDetailDto(
        @Schema(example = "1")
        Long id,

        @Schema(example = "/api/meals/1/image")
        String imageUrl,

        LocalDateTime eatenAt,

        @Schema(description = "Analyse actuellement en vigueur (dernière version)")
        MealAnalysisDto currentAnalysis,

        @Schema(description = "Toutes les versions d'analyses, de la plus récente à la plus ancienne")
        List<MealAnalysisDto> analyses
) {
    public static MealDetailDto from(Meal meal) {
        List<MealAnalysisDto> all = meal.analyses().stream().map(MealAnalysisDto::from).toList();
        return new MealDetailDto(
                meal.id(),
                "/api/meals/" + meal.id() + "/image",
                meal.eatenAt(),
                all.isEmpty() ? null : all.getFirst(),
                all
        );
    }
}
