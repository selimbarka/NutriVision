package fr.epita.nutrivision.itadaki.domain.model;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

public record MealAnalysis(
        Long id,
        int version,
        AnalysisSource source,
        String dishName,
        List<Ingredient> ingredients,
        Macros macros,
        double calories,
        String healthTip,
        String userFeedback,
        LocalDateTime analyzedAt
) {
    public MealAnalysis {
        if (version < 1) {
            throw new IllegalArgumentException("Le numéro de version doit être >= 1.");
        }
        source = Objects.requireNonNull(source, "La source d'analyse est obligatoire.");
        if (dishName == null || dishName.isBlank()) {
            throw new IllegalArgumentException("Le nom du plat est obligatoire.");
        }
        dishName = dishName.strip();
        ingredients = ingredients == null ? List.of() : List.copyOf(ingredients);
        macros = Objects.requireNonNull(macros, "Les macros sont obligatoires.");
        if (Double.isNaN(calories) || Double.isInfinite(calories) || calories < 0.0) {
            throw new IllegalArgumentException("Les calories doivent être positives ou nulles.");
        }
        calories = Macros.round1(calories);
        healthTip = healthTip == null ? "" : healthTip.strip();
        userFeedback = (userFeedback == null || userFeedback.isBlank()) ? null : userFeedback.strip();
        analyzedAt = Objects.requireNonNull(analyzedAt, "La date d'analyse est obligatoire.");
    }
}
