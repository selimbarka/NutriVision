package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.application.dto.ProfileDto;
import fr.epita.nutrivision.itadaki.application.dto.UpdateProfileRequestDto;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.port.in.ManageUserProfileUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(path = "/api/profile", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Profil & Objectifs", description = "Profil utilisateur et calcul automatique du TDEE (Mifflin-St Jeor)")
public class ProfileController {

    private final ManageUserProfileUseCase profileUseCase;

    public ProfileController(ManageUserProfileUseCase profileUseCase) {
        this.profileUseCase = profileUseCase;
    }

    @Operation(summary = "Récupérer le profil et les objectifs journaliers calculés")
    @GetMapping
    public ProfileDto getProfile() {
        UserProfile profile = profileUseCase.getProfile();
        return ProfileDto.from(profile, profileUseCase.getDailyTargets());
    }

    @Operation(summary = "Mettre à jour le profil et recalculer le TDEE")
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ProfileDto updateProfile(@Valid @RequestBody UpdateProfileRequestDto request) {
        UserProfile updated = profileUseCase.updateProfile(request.toDomain());
        return ProfileDto.from(updated, profileUseCase.getDailyTargets());
    }
}
