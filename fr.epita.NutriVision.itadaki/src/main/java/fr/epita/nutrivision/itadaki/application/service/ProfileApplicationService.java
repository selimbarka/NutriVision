package fr.epita.nutrivision.itadaki.application.service;

import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.port.in.ManageUserProfileUseCase;
import fr.epita.nutrivision.itadaki.domain.port.out.UserProfileRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.springframework.stereotype.Service;

@Service
public class ProfileApplicationService implements ManageUserProfileUseCase {

    private final UserProfileRepositoryPort profileRepository;
    private final CalorieCalculator calorieCalculator;

    public ProfileApplicationService(UserProfileRepositoryPort profileRepository,
                                     CalorieCalculator calorieCalculator) {
        this.profileRepository = profileRepository;
        this.calorieCalculator = calorieCalculator;
    }

    @Override
    public UserProfile getProfile() {
        return profileRepository.findDefault()
                .orElseGet(() -> profileRepository.save(UserProfile.defaultProfile()));
    }

    @Override
    public UserProfile updateProfile(UserProfile profile) {
        return profileRepository.save(profile);
    }

    @Override
    public DailyTargets getDailyTargets() {
        return calorieCalculator.calculateDailyTargets(getProfile());
    }
}
