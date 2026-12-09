package fr.epita.nutrivision.itadaki.adapters.ai.dto;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import java.util.List;

public record VisionPayload(
        @JsonPropertyDescription("Observation visuelle factuelle (1 à 2 phrases) réalisée AVANT d'estimer : compte exactement le nombre de plats, burgers, portions ou éléments distincts visibles sur la photo")
        String visualObservation,

        @JsonPropertyDescription("Nom court et précis du plat identifié, en français (au pluriel s'il y a plusieurs unités, ex: '2 burgers au bœuf et frites')")
        String dishName,

        @JsonPropertyDescription("Liste exhaustive des principaux ingrédients visibles avec quantité en grammes et macronutriments cohérents")
        List<VisionIngredientPayload> ingredients,

        @JsonPropertyDescription("Glucides totaux estimés pour la portion visible, en grammes (cohérents avec la somme des ingrédients)")
        Double carbsG,

        @JsonPropertyDescription("Lipides totaux estimés pour la portion visible, en grammes (cohérents avec la somme des ingrédients)")
        Double fatG,

        @JsonPropertyDescription("Protéines totales estimées pour la portion visible, en grammes (cohérentes avec la somme des ingrédients)")
        Double proteinG,

        @JsonPropertyDescription("Un conseil santé court (1 à 2 phrases) et bienveillant en français adapté à ce plat")
        String healthTip
) {
}
