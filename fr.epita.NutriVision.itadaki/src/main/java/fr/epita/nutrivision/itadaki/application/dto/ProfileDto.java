package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.ActivityLevel;
import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.NutritionGoal;
import fr.epita.nutrivision.itadaki.domain.model.Sex;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Profil utilisateur et objectifs TDEE associés")
public record ProfileDto(
        Long id,
        String name,
        double weightKg,
        double heightCm,
        int age,
        Sex sex,
        ActivityLevel activityLevel,
        NutritionGoal goal,
        DailyTargetsDto targets
) {
    public static ProfileDto from(UserProfile profile, DailyTargets targets) {
        return new ProfileDto(
                profile.id(),
                profile.name(),
                profile.weightKg(),
                profile.heightCm(),
                profile.age(),
                profile.sex(),
                profile.activityLevel(),
                profile.goal(),
                DailyTargetsDto.from(targets)
        );
    }
}
