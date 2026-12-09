package fr.epita.nutrivision.itadaki.domain.model;

import java.time.LocalDate;
import java.util.Objects;

public record DailyPoint(
        LocalDate date,
        double calories,
        Macros macros,
        int mealCount
) {
    public DailyPoint {
        date = Objects.requireNonNull(date, "La date est obligatoire.");
        macros = Objects.requireNonNull(macros, "Les macros sont obligatoires.");
    }
}
