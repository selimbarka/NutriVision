package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.Meal;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Résumé d'un repas dans la galerie d'historique")
public record MealSummaryDto(
        Long id,
        String imageUrl,
        LocalDateTime eatenAt,
        int versionsCount,
        MealAnalysisDto currentAnalysis
) {
    public static MealSummaryDto from(Meal meal) {
        return new MealSummaryDto(
                meal.id(),
                "/api/meals/" + meal.id() + "/image",
                meal.eatenAt(),
                meal.analyses().size(),
                meal.latestAnalysis().map(MealAnalysisDto::from).orElse(null)
        );
    }
}
