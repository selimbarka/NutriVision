package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class DashboardAndProfileIntegrationTest {

    @TestConfiguration
    static class StubAiConfig {
        @Bean
        ChatModel chatModel() {
            return prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage("{}"))));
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
        for (Meal m : mealRepository.findAllOrderByEatenAtDesc()) {
            mealRepository.deleteById(m.id());
        }
    }

    @Test
    void updatesProfileAndComputesTdee() throws Exception {
        mvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.targets.targetCalories").isNumber());

        mvc.perform(put("/api/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Alex",
                                  "weightKg": 75.0,
                                  "heightCm": 180.0,
                                  "age": 30,
                                  "sex": "MALE",
                                  "activityLevel": "MODERATE",
                                  "goal": "MAINTAIN"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alex"))
                .andExpect(jsonPath("$.targets.bmr").value(1730.0))
                .andExpect(jsonPath("$.targets.tdee").value(2682.0))
                .andExpect(jsonPath("$.targets.targetCalories").value(2682.0));
    }

    @Test
    void dashboardCountsOnlyLatestAnalysisVersionPerMeal() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        Meal meal = mealRepository.saveMealWithAnalysis(
                new Meal(null, "dash.jpg", now, List.of()),
                new MealAnalysis(null, 1, AnalysisSource.AI_INITIAL, "Pâtes", List.of(),
                        new Macros(100, 20, 20), 660.0, "", null, now)
        );
        // Nouvelle version corrigée : doit remplacer 660 kcal par 400 kcal (sans additionner)
        mealRepository.addAnalysis(meal.id(), new MealAnalysis(
                null, 2, AnalysisSource.USER_MANUAL, "Risotto léger", List.of(),
                new Macros(50, 10, 27.5), 400.0, "", "Corrigé", now.plusMinutes(1)
        ));

        mvc.perform(get("/api/dashboard").param("days", "7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.history.length()").value(7))
                .andExpect(jsonPath("$.consumedCalories").value(400.0))
                .andExpect(jsonPath("$.consumedCarbsG").value(50.0))
                .andExpect(jsonPath("$.history[6].mealCount").value(1))
                .andExpect(jsonPath("$.history[6].calories").value(400.0));
    }
}
