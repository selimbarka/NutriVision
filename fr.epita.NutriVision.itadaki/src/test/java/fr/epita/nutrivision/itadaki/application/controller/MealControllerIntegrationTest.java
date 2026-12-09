package fr.epita.nutrivision.itadaki.application.controller;

import com.jayway.jsonpath.JsonPath;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class MealControllerIntegrationTest {

    private static final String INITIAL_RESPONSE = """
            {
              "dishName": "Pâtes carbonara",
              "ingredients": [
                {"name": "Pâtes", "quantityGrams": 180, "carbsG": 55, "fatG": 2, "proteinG": 9},
                {"name": "Lardons et crème", "quantityGrams": 90, "carbsG": 2, "fatG": 20, "proteinG": 14}
              ],
              "carbsG": 57,
              "fatG": 22,
              "proteinG": 23,
              "healthTip": "Complétez avec une salade verte."
            }
            """;

    private static final String REFINED_RESPONSE = """
            {
              "dishName": "Risotto aux champignons",
              "ingredients": [
                {"name": "Riz Arborio", "quantityGrams": 190, "carbsG": 52, "fatG": 6, "proteinG": 6},
                {"name": "Champignons", "quantityGrams": 100, "carbsG": 4, "fatG": 2, "proteinG": 3}
              ],
              "carbsG": 56,
              "fatG": 8,
              "proteinG": 9,
              "healthTip": "Ajoutez une source de protéines."
            }
            """;

    @TempDir
    static Path uploadDir;

    static String forcedResponse;

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) {
        registry.add("itadaki.upload-dir", uploadDir::toString);
    }

    @TestConfiguration
    static class StubAiConfig {
        @Bean
        ChatModel chatModel() {
            return prompt -> {
                String reply = forcedResponse != null ? forcedResponse
                        : prompt.getUserMessage().getText().contains("Indication de correction")
                        ? REFINED_RESPONSE : INITIAL_RESPONSE;
                return new ChatResponse(List.of(new Generation(new AssistantMessage(reply))));
            };
        }
    }

    @Autowired
    WebApplicationContext context;

    @Autowired
    MealRepositoryPort mealRepository;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        forcedResponse = null;
    }

    @Test
    void fullMealLifecycleInitialThenRefineThenManualThenDelete() throws Exception {
        MockMultipartFile file = new MockMultipartFile("image", "meal.png", "image/png", validPngBytes());

        // 1. Upload & AI_INITIAL (Atwater exact: 4*57 + 4*23 + 9*22 = 228 + 92 + 198 = 518 kcal)
        String createdJson = mvc.perform(multipart("/api/meals").file(file))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.currentAnalysis.version").value(1))
                .andExpect(jsonPath("$.currentAnalysis.source").value("AI_INITIAL"))
                .andExpect(jsonPath("$.currentAnalysis.dishName").value("Pâtes carbonara"))
                .andExpect(jsonPath("$.currentAnalysis.calories").value(518.0))
                .andExpect(jsonPath("$.currentAnalysis.ingredients.length()").value(2))
                .andReturn().getResponse().getContentAsString();

        long mealId = JsonPath.<Number>read(createdJson, "$.id").longValue();

        // 2. Image servie en JPEG compressé
        mvc.perform(get("/api/meals/{id}/image", mealId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));

        // 3. Mode 1 : Ré-analyse IA (AI_REFINED, 4*56 + 4*9 + 9*8 = 224 + 36 + 72 = 332 kcal)
        mvc.perform(post("/api/meals/{id}/reanalyze", mealId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"feedback\": \"C'est un risotto aux champignons\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.source").value("AI_REFINED"))
                .andExpect(jsonPath("$.dishName").value("Risotto aux champignons"))
                .andExpect(jsonPath("$.calories").value(332.0));

        // 4. Mode 2 : Correction manuelle (USER_MANUAL, 4*50 + 4*15 + 9*10 = 350 kcal)
        mvc.perform(post("/api/meals/{id}/manual-correction", mealId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "dishName": "Risotto aux champignons maison",
                                  "carbsG": 50,
                                  "fatG": 10,
                                  "proteinG": 15,
                                  "note": "Ajusté après pesée"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.version").value(3))
                .andExpect(jsonPath("$.source").value("USER_MANUAL"))
                .andExpect(jsonPath("$.calories").value(350.0));

        // 5. Détail contient les 3 versions ordonnées v3 -> v2 -> v1 + liste GET /api/meals
        mvc.perform(get("/api/meals"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(mealId))
                .andExpect(jsonPath("$[0].versionsCount").value(3))
                .andExpect(jsonPath("$[0].currentAnalysis.dishName").value("Risotto aux champignons maison"));

        mvc.perform(get("/api/meals/{id}", mealId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentAnalysis.version").value(3))
                .andExpect(jsonPath("$.analyses.length()").value(3))
                .andExpect(jsonPath("$.analyses[0].source").value("USER_MANUAL"))
                .andExpect(jsonPath("$.analyses[1].source").value("AI_REFINED"))
                .andExpect(jsonPath("$.analyses[2].source").value("AI_INITIAL"));

        // 6. Suppression nettoie base + fichier disque
        mvc.perform(delete("/api/meals/{id}", mealId))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/meals/{id}", mealId))
                .andExpect(status().isNotFound());
    }

    @Test
    void aiFailureReturns502AndLeavesNoOrphanFileOrRecord() throws Exception {
        long countBefore = mealRepository.count();
        long filesBefore = countFiles();
        forcedResponse = "Réponse non JSON";

        MockMultipartFile file = new MockMultipartFile("image", "meal.png", "image/png", validPngBytes());
        mvc.perform(multipart("/api/meals").file(file))
                .andExpect(status().isBadGateway());

        assertThat(mealRepository.count()).isEqualTo(countBefore);
        assertThat(countFiles()).isEqualTo(filesBefore);
    }

    @Test
    void rejectsInvalidFeedbackAndInvalidFile() throws Exception {
        MockMultipartFile pdf = new MockMultipartFile("image", "menu.pdf", "application/pdf", new byte[]{1, 2, 3});
        mvc.perform(multipart("/api/meals").file(pdf))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/meals/99999/reanalyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"feedback\": \"   \"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/meals/99999/reanalyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid json"))
                .andExpect(status().isBadRequest());

        mvc.perform(multipart("/api/meals"))
                .andExpect(status().isBadRequest());
    }

    private long countFiles() throws IOException {
        if (!Files.exists(uploadDir)) {
            return 0;
        }
        try (Stream<Path> s = Files.list(uploadDir)) {
            return s.count();
        }
    }

    private static byte[] validPngBytes() throws IOException {
        BufferedImage img = new BufferedImage(320, 240, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(0x22, 0x8B, 0x22));
        g.fillRect(0, 0, 320, 240);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }
}
