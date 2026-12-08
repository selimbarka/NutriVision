package fr.epita.nutrivision.itadaki.dto;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * Réponse structurée attendue du modèle vision. Les descriptions sont injectées
 * dans le schéma JSON envoyé au modèle par le BeanOutputConverter.
 */
public record AnalyseResultDTO(

        @JsonPropertyDescription("Nom court et précis du plat identifié, en français")
        String nomPlat,

        @JsonPropertyDescription("Glucides estimés pour la portion visible, en grammes")
        Double glucides,

        @JsonPropertyDescription("Lipides estimés pour la portion visible, en grammes")
        Double lipides,

        @JsonPropertyDescription("Protéines estimées pour la portion visible, en grammes")
        Double proteines,

        @JsonPropertyDescription("Énergie estimée pour la portion visible, en kcal")
        Double calories
) {
}
