package fr.epita.nutrivision.itadaki.domain.service;

import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Sex;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;

import java.util.List;
import java.util.Objects;

/**
 * Service de domaine pur pour tous les calculs énergétiques :
 * - Formule d'Atwater : 4 kcal/g glucides, 4 kcal/g protéines, 9 kcal/g lipides
 * - Somme nutritionnelle par ingrédients
 * - BMR & TDEE via l'équation de Mifflin-St Jeor
 */
public class CalorieCalculator {

    public static final double KCAL_PER_GRAM_CARBS = 4.0;
    public static final double KCAL_PER_GRAM_PROTEIN = 4.0;
    public static final double KCAL_PER_GRAM_FAT = 9.0;
    public static final double MIN_SAFE_DAILY_KCAL = 1200.0;

    public record NutritionTotals(Macros macros, double calories) {
    }

    /** Formule d'Atwater exacte : 4G + 4P + 9L. */
    public double caloriesFrom(Macros macros) {
        Objects.requireNonNull(macros, "Les macros sont obligatoires.");
        double kcal = macros.carbsG() * KCAL_PER_GRAM_CARBS
                + macros.proteinG() * KCAL_PER_GRAM_PROTEIN
                + macros.fatG() * KCAL_PER_GRAM_FAT;
        return Macros.round1(kcal);
    }

    public double caloriesFrom(double carbsG, double fatG, double proteinG) {
        return caloriesFrom(new Macros(carbsG, fatG, proteinG));
    }

    /** Somme les macronutriments d'une liste d'ingrédients et recalcule les calories Atwater. */
    public NutritionTotals sumIngredients(List<Ingredient> ingredients) {
        if (ingredients == null || ingredients.isEmpty()) {
            return new NutritionTotals(Macros.ZERO, 0.0);
        }
        double carbs = 0.0;
        double fat = 0.0;
        double protein = 0.0;
        for (Ingredient ingredient : ingredients) {
            if (ingredient != null && ingredient.macros() != null) {
                carbs += ingredient.macros().carbsG();
                fat += ingredient.macros().fatG();
                protein += ingredient.macros().proteinG();
            }
        }
        Macros totalMacros = new Macros(carbs, fat, protein);
        return new NutritionTotals(totalMacros, caloriesFrom(totalMacros));
    }

    /** Reconstruit un ingrédient avec des calories garanties cohérentes selon Atwater. */
    public Ingredient normalizeIngredient(String name, double quantityGrams, Macros macros) {
        return new Ingredient(name, quantityGrams, macros, caloriesFrom(macros));
    }

    /**
     * Calcule BMR, TDEE (Mifflin-St Jeor), objectif calorique journalier et répartition cible
     * des macronutriments (45 % glucides, 30 % lipides, 25 % protéines).
     */
    public DailyTargets calculateDailyTargets(UserProfile profile) {
        Objects.requireNonNull(profile, "Le profil utilisateur est obligatoire.");
        double sexOffset = profile.sex() == Sex.MALE ? 5.0 : -161.0;
        double bmr = 10.0 * profile.weightKg()
                + 6.25 * profile.heightCm()
                - 5.0 * profile.age()
                + sexOffset;
        double roundedBmr = Math.round(bmr);
        double tdee = Math.round(bmr * profile.activityLevel().multiplier());
        double targetCalories = Math.max(MIN_SAFE_DAILY_KCAL, Math.round(tdee + profile.goal().calorieDelta()));

        double carbsG = Macros.round1((targetCalories * 0.45) / KCAL_PER_GRAM_CARBS);
        double fatG = Macros.round1((targetCalories * 0.30) / KCAL_PER_GRAM_FAT);
        double proteinG = Macros.round1((targetCalories * 0.25) / KCAL_PER_GRAM_PROTEIN);

        return new DailyTargets(
                roundedBmr,
                tdee,
                targetCalories,
                new Macros(carbsG, fatG, proteinG)
        );
    }
}
