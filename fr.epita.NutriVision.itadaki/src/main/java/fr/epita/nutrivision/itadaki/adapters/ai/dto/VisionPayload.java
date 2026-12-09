package fr.epita.nutrivision.itadaki.adapters.ai.dto;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import java.util.List;

public record VisionPayload(
        @JsonPropertyDescription("Nom court et précis du plat identifié, en français")
        String dishName,

        @JsonPropertyDescription("Liste des principaux ingrédients visibles avec quantité et macronutriments")
        List<VisionIngredientPayload> ingredients,

        @JsonPropertyDescription("Glucides totaux estimés pour la portion visible, en grammes")
        Double carbsG,

        @JsonPropertyDescription("Lipides totaux estimés pour la portion visible, en grammes")
        Double fatG,

        @JsonPropertyDescription("Protéines totales estimées pour la portion visible, en grammes")
        Double proteinG,

        @JsonPropertyDescription("Un conseil santé court (1 à 2 phrases) et bienveillant en français adapté à ce plat")
        String healthTip
) {
}
