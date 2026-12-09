package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.Meal;

public interface AnalyzeMealUseCase {
    Meal analyzeNewMeal(byte[] imageBytes, String contentType, String userHint);
}
