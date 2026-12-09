package fr.epita.nutrivision.itadaki.infra.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Expose deux ChatClient distincts :
 * - visionChatClient : modèle Vision (Groq Llama 4 Scout), Structured Output uniquement, AUCUN tool.
 * - coachChatClient  : modèle texte (Groq Llama 3.3 70B), réservé aux @Tool locaux et MCP.
 */
@Configuration
public class AiConfig {

    @Bean("visionChatClient")
    public ChatClient visionChatClient(
            ChatModel chatModel,
            @Value("${itadaki.ai.vision-model}") String visionModel) {
        return ChatClient.builder(chatModel)
                .defaultOptions(optionsForModel(chatModel, visionModel, 0.2))
                .build();
    }

    @Bean("coachChatClient")
    public ChatClient coachChatClient(
            ChatModel chatModel,
            @Value("${itadaki.ai.coach-model}") String coachModel) {
        return ChatClient.builder(chatModel)
                .defaultOptions(optionsForModel(chatModel, coachModel, 0.5))
                .build();
    }

    private static ChatOptions.Builder optionsForModel(ChatModel chatModel, String model, double temperature) {
        if (chatModel instanceof OpenAiChatModel) {
            return OpenAiChatOptions.builder()
                    .model(model)
                    .temperature(temperature);
        }
        return ChatOptions.builder()
                .model(model)
                .temperature(temperature);
    }
}
