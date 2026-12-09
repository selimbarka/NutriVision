package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.RecipeSuggestion;

public interface SuggestRecipeUseCase {
    RecipeSuggestion suggestRecipe(String userPreferences);
}
