package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.application.dto.CoachSuggestRequestDto;
import fr.epita.nutrivision.itadaki.application.dto.RecipeSuggestionDto;
import fr.epita.nutrivision.itadaki.domain.port.in.SuggestRecipeUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(path = "/api/coach", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Coach Cuisine (Tools & MCP)", description = "Suggestion de recettes calibrées aux macros restantes via Llama 3.3 70B + @Tool + MCP")
public class CoachController {

    private final SuggestRecipeUseCase suggestRecipeUseCase;

    public CoachController(SuggestRecipeUseCase suggestRecipeUseCase) {
        this.suggestRecipeUseCase = suggestRecipeUseCase;
    }

    @Operation(summary = "Suggérer une recette adaptée aux calories et macros restantes du jour")
    @PostMapping("/suggest")
    public RecipeSuggestionDto suggestRecipe(@Valid @RequestBody(required = false) CoachSuggestRequestDto request) {
        String preferences = request == null ? null : request.preferences();
        return RecipeSuggestionDto.from(suggestRecipeUseCase.suggestRecipe(preferences));
    }
}
