package fr.epita.nutrivision.itadaki.adapters.ai;

import fr.epita.nutrivision.itadaki.adapters.ai.dto.RecipeSuggestionPayload;
import fr.epita.nutrivision.itadaki.domain.exception.AiAnalysisException;
import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.RecipeSuggestion;
import fr.epita.nutrivision.itadaki.domain.port.out.AiCoachPort;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Adaptateur Coach Cuisine sur le modèle texte dédié (Llama 3.3 70B),
 * équipé de CalorieCalculatorTool (@Tool) et des serveurs MCP (Open Food Facts / TheMealDB) si actifs.
 */
@Component
public class GroqCoachAdapter implements AiCoachPort {

    private static final Logger log = LoggerFactory.getLogger(GroqCoachAdapter.class);

    private static final String SYSTEM_PROMPT = """
            Tu es le Coach Cuisine Itadaki, un chef nutritionniste bienveillant.
            Ton rôle est de proposer UNE recette simple, savoureuse et équilibrée en français,
            spécialement calibrée pour couvrir les calories et macronutriments restants de la journée.
            Utilise les outils disponibles (calculateur calorique Atwater, Open Food Facts, TheMealDB)
            quand ils sont disponibles pour vérifier les apports nutritionnels ou t'inspirer d'une recette.
            Respecte strictement le schéma JSON demandé en sortie.
            """;

    private final ChatClient coachChatClient;
    private final CalorieCalculatorTool calculatorTool;
    private final CalorieCalculator calorieCalculator;
    private final ObjectProvider<ToolCallbackProvider> mcpProviders;
    private final BeanOutputConverter<RecipeSuggestionPayload> outputConverter =
            new BeanOutputConverter<>(RecipeSuggestionPayload.class);

    public GroqCoachAdapter(@Qualifier("coachChatClient") ChatClient coachChatClient,
                            CalorieCalculatorTool calculatorTool,
                            CalorieCalculator calorieCalculator,
                            ObjectProvider<ToolCallbackProvider> mcpProviders) {
        this.coachChatClient = coachChatClient;
        this.calculatorTool = calculatorTool;
        this.calorieCalculator = calorieCalculator;
        this.mcpProviders = mcpProviders;
    }

    @Override
    public RecipeSuggestion suggestRecipe(DashboardSummary dashboard, String userPreferences) {
        String prefLine = StringUtils.hasText(userPreferences)
                ? "Préférences ou contraintes de l'utilisateur : " + userPreferences.strip()
                : "Aucune contrainte alimentaire particulière.";

        String prompt = """
                Voici le bilan nutritionnel d'aujourd'hui (%s) :
                - Objectif journalier : %.0f kcal (G: %.1f g, L: %.1f g, P: %.1f g)
                - Déjà consommé : %.0f kcal (G: %.1f g, L: %.1f g, P: %.1f g)
                - Reste à couvrir : %.0f kcal (G: %.1f g, L: %.1f g, P: %.1f g)
                %s

                Propose une recette concrète adaptée à ce budget restant (si le budget est très bas ou dépassé,
                propose une collation très légère ou une option équilibrée de 200-350 kcal riche en fibres et protéines).
                """.formatted(
                dashboard.today(),
                dashboard.targets().targetCalories(),
                dashboard.targets().targetMacros().carbsG(),
                dashboard.targets().targetMacros().fatG(),
                dashboard.targets().targetMacros().proteinG(),
                dashboard.consumedCalories(),
                dashboard.consumedMacros().carbsG(),
                dashboard.consumedMacros().fatG(),
                dashboard.consumedMacros().proteinG(),
                dashboard.remainingCalories(),
                dashboard.remainingMacros().carbsG(),
                dashboard.remainingMacros().fatG(),
                dashboard.remainingMacros().proteinG(),
                prefLine
        );

        List<ToolCallback> mcpCallbacks = collectMcpCallbacks();
        RecipeSuggestionPayload payload = invokeCoach(prompt, mcpCallbacks);

        if (payload == null || !StringUtils.hasText(payload.title())) {
            throw new AiAnalysisException("Le Coach Cuisine n'a pas pu générer de suggestion exploitable.");
        }

        Macros macros = new Macros(
                safePositive(payload.carbsG()),
                safePositive(payload.fatG()),
                safePositive(payload.proteinG())
        );
        double exactCalories = calorieCalculator.caloriesFrom(macros);

        return new RecipeSuggestion(
                payload.title(),
                payload.description(),
                payload.ingredients() == null ? List.of() : payload.ingredients(),
                payload.steps() == null ? List.of() : payload.steps(),
                macros,
                exactCalories,
                payload.nutritionRationale(),
                payload.source()
        );
    }

    private RecipeSuggestionPayload invokeCoach(String prompt, List<ToolCallback> mcpCallbacks) {
        try {
            var spec = coachChatClient.prompt()
                    .system(SYSTEM_PROMPT)
                    .user(prompt)
                    .tools(calculatorTool);
            if (!mcpCallbacks.isEmpty()) {
                spec = spec.toolCallbacks(mcpCallbacks);
            }
            return spec.call().entity(outputConverter);
        } catch (RuntimeException e) {
            if (!mcpCallbacks.isEmpty()) {
                log.warn("Échec de l'appel Coach avec MCP ({}), repli sur CalorieCalculatorTool seul.", e.getMessage());
                try {
                    return coachChatClient.prompt()
                            .system(SYSTEM_PROMPT)
                            .user(prompt)
                            .tools(calculatorTool)
                            .call()
                            .entity(outputConverter);
                } catch (RuntimeException fallbackEx) {
                    throw new AiAnalysisException("Le Coach Cuisine est temporairement indisponible : " + fallbackEx.getMessage(), fallbackEx);
                }
            }
            throw new AiAnalysisException("Le Coach Cuisine est temporairement indisponible : " + e.getMessage(), e);
        }
    }

    private List<ToolCallback> collectMcpCallbacks() {
        List<ToolCallback> callbacks = new ArrayList<>();
        mcpProviders.orderedStream().forEach(provider -> {
            try {
                ToolCallback[] found = provider.getToolCallbacks();
                if (found != null) {
                    callbacks.addAll(Arrays.asList(found));
                }
            } catch (RuntimeException e) {
                log.warn("Impossible de charger un fournisseur MCP : {}", e.getMessage());
            }
        });
        return callbacks;
    }

    private static double safePositive(Double value) {
        if (value == null || value.isNaN() || value.isInfinite() || value < 0.0) {
            return 0.0;
        }
        return value;
    }
}
