package fr.epita.nutrivision.itadaki.domain.port.out;

import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import fr.epita.nutrivision.itadaki.domain.model.RecipeSuggestion;

public interface AiCoachPort {
    RecipeSuggestion suggestRecipe(DashboardSummary dashboard, String userPreferences);
}
