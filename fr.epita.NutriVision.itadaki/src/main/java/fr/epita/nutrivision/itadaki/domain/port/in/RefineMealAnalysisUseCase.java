package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;

public interface RefineMealAnalysisUseCase {
    MealAnalysis refineMeal(Long mealId, String feedback);
}
