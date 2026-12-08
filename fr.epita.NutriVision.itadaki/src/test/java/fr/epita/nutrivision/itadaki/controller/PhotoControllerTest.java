package fr.epita.nutrivision.itadaki.controller;

import com.jayway.jsonpath.JsonPath;
import fr.epita.nutrivision.itadaki.model.Correction;
import fr.epita.nutrivision.itadaki.repository.CorrectionRepository;
import fr.epita.nutrivision.itadaki.repository.PhotoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Parcours complet upload → correction → historique, avec un faux modèle à la place de Groq. */
@SpringBootTest(properties = {
        "spring.ai.model.chat=none",
        "spring.datasource.url=jdbc:h2:mem:photo-controller-test"
})
class PhotoControllerTest {

    private static final String REPONSE_ANALYSE = """
            {"nomPlat": "Pâtes carbonara", "glucides": 75, "lipides": 22.5, "proteines": 25, "calories": 610}""";
    private static final String REPONSE_REANALYSE = """
            {"nomPlat": "Risotto aux champignons", "glucides": 60, "lipides": 15, "proteines": 10, "calories": 415}""";

    @TempDir
    static Path dossierUpload;

    /** Réponse imposée au faux modèle ; null = réponse normale selon le prompt. */
    static String reponseForcee;

    @DynamicPropertySource
    static void proprietes(DynamicPropertyRegistry registry) {
        registry.add("itadaki.upload-dir", dossierUpload::toString);
    }

    @TestConfiguration
    static class FauxModele {
        @Bean
        ChatModel chatModel() {
            return prompt -> {
                String reponse = reponseForcee != null ? reponseForcee
                        : prompt.getUserMessage().getText().contains("indication de correction")
                        ? REPONSE_REANALYSE : REPONSE_ANALYSE;
                return new ChatResponse(List.of(new Generation(new AssistantMessage(reponse))));
            };
        }
    }

    @Autowired
    WebApplicationContext context;
    @Autowired
    PhotoRepository photoRepository;
    @Autowired
    CorrectionRepository correctionRepository;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        reponseForcee = null;
    }

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G'};

    private static MockMultipartFile photo() {
        return new MockMultipartFile("image", "plat.png", "image/png", PNG);
    }

    private static long nombreDeFichiers() throws IOException {
        try (Stream<Path> fichiers = Files.list(dossierUpload)) {
            return fichiers.count();
        }
    }

    private static long lire(String json, String champ) {
        return JsonPath.<Number>read(json, "$." + champ).longValue();
    }

    private String uploader(MockMultipartFile fichier) throws Exception {
        return mvc.perform(multipart("/api/photos").file(fichier))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    @Test
    void uploadPuisCorrectionPuisHistorique() throws Exception {
        long fichiersAvant = nombreDeFichiers();

        mvc.perform(multipart("/api/photos").file(photo()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nomPlat").value("Pâtes carbonara"))
                .andExpect(jsonPath("$.calories").value(610.0))
                .andExpect(jsonPath("$.corrigee").value(false));
        assertThat(nombreDeFichiers()).isEqualTo(fichiersAvant + 1);

        long analyseId = lire(uploader(photo()), "id");
        String indication = "C'est un risotto aux champignons";

        String json = mvc.perform(post("/api/analyses/{id}/correction", analyseId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"indication\": \"" + indication + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nomPlat").value("Risotto aux champignons"))
                .andExpect(jsonPath("$.corrigee").value(true))
                .andReturn().getResponse().getContentAsString();
        long nouvelleAnalyseId = lire(json, "id");
        assertThat(nouvelleAnalyseId).isNotEqualTo(analyseId);

        Correction correction = correctionRepository.findAll().stream()
                .filter(c -> c.getAnalyse().getId().equals(nouvelleAnalyseId))
                .findFirst().orElseThrow();
        assertThat(correction.getIndicationUtilisateur()).isEqualTo(indication);

        // La photo corrigée est la plus récente : en tête, avec la correction avant l'analyse d'origine
        mvc.perform(get("/api/historique"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].analyses.length()").value(2))
                .andExpect(jsonPath("$[0].analyses[0].id").value(nouvelleAnalyseId))
                .andExpect(jsonPath("$[0].analyses[0].corrigee").value(true))
                .andExpect(jsonPath("$[0].analyses[1].id").value(analyseId))
                .andExpect(jsonPath("$[1].analyses[0].nomPlat").value("Pâtes carbonara"));
    }

    @Test
    void refuseUnFichierQuiNEstPasUneImage() throws Exception {
        long fichiersAvant = nombreDeFichiers();
        var pdf = new MockMultipartFile("image", "menu.pdf", "application/pdf", new byte[]{1, 2, 3});

        mvc.perform(multipart("/api/photos").file(pdf))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(startsWith("Format d'image non supporté")));
        assertThat(nombreDeFichiers()).isEqualTo(fichiersAvant);
    }

    @Test
    void echecDuModeleRenvoie502SansRienEnregistrer() throws Exception {
        long photosAvant = photoRepository.count();
        long fichiersAvant = nombreDeFichiers();
        reponseForcee = "Désolé, je ne peux pas analyser cette image.";

        mvc.perform(multipart("/api/photos").file(photo()))
                .andExpect(status().isBadGateway());
        assertThat(photoRepository.count()).isEqualTo(photosAvant);
        assertThat(nombreDeFichiers()).isEqualTo(fichiersAvant);
    }

    @Test
    void correctionDUneAnalyseInexistanteRenvoie404() throws Exception {
        mvc.perform(post("/api/analyses/{id}/correction", 999_999)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"indication\": \"risotto\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void renvoieLImageAvecLeBonContentTypeEtSonUrlDansLHistorique() throws Exception {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2};
        long photoJpeg = lire(uploader(new MockMultipartFile("image", "plat.jpg", "image/jpeg", jpeg)), "photoId");
        long photoPng = lire(uploader(photo()), "photoId");

        mvc.perform(get("/api/photos/{id}/image", photoJpeg))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(content().bytes(jpeg));
        mvc.perform(get("/api/photos/{id}/image", photoPng))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG));

        mvc.perform(get("/api/historique"))
                .andExpect(jsonPath("$[0].photoId").value(photoPng))
                .andExpect(jsonPath("$[0].imageUrl").value("/api/photos/" + photoPng + "/image"))
                .andExpect(jsonPath("$[1].imageUrl").value("/api/photos/" + photoJpeg + "/image"));
    }

    @Test
    void imageDUnePhotoInexistanteRenvoie404() throws Exception {
        // En-tête Accept envoyé par un navigateur pour une balise <img>
        mvc.perform(get("/api/photos/{id}/image", 999_999)
                        .header("Accept", "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Photo 999999 introuvable."));
    }

    @Test
    void correctionSansIndicationRenvoie400() throws Exception {
        long analyseId = lire(uploader(photo()), "id");

        mvc.perform(post("/api/analyses/{id}/correction", analyseId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"indication\": \"  \"}"))
                .andExpect(status().isBadRequest());
    }
}
