package fr.epita.nutrivision.itadaki.adapters.ai;

import fr.epita.nutrivision.itadaki.domain.exception.AiAnalysisException;
import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.beans.factory.ObjectProvider;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GroqCoachAdapterTest {

    private static final String VALID_RECIPE_JSON = """
            {
              "title": "Bowl Skyr & Baies",
              "description": "Collation protéinée rapide.",
              "ingredients": ["150 g skyr", "80 g myrtilles"],
              "steps": ["Mélanger le skyr et les baies."],
              "carbsG": 20,
              "fatG": 2,
              "proteinG": 18,
              "nutritionRationale": "Léger et riche en protéines.",
              "source": "Open Food Facts"
            }
            """;

    private final CalorieCalculator calculator = new CalorieCalculator();
    private final CalorieCalculatorTool calculatorTool = new CalorieCalculatorTool(calculator);
    private final DashboardSummary sampleDashboard = new DashboardSummary(
            LocalDate.of(2026, 12, 9),
            new DailyTargets(1700, 2400, 2400, new Macros(270, 80, 150)),
            1800, new Macros(200, 60, 110),
            600, new Macros(70, 20, 40),
            List.of()
    );

    @Test
    void filtersReadOnlyMcpToolsAndTruncatesOversizedToolOutputs() {
        ToolCallback allowedSearch = stubTool("openfoodfacts_search_products_standard", "A".repeat(4000));
        ToolCallback allowedShort = stubTool("openfoodfacts_get_product", "short-json");
        ToolCallback forbiddenWrite = stubTool("openfoodfacts_add_or_edit_product", "write");

        ToolCallbackProvider validProvider = () -> new ToolCallback[]{allowedSearch, allowedShort, forbiddenWrite};
        ToolCallbackProvider brokenProvider = () -> {
            throw new IllegalStateException("MCP offline");
        };

        @SuppressWarnings("unchecked")
        ObjectProvider<ToolCallbackProvider> provider = mock(ObjectProvider.class);
        when(provider.orderedStream()).thenAnswer(inv -> Stream.of(validProvider, brokenProvider));

        AtomicInteger callCount = new AtomicInteger();
        ChatModel fakeModel = prompt -> {
            if (callCount.incrementAndGet() == 1) {
                return new ChatResponse(List.of(new Generation(new AssistantMessage("Brouillon recette skyr"))));
            }
            return new ChatResponse(List.of(new Generation(new AssistantMessage(VALID_RECIPE_JSON))));
        };

        GroqCoachAdapter adapter = new GroqCoachAdapter(
                ChatClient.builder(fakeModel).build(), calculatorTool, calculator, provider);

        List<ToolCallback> callbacks = adapter.collectReadOnlyMcpCallbacks();
        List<String> exposedNames = callbacks.stream()
                .map(cb -> cb.getToolDefinition().name())
                .toList();
        assertThat(exposedNames)
                .containsExactly("openfoodfacts_search_products_standard", "openfoodfacts_get_product")
                .doesNotContain("openfoodfacts_add_or_edit_product");

        String truncated = callbacks.get(0).call("{}");
        assertThat(truncated).endsWith("...[tronqué]");
        assertThat(truncated.length()).isLessThan(3600);
        assertThat(callbacks.get(1).call("{}")).isEqualTo("short-json");

        var recipe = adapter.suggestRecipe(sampleDashboard, "sans gluten");
        assertThat(recipe.title()).isEqualTo("Bowl Skyr & Baies");
        assertThat(recipe.calories()).isEqualTo(170.0); // 4*20 + 4*18 + 9*2
    }

    @Test
    void fallsBackToDirectFormattingWhenResearchStageFails() {
        @SuppressWarnings("unchecked")
        ObjectProvider<ToolCallbackProvider> provider = mock(ObjectProvider.class);
        when(provider.orderedStream()).thenReturn(Stream.empty());

        AtomicInteger callCount = new AtomicInteger();
        ChatModel fakeModel = prompt -> {
            if (callCount.incrementAndGet() == 1) {
                throw new RuntimeException("Rate limit on research step");
            }
            return new ChatResponse(List.of(new Generation(new AssistantMessage("""
                    {
                      "title": "Omelette verte",
                      "description": "Rapide",
                      "carbsG": -5,
                      "fatG": 10,
                      "proteinG": 20,
                      "nutritionRationale": "Équilibrée",
                      "source": "Coach"
                    }
                    """))));
        };

        GroqCoachAdapter adapter = new GroqCoachAdapter(
                ChatClient.builder(fakeModel).build(), calculatorTool, calculator, provider);

        var recipe = adapter.suggestRecipe(sampleDashboard, null);

        assertThat(recipe.title()).isEqualTo("Omelette verte");
        assertThat(recipe.macros()).isEqualTo(new Macros(0.0, 10.0, 20.0));
        assertThat(recipe.calories()).isEqualTo(170.0);
        assertThat(recipe.ingredients()).isEmpty();
        assertThat(recipe.steps()).isEmpty();
    }

    @Test
    void throwsAiAnalysisExceptionWhenFormatStageFailsOrReturnsBlankTitle() {
        @SuppressWarnings("unchecked")
        ObjectProvider<ToolCallbackProvider> provider = mock(ObjectProvider.class);
        when(provider.orderedStream()).thenReturn(Stream.empty(), Stream.empty());

        ChatModel failingModel = prompt -> {
            throw new RuntimeException("Upstream 503");
        };
        GroqCoachAdapter failingAdapter = new GroqCoachAdapter(
                ChatClient.builder(failingModel).build(), calculatorTool, calculator, provider);
        assertThatThrownBy(() -> failingAdapter.suggestRecipe(sampleDashboard, ""))
                .isInstanceOf(AiAnalysisException.class)
                .hasMessageContaining("indisponible");

        ChatModel blankTitleModel = prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage("""
                {"title": "  ", "description": "x", "carbsG": 10, "fatG": 5, "proteinG": 5}
                """))));
        GroqCoachAdapter blankAdapter = new GroqCoachAdapter(
                ChatClient.builder(blankTitleModel).build(), calculatorTool, calculator, provider);
        assertThatThrownBy(() -> blankAdapter.suggestRecipe(sampleDashboard, ""))
                .isInstanceOf(AiAnalysisException.class);
    }

    private static ToolCallback stubTool(String name, String output) {
        return new ToolCallback() {
            @Override
            public ToolDefinition getToolDefinition() {
                return ToolDefinition.builder()
                        .name(name)
                        .description("Stub " + name)
                        .inputSchema("{}")
                        .build();
            }

            @Override
            public String call(String toolInput) {
                return output;
            }
        };
    }
}
