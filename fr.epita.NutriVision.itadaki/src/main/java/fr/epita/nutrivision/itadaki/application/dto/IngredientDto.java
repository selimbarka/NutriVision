package fr.epita.nutrivision.itadaki.application.dto;

import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Ingrédient identifié dans un plat")
public record IngredientDto(
        @NotBlank(message = "Le nom de l'ingrédient est obligatoire.")
        @Schema(example = "Riz basmati cuit")
        String name,

        @DecimalMin(value = "0.0", message = "La quantité doit être >= 0.")
        @Schema(example = "150.0")
        double quantityGrams,

        @DecimalMin(value = "0.0")
        @Schema(example = "42.0")
        double carbsG,

        @DecimalMin(value = "0.0")
        @Schema(example = "0.5")
        double fatG,

        @DecimalMin(value = "0.0")
        @Schema(example = "4.0")
        double proteinG,

        @Schema(description = "Calories calculées via la formule d'Atwater (4G + 4P + 9L)", example = "188.5")
        double calories
) {
    public static IngredientDto from(Ingredient ingredient) {
        return new IngredientDto(
                ingredient.name(),
                ingredient.quantityGrams(),
                ingredient.macros().carbsG(),
                ingredient.macros().fatG(),
                ingredient.macros().proteinG(),
                ingredient.calories()
        );
    }

    public Ingredient toDomain() {
        return new Ingredient(name, quantityGrams, new Macros(carbsG, fatG, proteinG), Math.max(0.0, calories));
    }
}
