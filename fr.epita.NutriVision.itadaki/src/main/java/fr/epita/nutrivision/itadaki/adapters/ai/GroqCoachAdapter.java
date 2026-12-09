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
import java.util.List;
import java.util.Set;

/**
 * Adaptateur Coach Cuisine en 2 étapes propres (sans collision Tool Calling / Structured Output) :
 * 1. Recherche & calculs via CalorieCalculatorTool (@Tool) + outils MCP lecture seule (Open Food Facts / TheMealDB).
 * 2. Mise en forme JSON structurée (BeanOutputConverter) + recalcul Atwater déterministe côté Java.
 */
@Component
public class GroqCoachAdapter implements AiCoachPort {

    private static final Logger log = LoggerFactory.getLogger(GroqCoachAdapter.class);

    /**
     * Seuls les outils MCP de consultation (lecture seule) sont exposés au LLM :
     * exclut les outils d'écriture volumineux (ex. add_or_edit_product = 12 Ko) pour rester léger et sûr.
     */
    private static final Set<String> ALLOWED_MCP_KEYWORDS = Set.of(
            "search_products_standard",
            "get_product",
            "search_meal",
            "lookup_meal",
            "random_meal",
            "filter_by"
    );

    private static final String RESEARCH_SYSTEM_PROMPT = """
            Tu es le Coach Cuisine NutriVision, un chef nutritionniste bienveillant.
            À partir du budget nutritionnel restant de l'utilisateur, conçois UNE recette équilibrée en français.
            Si des outils sont disponibles (calculateur calorique Atwater, Open Food Facts, TheMealDB),
            utilise-les brièvement (1 à 2 appels max) pour vérifier les macros d'un produit clé ou calculer les calories,
            puis résume la recette complète en français (titre, description, ingrédients avec quantités, étapes,
            macros estimées en grammes, justification nutritionnelle et sources utilisées).
            """;

    private static final String FORMAT_SYSTEM_PROMPT = """
            Tu es un assistant de mise en forme nutritionnelle.
            Transforme la proposition de recette fournie en un objet JSON respectant strictement le schéma demandé.
            Toutes les valeurs numériques doivent être positives ou nulles. Réponds uniquement avec le JSON demandé.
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

        String budgetPrompt = """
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

        List<ToolCallback> mcpCallbacks = collectReadOnlyMcpCallbacks();
        String researchedDraft = runResearchStep(budgetPrompt, mcpCallbacks);
        RecipeSuggestionPayload payload = runFormatStep(budgetPrompt, researchedDraft);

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

    private String runResearchStep(String budgetPrompt, List<ToolCallback> mcpCallbacks) {
        try {
            var spec = coachChatClient.prompt()
                    .system(RESEARCH_SYSTEM_PROMPT)
                    .user(budgetPrompt)
                    .tools(calculatorTool);
            if (!mcpCallbacks.isEmpty()) {
                spec = spec.toolCallbacks(mcpCallbacks.toArray(ToolCallback[]::new));
            }
            return spec.call().content();
        } catch (RuntimeException e) {
            log.warn("Étape recherche/MCP indisponible ({}), génération directe structurée.", e.getMessage());
            return null;
        }
    }

    private RecipeSuggestionPayload runFormatStep(String budgetPrompt, String researchedDraft) {
        String formattingInput = StringUtils.hasText(researchedDraft)
                ? "Recette élaborée (avec données outils/MCP) :\n" + researchedDraft
                : budgetPrompt;
        try {
            return coachChatClient.prompt()
                    .system(FORMAT_SYSTEM_PROMPT)
                    .user(formattingInput)
                    .call()
                    .entity(outputConverter);
        } catch (RuntimeException e) {
            throw new AiAnalysisException("Le Coach Cuisine est temporairement indisponible : " + e.getMessage(), e);
        }
    }

    List<ToolCallback> collectReadOnlyMcpCallbacks() {
        List<ToolCallback> callbacks = new ArrayList<>();
        mcpProviders.orderedStream().forEach(provider -> {
            try {
                ToolCallback[] found = provider.getToolCallbacks();
                if (found != null) {
                    for (ToolCallback cb : found) {
                        String name = cb.getToolDefinition().name().toLowerCase();
                        boolean allowed = ALLOWED_MCP_KEYWORDS.stream().anyMatch(name::contains);
                        if (allowed) {
                            callbacks.add(truncateResponses(cb, 3500));
                        }
                    }
                }
            } catch (RuntimeException e) {
                log.warn("Impossible de charger un fournisseur MCP : {}", e.getMessage());
            }
        });
        if (!callbacks.isEmpty()) {
            log.info("Outils MCP actifs pour le Coach Cuisine : {}",
                    callbacks.stream().map(cb -> cb.getToolDefinition().name()).toList());
        }
        return callbacks;
    }

    private static ToolCallback truncateResponses(ToolCallback delegate, int maxChars) {
        return new ToolCallback() {
            @Override
            public org.springframework.ai.tool.definition.ToolDefinition getToolDefinition() {
                return delegate.getToolDefinition();
            }

            @Override
            public String call(String toolInput) {
                String out = delegate.call(toolInput);
                if (out == null || out.length() <= maxChars) {
                    return out;
                }
                return out.substring(0, maxChars) + "\n...[tronqué]";
            }
        };
    }

    private static double safePositive(Double value) {
        if (value == null || value.isNaN() || value.isInfinite() || value < 0.0) {
            return 0.0;
        }
        return value;
    }
}
