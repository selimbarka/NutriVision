package fr.epita.nutrivision.itadaki.domain.model;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

public record DashboardSummary(
        LocalDate today,
        DailyTargets targets,
        double consumedCalories,
        Macros consumedMacros,
        double remainingCalories,
        Macros remainingMacros,
        List<DailyPoint> history
) {
    public DashboardSummary {
        today = Objects.requireNonNull(today);
        targets = Objects.requireNonNull(targets);
        consumedMacros = Objects.requireNonNull(consumedMacros);
        remainingMacros = Objects.requireNonNull(remainingMacros);
        history = history == null ? List.of() : List.copyOf(history);
    }
}
