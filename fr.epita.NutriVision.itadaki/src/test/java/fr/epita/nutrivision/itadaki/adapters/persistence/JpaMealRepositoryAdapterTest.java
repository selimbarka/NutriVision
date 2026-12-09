package fr.epita.nutrivision.itadaki.adapters.persistence;

import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class JpaMealRepositoryAdapterTest {

    @TestConfiguration
    static class StubAi {
        @Bean
        ChatModel chatModel() {
            return prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage("{}"))));
        }
    }

    @Autowired
    MealRepositoryPort mealRepository;

    @Test
    void persistsMealWithIngredientsAndVersionedAnalyses() {
        LocalDateTime t0 = LocalDateTime.now().withNano(0);
        Ingredient pasta = new Ingredient("Pâtes", 180, new Macros(55, 2, 9), 274);
        MealAnalysis v1 = new MealAnalysis(null, 1, AnalysisSource.AI_INITIAL, "Pâtes carbonara",
                List.of(pasta), new Macros(55, 18, 22), 470, "Ajoutez une salade.", null, t0);

        Meal saved = mealRepository.saveMealWithAnalysis(new Meal(null, "test-meal.jpg", t0, List.of()), v1);
        assertThat(saved.id()).isNotNull();
        assertThat(saved.analyses()).hasSize(1);
        assertThat(saved.analyses().getFirst().ingredients()).hasSize(1);

        MealAnalysis v2 = new MealAnalysis(null, 2, AnalysisSource.AI_REFINED, "Risotto aux champignons",
                List.of(), new Macros(60, 12, 10), 388, "Très équilibré.", "C'est un risotto", t0.plusMinutes(2));
        mealRepository.addAnalysis(saved.id(), v2);

        Meal reloaded = mealRepository.findById(saved.id()).orElseThrow();
        assertThat(reloaded.analyses()).hasSize(2);
        assertThat(reloaded.latestAnalysis()).isPresent();
        assertThat(reloaded.latestAnalysis().get().version()).isEqualTo(2);
        assertThat(reloaded.latestAnalysis().get().source()).isEqualTo(AnalysisSource.AI_REFINED);

        mealRepository.deleteById(saved.id());
        assertThat(mealRepository.findById(saved.id())).isEmpty();
    }
}
