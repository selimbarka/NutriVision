package fr.epita.nutrivision.itadaki.application.service;

import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import fr.epita.nutrivision.itadaki.domain.model.RecipeSuggestion;
import fr.epita.nutrivision.itadaki.domain.port.in.GetDashboardUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.SuggestRecipeUseCase;
import fr.epita.nutrivision.itadaki.domain.port.out.AiCoachPort;
import org.springframework.stereotype.Service;

@Service
public class CoachApplicationService implements SuggestRecipeUseCase {

    private final GetDashboardUseCase dashboardUseCase;
    private final AiCoachPort aiCoachPort;

    public CoachApplicationService(GetDashboardUseCase dashboardUseCase, AiCoachPort aiCoachPort) {
        this.dashboardUseCase = dashboardUseCase;
        this.aiCoachPort = aiCoachPort;
    }

    @Override
    public RecipeSuggestion suggestRecipe(String userPreferences) {
        DashboardSummary todaySummary = dashboardUseCase.getDashboard(1);
        return aiCoachPort.suggestRecipe(todaySummary, userPreferences);
    }
}
