package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.RecipeSuggestion;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Recette équilibrée suggérée par le Coach Cuisine selon les macros restantes")
public record RecipeSuggestionDto(
        String title,
        String description,
        List<String> ingredients,
        List<String> steps,
        double carbsG,
        double fatG,
        double proteinG,
        double calories,
        String nutritionRationale,
        String source
) {
    public static RecipeSuggestionDto from(RecipeSuggestion suggestion) {
        return new RecipeSuggestionDto(
                suggestion.title(),
                suggestion.description(),
                suggestion.ingredients(),
                suggestion.steps(),
                suggestion.macros().carbsG(),
                suggestion.macros().fatG(),
                suggestion.macros().proteinG(),
                suggestion.calories(),
                suggestion.nutritionRationale(),
                suggestion.source()
        );
    }
}
