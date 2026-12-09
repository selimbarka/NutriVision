package fr.epita.nutrivision.itadaki.domain.model;

/**
 * Macronutriments en grammes. Valeurs toujours finies et >= 0.
 */
public record Macros(double carbsG, double fatG, double proteinG) {

    public static final Macros ZERO = new Macros(0.0, 0.0, 0.0);

    public Macros {
        carbsG = sanitize(carbsG, "glucides");
        fatG = sanitize(fatG, "lipides");
        proteinG = sanitize(proteinG, "protéines");
    }

    public Macros add(Macros other) {
        if (other == null) {
            return this;
        }
        return new Macros(
                round1(this.carbsG + other.carbsG),
                round1(this.fatG + other.fatG),
                round1(this.proteinG + other.proteinG)
        );
    }

    public Macros remainingAgainst(Macros target) {
        return new Macros(
                round1(Math.max(0.0, target.carbsG - this.carbsG)),
                round1(Math.max(0.0, target.fatG - this.fatG)),
                round1(Math.max(0.0, target.proteinG - this.proteinG))
        );
    }

    private static double sanitize(double value, String label) {
        if (Double.isNaN(value) || Double.isInfinite(value) || value < 0.0) {
            throw new IllegalArgumentException("La valeur de " + label + " doit être positive ou nulle.");
        }
        return round1(value);
    }

    public static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
