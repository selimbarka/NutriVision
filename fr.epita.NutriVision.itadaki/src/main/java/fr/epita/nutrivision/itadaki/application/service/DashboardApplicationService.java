package fr.epita.nutrivision.itadaki.application.service;

import fr.epita.nutrivision.itadaki.domain.model.DailyPoint;
import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.in.GetDashboardUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.ManageUserProfileUseCase;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardApplicationService implements GetDashboardUseCase {

    private final MealRepositoryPort mealRepository;
    private final ManageUserProfileUseCase profileUseCase;

    public DashboardApplicationService(MealRepositoryPort mealRepository,
                                       ManageUserProfileUseCase profileUseCase) {
        this.mealRepository = mealRepository;
        this.profileUseCase = profileUseCase;
    }

    @Override
    public DashboardSummary getDashboard(int days) {
        int clampedDays = Math.max(1, Math.min(days, 30));
        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(clampedDays - 1L);

        DailyTargets targets = profileUseCase.getDailyTargets();
        List<Meal> meals = mealRepository.findAllByEatenAtBetween(
                startDate.atStartOfDay(),
                today.atTime(LocalTime.MAX)
        );

        Map<LocalDate, DailyAccumulator> byDay = new LinkedHashMap<>();
        for (int i = 0; i < clampedDays; i++) {
            byDay.put(startDate.plusDays(i), new DailyAccumulator());
        }

        // Règle métier : seule la dernière version (analyse en vigueur) de chaque repas compte
        for (Meal meal : meals) {
            LocalDate date = meal.eatenAt().toLocalDate();
            DailyAccumulator acc = byDay.get(date);
            if (acc == null) {
                continue;
            }
            meal.latestAnalysis().ifPresent(acc::add);
        }

        List<DailyPoint> history = new ArrayList<>(clampedDays);
        for (var entry : byDay.entrySet()) {
            DailyAccumulator acc = entry.getValue();
            history.add(new DailyPoint(
                    entry.getKey(),
                    Macros.round1(acc.calories),
                    acc.macros,
                    acc.mealCount
            ));
        }

        DailyPoint todayPoint = history.getLast();
        double remainingCalories = Macros.round1(Math.max(0.0, targets.targetCalories() - todayPoint.calories()));
        Macros remainingMacros = todayPoint.macros().remainingAgainst(targets.targetMacros());

        return new DashboardSummary(
                today,
                targets,
                todayPoint.calories(),
                todayPoint.macros(),
                remainingCalories,
                remainingMacros,
                history
        );
    }

    private static final class DailyAccumulator {
        double calories = 0.0;
        Macros macros = Macros.ZERO;
        int mealCount = 0;

        void add(MealAnalysis analysis) {
            this.calories += analysis.calories();
            this.macros = this.macros.add(analysis.macros());
            this.mealCount++;
        }
    }
}
