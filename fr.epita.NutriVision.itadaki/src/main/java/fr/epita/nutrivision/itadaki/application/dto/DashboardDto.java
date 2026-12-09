package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;
import java.util.List;

@Schema(description = "Tableau de bord nutritionnel du jour et courbe d'évolution sur N jours")
public record DashboardDto(
        LocalDate today,
        DailyTargetsDto targets,
        double consumedCalories,
        double consumedCarbsG,
        double consumedFatG,
        double consumedProteinG,
        double remainingCalories,
        double remainingCarbsG,
        double remainingFatG,
        double remainingProteinG,
        List<DailyPointDto> history
) {
    public static DashboardDto from(DashboardSummary summary) {
        return new DashboardDto(
                summary.today(),
                DailyTargetsDto.from(summary.targets()),
                summary.consumedCalories(),
                summary.consumedMacros().carbsG(),
                summary.consumedMacros().fatG(),
                summary.consumedMacros().proteinG(),
                summary.remainingCalories(),
                summary.remainingMacros().carbsG(),
                summary.remainingMacros().fatG(),
                summary.remainingMacros().proteinG(),
                summary.history().stream().map(DailyPointDto::from).toList()
        );
    }
}
