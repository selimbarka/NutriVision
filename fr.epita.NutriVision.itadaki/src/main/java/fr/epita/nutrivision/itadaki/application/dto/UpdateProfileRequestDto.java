package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.ActivityLevel;
import fr.epita.nutrivision.itadaki.domain.model.NutritionGoal;
import fr.epita.nutrivision.itadaki.domain.model.Sex;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Mise à jour du profil nutritionnel")
public record UpdateProfileRequestDto(
        @NotBlank @Size(max = 100)
        @Schema(example = "Azzouz")
        String name,

        @DecimalMin("20.0") @DecimalMax("350.0")
        @Schema(example = "74.0")
        double weightKg,

        @DecimalMin("80.0") @DecimalMax("250.0")
        @Schema(example = "178.0")
        double heightCm,

        @Min(10) @Max(120)
        @Schema(example = "24")
        int age,

        @NotNull
        Sex sex,

        @NotNull
        ActivityLevel activityLevel,

        @NotNull
        NutritionGoal goal
) {
    public UserProfile toDomain() {
        return new UserProfile(null, name, weightKg, heightCm, age, sex, activityLevel, goal);
    }
}
