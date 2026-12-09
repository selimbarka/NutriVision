package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;

import java.util.List;

public interface CorrectMealManuallyUseCase {

    record ManualCorrectionCommand(
            String dishName,
            Macros macros,
            List<Ingredient> ingredients,
            String healthTip,
            String note
    ) {
    }

    MealAnalysis correctManually(Long mealId, ManualCorrectionCommand command);
}
