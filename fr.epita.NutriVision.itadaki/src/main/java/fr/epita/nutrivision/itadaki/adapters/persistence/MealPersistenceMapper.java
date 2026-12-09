package fr.epita.nutrivision.itadaki.adapters.persistence;

import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.IngredientEmbeddable;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.MealAnalysisEntity;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.MealEntity;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.UserProfileEntity;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class MealPersistenceMapper {

    public Meal toDomain(MealEntity entity) {
        List<MealAnalysis> analyses = entity.getAnalyses().stream()
                .map(this::toDomain)
                .toList();
        return new Meal(entity.getId(), entity.getImagePath(), entity.getEatenAt(), analyses);
    }

    public MealAnalysis toDomain(MealAnalysisEntity entity) {
        List<Ingredient> ingredients = entity.getIngredients().stream()
                .map(i -> new Ingredient(
                        i.getName(),
                        i.getQuantityGrams(),
                        new Macros(i.getCarbsG(), i.getFatG(), i.getProteinG()),
                        i.getCalories()
                ))
                .toList();
        return new MealAnalysis(
                entity.getId(),
                entity.getVersion(),
                entity.getSource(),
                entity.getDishName(),
                ingredients,
                new Macros(entity.getCarbsG(), entity.getFatG(), entity.getProteinG()),
                entity.getCalories(),
                entity.getHealthTip(),
                entity.getUserFeedback(),
                entity.getAnalyzedAt()
        );
    }

    public MealAnalysisEntity toEntity(MealAnalysis analysis) {
        MealAnalysisEntity entity = new MealAnalysisEntity();
        entity.setVersion(analysis.version());
        entity.setSource(analysis.source());
        entity.setDishName(analysis.dishName());
        entity.setCarbsG(analysis.macros().carbsG());
        entity.setFatG(analysis.macros().fatG());
        entity.setProteinG(analysis.macros().proteinG());
        entity.setCalories(analysis.calories());
        entity.setHealthTip(analysis.healthTip());
        entity.setUserFeedback(analysis.userFeedback());
        entity.setAnalyzedAt(analysis.analyzedAt());

        List<IngredientEmbeddable> ingredientEntities = new ArrayList<>();
        for (Ingredient ingredient : analysis.ingredients()) {
            ingredientEntities.add(new IngredientEmbeddable(
                    ingredient.name(),
                    ingredient.quantityGrams(),
                    ingredient.macros().carbsG(),
                    ingredient.macros().fatG(),
                    ingredient.macros().proteinG(),
                    ingredient.calories()
            ));
        }
        entity.setIngredients(ingredientEntities);
        return entity;
    }

    public UserProfile toDomain(UserProfileEntity entity) {
        return new UserProfile(
                entity.getId(),
                entity.getName(),
                entity.getWeightKg(),
                entity.getHeightCm(),
                entity.getAge(),
                entity.getSex(),
                entity.getActivityLevel(),
                entity.getGoal()
        );
    }

    public void copyToEntity(UserProfile domain, UserProfileEntity entity) {
        entity.setName(domain.name());
        entity.setWeightKg(domain.weightKg());
        entity.setHeightCm(domain.heightCm());
        entity.setAge(domain.age());
        entity.setSex(domain.sex());
        entity.setActivityLevel(domain.activityLevel());
        entity.setGoal(domain.goal());
    }
}
