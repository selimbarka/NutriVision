package fr.epita.nutrivision.itadaki.infra.config;

import fr.epita.nutrivision.itadaki.adapters.storage.LocalFileStorageAdapter;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.port.out.UserProfileRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DataSeederTest {

    @TempDir
    Path tempDir;

    @Test
    void seedsDefaultProfileAndSixMealsWithRefinedVersionWhenDatabaseIsEmpty() {
        UserProfileRepositoryPort profileRepo = mock(UserProfileRepositoryPort.class);
        MealRepositoryPort mealRepo = mock(MealRepositoryPort.class);
        LocalFileStorageAdapter storage = new LocalFileStorageAdapter(tempDir.toString());
        CalorieCalculator calculator = new CalorieCalculator();

        when(profileRepo.findDefault()).thenReturn(Optional.empty());
        when(mealRepo.count()).thenReturn(0L);
        AtomicLong seq = new AtomicLong(1);
        when(mealRepo.saveMealWithAnalysis(any(Meal.class), any(MealAnalysis.class))).thenAnswer(inv -> {
            Meal m = inv.getArgument(0);
            MealAnalysis a = inv.getArgument(1);
            return new Meal(seq.getAndIncrement(), m.imagePath(), m.eatenAt(), java.util.List.of(a));
        });

        DataSeeder seeder = new DataSeeder(profileRepo, mealRepo, storage, calculator);
        seeder.run(null);

        verify(profileRepo, times(1)).save(any(UserProfile.class));
        verify(mealRepo, times(6)).saveMealWithAnalysis(any(Meal.class), any(MealAnalysis.class));
        verify(mealRepo, times(1)).addAnalysis(eq(4L), any(MealAnalysis.class));
    }

    @Test
    void doesNotReseedWhenProfileAndMealsAlreadyExist() {
        UserProfileRepositoryPort profileRepo = mock(UserProfileRepositoryPort.class);
        MealRepositoryPort mealRepo = mock(MealRepositoryPort.class);
        LocalFileStorageAdapter storage = new LocalFileStorageAdapter(tempDir.toString());

        when(profileRepo.findDefault()).thenReturn(Optional.of(UserProfile.defaultProfile()));
        when(mealRepo.count()).thenReturn(6L);

        DataSeeder seeder = new DataSeeder(profileRepo, mealRepo, storage, new CalorieCalculator());
        seeder.run(null);

        verify(profileRepo, never()).save(any());
        verify(mealRepo, never()).saveMealWithAnalysis(any(), any());
    }
}
