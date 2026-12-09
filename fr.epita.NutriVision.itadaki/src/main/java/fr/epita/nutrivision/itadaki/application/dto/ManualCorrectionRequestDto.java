package fr.epita.nutrivision.itadaki.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

@Schema(description = "Correction manuelle des informations nutritionnelles d'un repas")
public record ManualCorrectionRequestDto(
        @NotBlank(message = "Le nom du plat est obligatoire.")
        @Size(max = 200)
        @Schema(example = "Risotto aux champignons")
        String dishName,

        @DecimalMin(value = "0.0", message = "Les glucides doivent être >= 0.")
        @Schema(example = "55.0")
        double carbsG,

        @DecimalMin(value = "0.0", message = "Les lipides doivent être >= 0.")
        @Schema(example = "14.0")
        double fatG,

        @DecimalMin(value = "0.0", message = "Les protéines doivent être >= 0.")
        @Schema(example = "16.0")
        double proteinG,

        @Schema(description = "Liste d'ingrédients mise à jour (optionnelle : conserve les précédents si omise)")
        List<@Valid IngredientDto> ingredients,

        @Size(max = 1000)
        @Schema(description = "Conseil santé (optionnel)")
        String healthTip,

        @Size(max = 500)
        @Schema(description = "Note de correction (optionnelle)", example = "Portion ajustée après pesée")
        String note
) {
}
