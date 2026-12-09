package fr.epita.nutrivision.itadaki.domain.model;

import java.util.List;
import java.util.Objects;

public record RecipeSuggestion(
        String title,
        String description,
        List<String> ingredients,
        List<String> steps,
        Macros macros,
        double calories,
        String nutritionRationale,
        String source
) {
    public RecipeSuggestion {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Le titre de la recette est obligatoire.");
        }
        title = title.strip();
        description = description == null ? "" : description.strip();
        ingredients = ingredients == null ? List.of() : List.copyOf(ingredients);
        steps = steps == null ? List.of() : List.copyOf(steps);
        macros = Objects.requireNonNull(macros, "Les macros de la recette sont obligatoires.");
        calories = Macros.round1(Math.max(0.0, calories));
        nutritionRationale = nutritionRationale == null ? "" : nutritionRationale.strip();
        source = (source == null || source.isBlank()) ? "Coach NutriVision" : source.strip();
    }
}
