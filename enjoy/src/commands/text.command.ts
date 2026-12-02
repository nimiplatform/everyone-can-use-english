import { generateText } from "../nimi/ai";

export function textCommand(prompt: string, options: { temperature?: number } = {}) {
  return generateText([{ role: "user", text: prompt }], { parameters: { temperature: options.temperature ?? 0 } });
}
