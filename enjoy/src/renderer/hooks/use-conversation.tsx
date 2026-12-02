import { useContext } from "react";
import { v4 } from "uuid";
import { AppSettingsProviderContext } from "@renderer/context";
import { generateText } from "@/nimi/ai";
import { useSpeech } from "./use-speech";
export const useConversation = () => {
  const { EnjoyApp } = useContext(AppSettingsProviderContext);
  const { tts } = useSpeech();

  const fetchChatHistory = async (conversation: ConversationType) => {
    let limit = conversation.configuration.historyBufferSize;
    if (!limit || limit < 0) {
      limit = 0;
    }
    const _messages: MessageType[] = await EnjoyApp.messages.findAll({
      where: { conversationId: conversation.id },
      order: [["createdAt", "DESC"]],
      limit,
    });

    return _messages.reverse().map(message => ({ role: message.role, text: message.content }));
  };

  const chat = async (
    message: Partial<MessageType>,
    params: {
      conversation: ConversationType;
    }
  ): Promise<Partial<MessageType>[]> => {
    const { conversation } = params;

    if (conversation.type === "gpt") {
      return askGPT(message, params);
    } else if (conversation.type === "tts") {
      return askTTS(message, params);
    } else {
      return [];
    }
  };

  /*
   * Ask GPT
   * chat with GPT conversation
   * Use LLM to generate response
   */
  const askGPT = async (
    message: Partial<MessageType>,
    params: {
      conversation: ConversationType;
    }
  ): Promise<Partial<MessageType>[]> => {
    const { conversation } = params;
    const chatHistory = await fetchChatHistory(conversation);
    const config = conversation.configuration;
    const texts = [];
    for (let i = 0; i < (config.numberOfChoices || 1); i++) {
      texts.push(await generateText([
      { role: "system", text: config.roleDefinition }, ...chatHistory,
      { role: "user", text: message.content },
      ], { parameters: { temperature: config.temperature, maxTokens: config.maxTokens > 0 ? config.maxTokens : undefined,
        presencePenalty: config.presencePenalty, frequencyPenalty: config.frequencyPenalty } }));
    }
    const replies = texts.map(content => ({ id: v4(), content, role: "assistant" as MessageRoleEnum, conversationId: conversation.id }));

    message.role = "user" as MessageRoleEnum;
    message.conversationId = conversation.id;

    await EnjoyApp.messages.createInBatch([message, ...replies]);

    return replies;
  };

  /*
   * Ask TTS
   * chat with TTS conversation
   * It reply with the same text
   * and create speech using TTS
   */
  const askTTS = async (
    message: Partial<MessageType>,
    params: {
      conversation: ConversationType;
    }
  ): Promise<Partial<MessageType>[]> => {
    const { conversation } = params;
    const reply: MessageType = {
      id: v4(),
      content: message.content,
      role: "assistant" as MessageRoleEnum,
      conversationId: conversation.id,
      speeches: [],
    };
    message.role = "user" as MessageRoleEnum;
    message.conversationId = conversation.id;

    const speech = await tts({
      sourceType: "Message",
      sourceId: reply.id,
      text: reply.content,
      configuration: conversation.configuration.tts,
    });
    await EnjoyApp.messages.createInBatch([message, reply]);

    reply.speeches = [speech];

    return [reply];
  };

  return {
    chat,
  };
};
