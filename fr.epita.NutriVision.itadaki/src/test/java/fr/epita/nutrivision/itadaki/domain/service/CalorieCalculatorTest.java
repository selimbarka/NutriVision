package fr.epita.nutrivision.itadaki.domain.service;

import fr.epita.nutrivision.itadaki.domain.model.ActivityLevel;
import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.model.NutritionGoal;
import fr.epita.nutrivision.itadaki.domain.model.Sex;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CalorieCalculatorTest {

    private final CalorieCalculator calculator = new CalorieCalculator();

    @Test
    void caloriesFromFollowsAtwaterFormula() {
        // 4*50 + 4*30 + 9*20 = 200 + 120 + 180 = 500 kcal
        double kcal = calculator.caloriesFrom(new Macros(50.0, 20.0, 30.0));
        assertThat(kcal).isEqualTo(500.0);
    }

    @Test
    void sumIngredientsAggregatesMacrosAndRecalculatesCalories() {
        Ingredient rice = calculator.normalizeIngredient("Riz basmati", 150, new Macros(42.0, 0.5, 4.0));
        Ingredient chicken = calculator.normalizeIngredient("Poulet grillé", 120, new Macros(0.0, 4.5, 36.0));

        var totals = calculator.sumIngredients(List.of(rice, chicken));

        assertThat(totals.macros()).isEqualTo(new Macros(42.0, 5.0, 40.0));
        // 4*42 + 4*40 + 9*5 = 168 + 160 + 45 = 373
        assertThat(totals.calories()).isEqualTo(373.0);
    }

    @Test
    void calculateDailyTargetsUsesMifflinStJeorForMaleAndFemale() {
        UserProfile male = new UserProfile(
                1L, "Alex", 75.0, 180.0, 30,
                Sex.MALE, ActivityLevel.MODERATE, NutritionGoal.MAINTAIN
        );
        // BMR = 10*75 + 6.25*180 - 5*30 + 5 = 750 + 1125 - 150 + 5 = 1730
        // TDEE = round(1730 * 1.55) = 2682
        DailyTargets maleTargets = calculator.calculateDailyTargets(male);
        assertThat(maleTargets.bmr()).isEqualTo(1730.0);
        assertThat(maleTargets.tdee()).isEqualTo(2682.0);
        assertThat(maleTargets.targetCalories()).isEqualTo(2682.0);
        assertThat(maleTargets.targetMacros().proteinG()).isPositive();

        UserProfile femaleLoss = new UserProfile(
                2L, "Camille", 55.0, 165.0, 28,
                Sex.FEMALE, ActivityLevel.LIGHT, NutritionGoal.LOSE
        );
        // BMR = 550 + 1031.25 - 140 - 161 = 1280.25 -> 1280
        // TDEE = round(1280.25 * 1.375) = 1760 ; LOSE (-400) -> 1360
        DailyTargets femaleTargets = calculator.calculateDailyTargets(femaleLoss);
        assertThat(femaleTargets.bmr()).isEqualTo(1280.0);
        assertThat(femaleTargets.tdee()).isEqualTo(1760.0);
        assertThat(femaleTargets.targetCalories()).isEqualTo(1360.0);
    }

    @Test
    void calculateDailyTargetsEnforcesSafeMinimumCalories() {
        UserProfile smallSedentaryLoss = new UserProfile(
                3L, "Mini", 42.0, 150.0, 60,
                Sex.FEMALE, ActivityLevel.SEDENTARY, NutritionGoal.LOSE
        );
        DailyTargets targets = calculator.calculateDailyTargets(smallSedentaryLoss);
        assertThat(targets.targetCalories()).isGreaterThanOrEqualTo(CalorieCalculator.MIN_SAFE_DAILY_KCAL);
    }

    @Test
    void mealReturnsLatestAnalysisByHighestVersion() {
        LocalDateTime now = LocalDateTime.now();
        MealAnalysis v1 = new MealAnalysis(1L, 1, AnalysisSource.AI_INITIAL, "Pâtes", List.of(),
                new Macros(70, 20, 20), 540, "Conseil 1", null, now.minusMinutes(5));
        MealAnalysis v2 = new MealAnalysis(2L, 2, AnalysisSource.AI_REFINED, "Risotto", List.of(),
                new Macros(60, 15, 12), 423, "Conseil 2", "C'est un risotto", now);

        Meal meal = new Meal(10L, "abc.jpg", now.minusMinutes(5), List.of(v1, v2));

        assertThat(meal.latestAnalysis()).contains(v2);
        assertThat(meal.nextVersion()).isEqualTo(3);
    }

    @Test
    void macrosRejectNegativeValues() {
        assertThatThrownBy(() -> new Macros(-1.0, 10.0, 10.0))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
