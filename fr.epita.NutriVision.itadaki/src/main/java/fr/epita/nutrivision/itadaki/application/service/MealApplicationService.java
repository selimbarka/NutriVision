package fr.epita.nutrivision.itadaki.application.service;

import fr.epita.nutrivision.itadaki.domain.exception.ResourceNotFoundException;
import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.in.AnalyzeMealUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.CorrectMealManuallyUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.GetMealHistoryUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.RefineMealAnalysisUseCase;
import fr.epita.nutrivision.itadaki.domain.port.out.AiVisionPort;
import fr.epita.nutrivision.itadaki.domain.port.out.AiVisionPort.VisionAnalysisResult;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Orchestre le stockage image, les appels Vision (hors transaction DB) et la persistance versionnée.
 */
@Service
public class MealApplicationService implements
        AnalyzeMealUseCase,
        RefineMealAnalysisUseCase,
        CorrectMealManuallyUseCase,
        GetMealHistoryUseCase {

    private static final int MAX_FEEDBACK_LENGTH = 2000;

    private final ImageStoragePort imageStorage;
    private final AiVisionPort aiVision;
    private final MealRepositoryPort mealRepository;
    private final CalorieCalculator calorieCalculator;

    public MealApplicationService(ImageStoragePort imageStorage,
                                  AiVisionPort aiVision,
                                  MealRepositoryPort mealRepository,
                                  CalorieCalculator calorieCalculator) {
        this.imageStorage = imageStorage;
        this.aiVision = aiVision;
        this.mealRepository = mealRepository;
        this.calorieCalculator = calorieCalculator;
    }

    @Override
    public Meal analyzeNewMeal(byte[] imageBytes, String contentType, String userHint) {
        String cleanedHint = StringUtils.hasText(userHint) ? userHint.strip() : null;
        if (cleanedHint != null && cleanedHint.length() > MAX_FEEDBACK_LENGTH) {
            throw new IllegalArgumentException("La précision ne doit pas dépasser " + MAX_FEEDBACK_LENGTH + " caractères.");
        }
        LocalDateTime now = LocalDateTime.now();
        String imagePath = imageStorage.store(imageBytes, contentType);
        try {
            StoredImage compressed = imageStorage.load(imagePath);
            VisionAnalysisResult vision = aiVision.analyzeImage(compressed, cleanedHint);
            double exactCalories = calorieCalculator.caloriesFrom(vision.macros());

            MealAnalysis initial = new MealAnalysis(
                    null,
                    1,
                    AnalysisSource.AI_INITIAL,
                    vision.dishName(),
                    vision.ingredients(),
                    vision.macros(),
                    exactCalories,
                    vision.healthTip(),
                    cleanedHint,
                    LocalDateTime.now()
            );
            return mealRepository.saveMealWithAnalysis(new Meal(null, imagePath, now, List.of()), initial);
        } catch (RuntimeException e) {
            imageStorage.delete(imagePath);
            throw e;
        }
    }

    @Override
    public MealAnalysis refineMeal(Long mealId, String feedback) {
        if (!StringUtils.hasText(feedback)) {
            throw new IllegalArgumentException("L'indication de correction est obligatoire.");
        }
        String cleaned = feedback.strip();
        if (cleaned.length() > MAX_FEEDBACK_LENGTH) {
            throw new IllegalArgumentException("L'indication de correction ne doit pas dépasser " + MAX_FEEDBACK_LENGTH + " caractères.");
        }

        Meal meal = getMeal(mealId);
        MealAnalysis previous = meal.latestAnalysis()
                .orElseThrow(() -> new IllegalStateException("Aucune analyse existante pour le repas " + mealId + "."));

        StoredImage image = imageStorage.load(meal.imagePath());
        VisionAnalysisResult refinedVision = aiVision.refineAnalysis(image, previous, cleaned);
        double exactCalories = calorieCalculator.caloriesFrom(refinedVision.macros());

        MealAnalysis refined = new MealAnalysis(
                null,
                meal.nextVersion(),
                AnalysisSource.AI_REFINED,
                refinedVision.dishName(),
                refinedVision.ingredients(),
                refinedVision.macros(),
                exactCalories,
                refinedVision.healthTip(),
                cleaned,
                LocalDateTime.now()
        );
        return mealRepository.addAnalysis(mealId, refined);
    }

    @Override
    public MealAnalysis correctManually(Long mealId, ManualCorrectionCommand command) {
        if (command == null || !StringUtils.hasText(command.dishName())) {
            throw new IllegalArgumentException("Le nom du plat est obligatoire pour une correction manuelle.");
        }
        Meal meal = getMeal(mealId);
        MealAnalysis previous = meal.latestAnalysis().orElse(null);

        List<Ingredient> ingredients = command.ingredients() == null
                ? (previous != null ? previous.ingredients() : List.of())
                : command.ingredients().stream()
                        .map(i -> calorieCalculator.normalizeIngredient(i.name(), i.quantityGrams(), i.macros()))
                        .toList();

        Macros macros = command.macros() != null
                ? command.macros()
                : calorieCalculator.sumIngredients(ingredients).macros();
        double exactCalories = calorieCalculator.caloriesFrom(macros);

        String healthTip = StringUtils.hasText(command.healthTip())
                ? command.healthTip().strip()
                : (previous != null ? previous.healthTip() : "");

        String note = StringUtils.hasText(command.note())
                ? command.note().strip()
                : "Correction manuelle des valeurs nutritionnelles";

        MealAnalysis manual = new MealAnalysis(
                null,
                meal.nextVersion(),
                AnalysisSource.USER_MANUAL,
                command.dishName().strip(),
                ingredients,
                macros,
                exactCalories,
                healthTip,
                note,
                LocalDateTime.now()
        );
        return mealRepository.addAnalysis(mealId, manual);
    }

    @Override
    public List<Meal> listMeals() {
        return mealRepository.findAllOrderByEatenAtDesc();
    }

    @Override
    public Meal getMeal(Long mealId) {
        return mealRepository.findById(mealId)
                .orElseThrow(() -> new ResourceNotFoundException("Repas " + mealId + " introuvable."));
    }

    @Override
    public void deleteMeal(Long mealId) {
        Meal meal = getMeal(mealId);
        mealRepository.deleteById(mealId);
        imageStorage.delete(meal.imagePath());
    }

    @Override
    public StoredImage getMealImage(Long mealId) {
        Meal meal = getMeal(mealId);
        return imageStorage.load(meal.imagePath());
    }
}
