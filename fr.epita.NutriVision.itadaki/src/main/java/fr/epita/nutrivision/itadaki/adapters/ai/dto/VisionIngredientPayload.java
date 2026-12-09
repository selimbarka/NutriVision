package fr.epita.nutrivision.itadaki.adapters.ai.dto;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

public record VisionIngredientPayload(
        @JsonPropertyDescription("Nom de l'ingrédient en français (ex: Riz basmati cuit)")
        String name,

        @JsonPropertyDescription("Quantité estimée en grammes (nombre unique >= 0)")
        Double quantityGrams,

        @JsonPropertyDescription("Glucides en grammes pour cet ingrédient")
        Double carbsG,

        @JsonPropertyDescription("Lipides en grammes pour cet ingrédient")
        Double fatG,

        @JsonPropertyDescription("Protéines en grammes pour cet ingrédient")
        Double proteinG
) {
}
