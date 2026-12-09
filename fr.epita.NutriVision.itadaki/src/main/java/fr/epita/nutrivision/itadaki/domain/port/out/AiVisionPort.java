package fr.epita.nutrivision.itadaki.domain.port.out;

import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;

import java.util.List;

public interface AiVisionPort {

    record VisionAnalysisResult(
            String dishName,
            List<Ingredient> ingredients,
            Macros macros,
            String healthTip
    ) {
    }

    VisionAnalysisResult analyzeImage(StoredImage image, String userHint);

    VisionAnalysisResult refineAnalysis(StoredImage image, MealAnalysis previousAnalysis, String userFeedback);
}
