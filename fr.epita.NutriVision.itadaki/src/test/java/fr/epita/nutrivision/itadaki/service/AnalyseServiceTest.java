package fr.epita.nutrivision.itadaki.service;

import fr.epita.nutrivision.itadaki.dto.AnalyseResultDTO;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.content.Media;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.util.MimeTypeUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AnalyseServiceTest {

    private static final byte[] IMAGE = {(byte) 0x89, 'P', 'N', 'G'};

    private Prompt promptRecu;
    private String reponseDuModele;

    private final ChatModel fauxModele = prompt -> {
        promptRecu = prompt;
        return new ChatResponse(List.of(new Generation(new AssistantMessage(reponseDuModele))));
    };

    private final AnalyseService service = new AnalyseService(ChatClient.builder(fauxModele));

    private static MockMultipartFile photo() {
        return new MockMultipartFile("image", "plat.png", "image/png", IMAGE);
    }

    @Test
    void analyserEnvoieLImageEtConvertitLaReponseJson() {
        reponseDuModele = """
                <think>Je vois des pâtes avec une sauce crémeuse...</think>
                ```json
                {"nomPlat": "Pâtes carbonara", "glucides": 75.0, "lipides": 22.5, "proteines": 25.0, "calories": 610.0}
                ```
                """;

        AnalyseResultDTO resultat = service.analyser(photo());

        assertThat(resultat).isEqualTo(new AnalyseResultDTO("Pâtes carbonara", 75.0, 22.5, 25.0, 610.0));

        assertThat(promptRecu.getSystemMessage().getText()).contains("nutritionniste");
        UserMessage message = promptRecu.getUserMessage();
        assertThat(message.getText())
                .contains("Analyse le plat")
                .contains("\"nomPlat\"")          // schéma JSON ajouté par le BeanOutputConverter
                .contains("en grammes");          // descriptions des champs reprises dans le schéma
        assertThat(message.getMedia()).singleElement().satisfies(media -> {
            assertThat(media.getMimeType()).isEqualTo(MimeTypeUtils.IMAGE_PNG);
            assertThat(media.getDataAsByteArray()).isEqualTo(IMAGE);
        });
    }

    @Test
    void reanalyserAjouteLIndicationDeCorrectionAuPrompt() {
        reponseDuModele = """
                {"nomPlat": "Risotto aux champignons", "glucides": 60, "lipides": 15, "proteines": 10, "calories": 415}
                """;
        String indication = "Ce n'est pas des pâtes mais un risotto {aux champignons}";

        AnalyseResultDTO resultat = service.reanalyser(photo(), indication);

        assertThat(resultat.nomPlat()).isEqualTo("Risotto aux champignons");
        assertThat(promptRecu.getUserMessage().getText()).contains(indication);
        assertThat(promptRecu.getUserMessage().getMedia()).extracting(Media::getMimeType)
                .containsExactly(MimeTypeUtils.IMAGE_PNG);
    }

    @Test
    void reanalyserRefuseUneIndicationVide() {
        assertThatThrownBy(() -> service.reanalyser(photo(), "  "))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void refuseUnFichierQuiNEstPasUneImage() {
        var pdf = new MockMultipartFile("image", "menu.pdf", "application/pdf", new byte[]{1, 2, 3});

        assertThatThrownBy(() -> service.analyser(pdf))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("image");
    }

    @Test
    void signaleUneReponseNonJsonDuModele() {
        reponseDuModele = "Désolé, je ne peux pas analyser cette image.";

        assertThatThrownBy(() -> service.analyser(photo()))
                .isInstanceOf(AnalyseException.class);
    }
}
