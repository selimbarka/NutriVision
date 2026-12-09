package fr.epita.nutrivision.itadaki.adapters.ai.dto;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import java.util.List;

public record RecipeSuggestionPayload(
        @JsonPropertyDescription("Nom appétissant de la recette en français")
        String title,

        @JsonPropertyDescription("Courte description de la recette (1 à 2 phrases)")
        String description,

        @JsonPropertyDescription("Liste des ingrédients avec quantités précises")
        List<String> ingredients,

        @JsonPropertyDescription("Étapes de préparation courtes et claires (3 à 6 étapes)")
        List<String> steps,

        @JsonPropertyDescription("Glucides estimés pour 1 portion, en grammes")
        Double carbsG,

        @JsonPropertyDescription("Lipides estimés pour 1 portion, en grammes")
        Double fatG,

        @JsonPropertyDescription("Protéines estimées pour 1 portion, en grammes")
        Double proteinG,

        @JsonPropertyDescription("Pourquoi cette recette s'adapte bien aux macros restantes de la journée")
        String nutritionRationale,

        @JsonPropertyDescription("Source utilisée (ex: Open Food Facts / TheMealDB / Coach Itadaki)")
        String source
) {
}
