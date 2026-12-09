package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;

import java.util.List;

public interface GetMealHistoryUseCase {
    List<Meal> listMeals();
    Meal getMeal(Long mealId);
    void deleteMeal(Long mealId);
    StoredImage getMealImage(Long mealId);
}
