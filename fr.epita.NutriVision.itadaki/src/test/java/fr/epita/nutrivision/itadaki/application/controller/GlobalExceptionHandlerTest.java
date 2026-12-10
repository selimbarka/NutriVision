package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.domain.exception.AiAnalysisException;
import fr.epita.nutrivision.itadaki.domain.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.http.ProblemDetail;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsAllCustomAndSpringExceptionsToProblemDetail() {
        ProblemDetail badReq = handler.handleBadRequest(new IllegalArgumentException("Invalide"));
        assertThat(badReq.getStatus()).isEqualTo(400);
        assertThat(badReq.getDetail()).isEqualTo("Invalide");

        ProblemDetail missingPart = handler.handleMissingPart(new MissingServletRequestPartException("image"));
        assertThat(missingPart.getStatus()).isEqualTo(400);
        assertThat(missingPart.getDetail()).contains("image");

        ProblemDetail unreadable = handler.handleUnreadableBody(null);
        assertThat(unreadable.getStatus()).isEqualTo(400);

        ProblemDetail notFound = handler.handleNotFound(new ResourceNotFoundException("Introuvable"));
        assertThat(notFound.getStatus()).isEqualTo(404);

        ProblemDetail tooLarge = handler.handleTooLarge(new MaxUploadSizeExceededException(20_971_520));
        assertThat(tooLarge.getStatus()).isEqualTo(413);
        assertThat(tooLarge.getDetail()).contains("20 Mo");

        ProblemDetail aiFail = handler.handleAiFailure(new AiAnalysisException("Timeout", new RuntimeException("boom")));
        assertThat(aiFail.getStatus()).isEqualTo(502);
        assertThat(aiFail.getDetail()).isEqualTo("Timeout");
    }
}
