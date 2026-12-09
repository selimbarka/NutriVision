package fr.epita.nutrivision.itadaki.domain.port.out;

import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MealRepositoryPort {
    Meal saveMealWithAnalysis(Meal meal, MealAnalysis initialAnalysis);
    MealAnalysis addAnalysis(Long mealId, MealAnalysis analysis);
    Optional<Meal> findById(Long mealId);
    List<Meal> findAllOrderByEatenAtDesc();
    List<Meal> findAllByEatenAtBetween(LocalDateTime start, LocalDateTime end);
    void deleteById(Long mealId);
    long count();
}
