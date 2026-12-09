package fr.epita.nutrivision.itadaki.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;

@Schema(description = "Préférences optionnelles pour la suggestion du Coach Cuisine")
public record CoachSuggestRequestDto(
        @Size(max = 500, message = "Les préférences ne doivent pas dépasser 500 caractères.")
        @Schema(example = "Rapide en 15 minutes, riche en protéines, sans lactose")
        String preferences
) {
}
