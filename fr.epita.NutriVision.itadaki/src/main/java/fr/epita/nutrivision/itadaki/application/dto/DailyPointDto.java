package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.DailyPoint;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

@Schema(description = "Point journalier pour la courbe d'évolution")
public record DailyPointDto(
        LocalDate date,
        double calories,
        double carbsG,
        double fatG,
        double proteinG,
        int mealCount
) {
    public static DailyPointDto from(DailyPoint point) {
        return new DailyPointDto(
                point.date(),
                point.calories(),
                point.macros().carbsG(),
                point.macros().fatG(),
                point.macros().proteinG(),
                point.mealCount()
        );
    }
}
