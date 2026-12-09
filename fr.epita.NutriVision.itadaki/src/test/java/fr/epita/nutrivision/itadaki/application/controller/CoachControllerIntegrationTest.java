package fr.epita.nutrivision.itadaki.application.controller;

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

import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class CoachControllerIntegrationTest {

    private static final String RECIPE_JSON = """
            {
              "title": "Bol de poulet grillé, quinoa et avocat",
              "description": "Un dîner rapide et riche en protéines pour équilibrer votre journée.",
              "ingredients": ["150 g blanc de poulet", "120 g quinoa cuit", "1/2 avocat", "Jus de citron"],
              "steps": ["Griller le poulet 8 min.", "Réchauffer le quinoa.", "Assembler avec l'avocat et le citron."],
              "carbsG": 40,
              "fatG": 14,
              "proteinG": 42,
              "nutritionRationale": "Couvre vos besoins restants en protéines sans dépasser votre objectif lipidique.",
              "source": "Open Food Facts + Coach Itadaki"
            }
            """;

    @TestConfiguration
    static class StubCoachAiConfig {
        @Bean
        ChatModel chatModel() {
            return prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage(RECIPE_JSON))));
        }
    }

    @Autowired
    WebApplicationContext context;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void suggestsRecipeWithExactAtwaterCalories() throws Exception {
        // 4*40 + 4*42 + 9*14 = 160 + 168 + 126 = 454 kcal
        mvc.perform(post("/api/coach/suggest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"preferences\": \"rapide et riche en protéines\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Bol de poulet grillé, quinoa et avocat"))
                .andExpect(jsonPath("$.calories").value(454.0))
                .andExpect(jsonPath("$.ingredients.length()").value(4))
                .andExpect(jsonPath("$.steps.length()").value(3));
    }

    @Test
    void acceptsEmptyBodyForRecipeSuggestion() throws Exception {
        mvc.perform(post("/api/coach/suggest"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").isNotEmpty());
    }
}
