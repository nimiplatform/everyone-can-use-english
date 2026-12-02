import { z, type ZodTypeAny } from "zod";
import { generateText } from "../nimi/ai";

export async function jsonCommand<S extends ZodTypeAny>(prompt: string, { schema }: { schema: S }): Promise<z.infer<S>> {
  const text = await generateText([{ role: "user", text: prompt }], { responseFormat: { type: "json-object" } });
  return schema.parse(JSON.parse(text));
}
