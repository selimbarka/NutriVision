package fr.epita.nutrivision.itadaki.adapters.ai;

import fr.epita.nutrivision.itadaki.domain.exception.AiAnalysisException;
import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GroqVisionAdapterTest {

    private Prompt lastPrompt;
    private String fakeResponse;

    private final ChatModel fakeModel = prompt -> {
        lastPrompt = prompt;
        return new ChatResponse(List.of(new Generation(new AssistantMessage(fakeResponse))));
    };

    private final CalorieCalculator calculator = new CalorieCalculator();
    private final GroqVisionAdapter adapter = new GroqVisionAdapter(ChatClient.builder(fakeModel).build(), calculator);
    private final StoredImage sampleImage = new StoredImage(new byte[]{(byte) 0xFF, (byte) 0xD8, 1, 2}, "image/jpeg");

    @Test
    void parsesStructuredOutputWithThinkTagsAndMarkdownFences() {
        fakeResponse = """
                <think>Analyse visuelle d'un poke bowl...</think>
                ```json
                {
                  "dishName": "Poke Bowl Saumon",
                  "ingredients": [
                    {"name": "Riz", "quantityGrams": 150, "carbsG": 42, "fatG": 0.5, "proteinG": 4},
                    {"name": "Saumon", "quantityGrams": 120, "carbsG": 0, "fatG": 14, "proteinG": 25}
                  ],
                  "carbsG": 42,
                  "fatG": 14.5,
                  "proteinG": 29,
                  "healthTip": "Très riche en oméga-3."
                }
                ```
                """;

        var result = adapter.analyzeImage(sampleImage, null);

        assertThat(result.dishName()).isEqualTo("Poke Bowl Saumon");
        assertThat(result.ingredients()).hasSize(2);
        assertThat(result.macros()).isEqualTo(new Macros(42, 14.5, 29));
        assertThat(result.healthTip()).contains("oméga-3");
        assertThat(lastPrompt.getUserMessage().getMedia()).hasSize(1);
    }

    @Test
    void refinePromptIncludesPreviousAnalysisAndBracedFeedbackSafely() {
        fakeResponse = """
                {
                  "dishName": "Risotto aux champignons",
                  "ingredients": [],
                  "carbsG": 55,
                  "fatG": 14,
                  "proteinG": 12,
                  "healthTip": "Ajoutez des légumes verts."
                }
                """;
        MealAnalysis previous = new MealAnalysis(
                1L, 1, AnalysisSource.AI_INITIAL, "Pâtes carbonara",
                List.of(new Ingredient("Pâtes", 180, new Macros(55, 2, 9), 274)),
                new Macros(70, 22, 24), 574, "Conseil", null, LocalDateTime.now()
        );
        String feedback = "Ce n'est pas des pâtes mais un risotto {aux champignons}";

        var result = adapter.refineAnalysis(sampleImage, previous, feedback);

        assertThat(result.dishName()).isEqualTo("Risotto aux champignons");
        assertThat(lastPrompt.getUserMessage().getText())
                .contains("Pâtes carbonara")
                .contains(feedback);
    }

    @Test
    void throwsAiAnalysisExceptionOnNonJsonReply() {
        fakeResponse = "Désolé, impossible d'analyser.";
        assertThatThrownBy(() -> adapter.analyzeImage(sampleImage, null))
                .isInstanceOf(AiAnalysisException.class);
    }

    @Test
    void rejectsBlankDishNameAndSanitizesNegativeMacros() {
        fakeResponse = """
                {
                  "dishName": "   ",
                  "ingredients": [],
                  "carbsG": 10,
                  "fatG": 5,
                  "proteinG": 5,
                  "healthTip": "Ok"
                }
                """;
        assertThatThrownBy(() -> adapter.analyzeImage(sampleImage, null))
                .isInstanceOf(AiAnalysisException.class);

        fakeResponse = """
                {
                  "dishName": "Soupe maison",
                  "ingredients": [
                    {"name": "Légumes", "quantityGrams": -10, "carbsG": -5, "fatG": 2, "proteinG": 3},
                    {"name": "  ", "quantityGrams": 50, "carbsG": 10, "fatG": 1, "proteinG": 1}
                  ],
                  "carbsG": -1,
                  "fatG": 2,
                  "proteinG": 3,
                  "healthTip": ""
                }
                """;
        var result = adapter.analyzeImage(sampleImage, "   ");
        assertThat(result.dishName()).isEqualTo("Soupe maison");
        assertThat(result.ingredients()).hasSize(1);
        assertThat(result.ingredients().getFirst().quantityGrams()).isEqualTo(0.0);
        assertThat(result.macros()).isEqualTo(new Macros(0.0, 2.0, 3.0));
        assertThat(result.healthTip()).contains("équilibrer");
    }

    @Test
    void enforcesTotalsEqualSumOfIngredientsAndForwardsInitialHint() {
        fakeResponse = """
                {
                  "visualObservation": "Deux burgers distincts et une portion de frites.",
                  "dishName": "2 burgers et frites",
                  "ingredients": [
                    {"name": "Pains (x2)", "quantityGrams": 120, "carbsG": 60, "fatG": 4, "proteinG": 10},
                    {"name": "Steaks (x2)", "quantityGrams": 180, "carbsG": 0, "fatG": 30, "proteinG": 36}
                  ],
                  "carbsG": 999,
                  "fatG": 999,
                  "proteinG": 999,
                  "healthTip": "Accompagnez d'une salade."
                }
                """;

        var result = adapter.analyzeImage(sampleImage, "Ce sont 2 burgers maison");

        // Les totaux sont recalculés comme la somme exacte des ingrédients (60G, 34L, 46P)
        assertThat(result.macros()).isEqualTo(new Macros(60, 34, 46));
        assertThat(lastPrompt.getUserMessage().getText()).contains("Ce sont 2 burgers maison");
    }
}
