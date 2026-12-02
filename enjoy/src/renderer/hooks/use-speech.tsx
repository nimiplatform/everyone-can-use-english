import { useContext } from "react";
import { AppSettingsProviderContext } from "@renderer/context";
import { synthesizeSpeech } from "@/nimi/ai";

export const useSpeech = () => {
  const { EnjoyApp, learningLanguage } = useContext(AppSettingsProviderContext);
  const tts = async (params: Partial<SpeechType>) => {
    const { buffer, type, model } = await synthesizeSpeech(params.text, params.configuration?.language || learningLanguage);
    return EnjoyApp.speeches.create({
      text: params.text, sourceId: params.sourceId, sourceType: params.sourceType,
      section: params.section, segment: params.segment,
      configuration: { engine: "nimi", model, voice: "" },
    }, { type, arrayBuffer: buffer });
  };
  return { tts };
};
