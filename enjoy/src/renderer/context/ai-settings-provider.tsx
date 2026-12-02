import { createContext, useContext, type ReactNode } from "react";
import { AppSettingsProviderContext } from "./app-settings-provider";
import { SttEngineOptionEnum } from "@/types/enums";
import { GPT_PROVIDERS } from "../components/conversations/gpt-providers";
import { TTS_PROVIDERS } from "../components/conversations/tts-providers";

const defaults = {
  currentGptEngine: { name: "nimi", models: { default: "nimi" } },
  sttEngine: SttEngineOptionEnum.NIMI,
  ttsConfig: { engine: "nimi", model: "nimi", voice: "", language: "en-US" },
  gptProviders: GPT_PROVIDERS, ttsProviders: TTS_PROVIDERS,
};
export const AISettingsProviderContext = createContext(defaults);
export function AISettingsProvider({ children }: { children: ReactNode }) {
  const { learningLanguage } = useContext(AppSettingsProviderContext);
  return <AISettingsProviderContext.Provider value={{ ...defaults, ttsConfig: { ...defaults.ttsConfig, language: learningLanguage } }}>
    {children}
  </AISettingsProviderContext.Provider>;
}
