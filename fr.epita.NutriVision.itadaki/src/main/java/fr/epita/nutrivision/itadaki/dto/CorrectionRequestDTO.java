package fr.epita.nutrivision.itadaki.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Indication de l'utilisateur pour corriger une analyse")
public record CorrectionRequestDTO(

        @Schema(description = "Ce qui est faux dans l'analyse : nature du plat, ingrédients, portion…",
                example = "Ce ne sont pas des pâtes mais un risotto aux champignons, environ 300 g",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String indication
) {
}
