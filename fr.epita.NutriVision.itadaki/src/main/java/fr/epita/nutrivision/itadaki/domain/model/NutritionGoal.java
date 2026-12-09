package fr.epita.nutrivision.itadaki.domain.model;

public enum NutritionGoal {
    LOSE(-400.0),
    MAINTAIN(0.0),
    GAIN(300.0);

    private final double calorieDelta;

    NutritionGoal(double calorieDelta) {
        this.calorieDelta = calorieDelta;
    }

    public double calorieDelta() {
        return calorieDelta;
    }
}
