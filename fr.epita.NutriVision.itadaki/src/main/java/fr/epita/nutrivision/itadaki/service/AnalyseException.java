package fr.epita.nutrivision.itadaki.service;

/**
 * L'analyse n'a pas pu aboutir : image illisible, appel au modèle en échec
 * ou réponse du modèle impossible à convertir en AnalyseResultDTO.
 */
public class AnalyseException extends RuntimeException {

    public AnalyseException(String message) {
        super(message);
    }

    public AnalyseException(String message, Throwable cause) {
        super(message, cause);
    }
}
