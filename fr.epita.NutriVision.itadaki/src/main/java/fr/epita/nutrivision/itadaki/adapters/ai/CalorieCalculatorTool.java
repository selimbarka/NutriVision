package fr.epita.nutrivision.itadaki.adapters.ai;

import fr.epita.nutrivision.itadaki.domain.model.ActivityLevel;
import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.NutritionGoal;
import fr.epita.nutrivision.itadaki.domain.model.Sex;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

/**
 * Outils Spring AI locaux (@Tool) exposés au Coach Cuisine (modèle texte Llama 3.3 70B).
 * Délègue tous les calculs exacts à la couche domain (CalorieCalculator).
 */
@Component
public class CalorieCalculatorTool {

    private final CalorieCalculator calorieCalculator;

    public CalorieCalculatorTool(CalorieCalculator calorieCalculator) {
        this.calorieCalculator = calorieCalculator;
    }

    @Tool(name = "calculateCaloriesAtwater",
            description = "Calcule les calories exactes en kcal à partir des glucides, lipides et protéines en grammes selon la formule d'Atwater (4G + 4P + 9L).")
    public double calculateCaloriesAtwater(
            @ToolParam(description = "Glucides en grammes (>= 0)") double carbsG,
            @ToolParam(description = "Lipides en grammes (>= 0)") double fatG,
            @ToolParam(description = "Protéines en grammes (>= 0)") double proteinG) {
        return calorieCalculator.caloriesFrom(new Macros(Math.max(0, carbsG), Math.max(0, fatG), Math.max(0, proteinG)));
    }

    @Tool(name = "calculateDailyTargetTdee",
            description = "Calcule le métabolisme de base (BMR), le TDEE (Mifflin-St Jeor) et les objectifs journaliers en calories et macros.")
    public DailyTargets calculateDailyTargetTdee(
            @ToolParam(description = "Poids en kg") double weightKg,
            @ToolParam(description = "Taille en cm") double heightCm,
            @ToolParam(description = "Âge en années") int age,
            @ToolParam(description = "Sexe : MALE ou FEMALE") String sex,
            @ToolParam(description = "Activité : SEDENTARY, LIGHT, MODERATE, ACTIVE ou VERY_ACTIVE") String activityLevel,
            @ToolParam(description = "Objectif : LOSE, MAINTAIN ou GAIN") String goal) {
        UserProfile profile = new UserProfile(
                null,
                "Calcul outil",
                weightKg,
                heightCm,
                age,
                Sex.valueOf(sex.trim().toUpperCase()),
                ActivityLevel.valueOf(activityLevel.trim().toUpperCase()),
                NutritionGoal.valueOf(goal.trim().toUpperCase())
        );
        return calorieCalculator.calculateDailyTargets(profile);
    }
}
