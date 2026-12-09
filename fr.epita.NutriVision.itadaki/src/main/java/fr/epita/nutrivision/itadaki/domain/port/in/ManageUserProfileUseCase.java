package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.DailyTargets;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;

public interface ManageUserProfileUseCase {
    UserProfile getProfile();
    UserProfile updateProfile(UserProfile profile);
    DailyTargets getDailyTargets();
}
