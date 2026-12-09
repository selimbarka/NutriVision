package fr.epita.nutrivision.itadaki.domain.model;

import java.util.Objects;

public record UserProfile(
        Long id,
        String name,
        double weightKg,
        double heightCm,
        int age,
        Sex sex,
        ActivityLevel activityLevel,
        NutritionGoal goal
) {
    public UserProfile {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Le nom du profil est obligatoire.");
        }
        name = name.strip();
        if (weightKg < 20.0 || weightKg > 350.0) {
            throw new IllegalArgumentException("Le poids doit être compris entre 20 et 350 kg.");
        }
        if (heightCm < 80.0 || heightCm > 250.0) {
            throw new IllegalArgumentException("La taille doit être comprise entre 80 et 250 cm.");
        }
        if (age < 10 || age > 120) {
            throw new IllegalArgumentException("L'âge doit être compris entre 10 et 120 ans.");
        }
        sex = Objects.requireNonNull(sex, "Le sexe est obligatoire.");
        activityLevel = Objects.requireNonNull(activityLevel, "Le niveau d'activité est obligatoire.");
        goal = Objects.requireNonNull(goal, "L'objectif nutritionnel est obligatoire.");
    }

    public static UserProfile defaultProfile() {
        return new UserProfile(
                null,
                "Utilisateur NutriVision",
                70.0,
                175.0,
                25,
                Sex.MALE,
                ActivityLevel.MODERATE,
                NutritionGoal.MAINTAIN
        );
    }
}
