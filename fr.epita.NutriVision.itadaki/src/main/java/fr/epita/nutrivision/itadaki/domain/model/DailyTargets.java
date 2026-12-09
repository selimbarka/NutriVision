package fr.epita.nutrivision.itadaki.domain.model;

import java.util.Objects;

public record DailyTargets(
        double bmr,
        double tdee,
        double targetCalories,
        Macros targetMacros
) {
    public DailyTargets {
        targetMacros = Objects.requireNonNull(targetMacros, "Les macros cibles sont obligatoires.");
    }
}
