package fr.epita.nutrivision.itadaki.domain.port.in;

import fr.epita.nutrivision.itadaki.domain.model.DashboardSummary;

public interface GetDashboardUseCase {
    DashboardSummary getDashboard(int days);
}
