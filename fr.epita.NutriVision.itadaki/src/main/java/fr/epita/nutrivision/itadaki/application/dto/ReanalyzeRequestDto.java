package fr.epita.nutrivision.itadaki.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Indication envoyée au modèle Vision pour ré-analyser un repas (v2)")
public record ReanalyzeRequestDto(
        @NotBlank(message = "L'indication de correction est obligatoire.")
        @Size(max = 2000, message = "L'indication ne doit pas dépasser 2000 caractères.")
        @Schema(example = "Ce ne sont pas des pâtes mais un risotto aux champignons, environ 280 g")
        String feedback
) {
}
