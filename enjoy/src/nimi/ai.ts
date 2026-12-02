import { createNimiLocalAppTextModel, type NimiGenerateTextRequest } from "@nimiplatform/sdk/ai";
import { createNimiLocalAppRuntimeScenarioJobClient } from "@nimiplatform/sdk/app";
import { runRuntimeSpeechSynthesize, runRuntimeSpeechTranscribe } from "@nimiplatform/kit/features/generation/runtime";
import { currentScope } from "./session";

type Turn = { role: "system" | "assistant" | "user"; text: string };
export async function generateText(messages: Turn[], options: Pick<NimiGenerateTextRequest, "parameters" | "responseFormat" | "signal"> = {}) {
  const scope = currentScope();
  const signal = options.signal ? AbortSignal.any([scope.signal, options.signal]) : scope.signal;
  const model = createNimiLocalAppTextModel(scope.client.ai);
  const result = await model.generateText({
    ...options, signal,
    messages: messages.map(({ role, text }) => ({ role, content: [{ type: "text", text }] })),
  });
  signal.throwIfAborted();
  if (result.finishReason !== "stop" || !result.text.trim()) throw new Error("Nimi did not return a complete text response.");
  return result.text;
}

function speechRequest(surfaceId: string) {
  const scope = currentScope();
  return {
    appId: "io.github.nimiplatform.everyone-can-use-english",
    runtime: { ai: createNimiLocalAppRuntimeScenarioJobClient(scope.client.ai) },
    scenarioId: crypto.randomUUID(), surfaceId, signal: scope.signal, observationSignal: scope.signal,
  };
}

export async function transcribeAudio(blob: Blob, language: string) {
  const request = speechRequest("enjoy.transcription");
  const audio = { type: "bytes" as const, bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: "audio/wav" };
  request.signal.throwIfAborted();
  const result = await runRuntimeSpeechTranscribe({ ...request, audio, language });
  request.signal.throwIfAborted();
  if (result.ok === false) throw result.error;
  return { engine: "nimi", model: result.trace?.modelResolved || "nimi", transcript: result.output.text, segmentTimeline: [] as import("echogarden/dist/utilities/Timeline").TimelineEntry[] };
}

export async function synthesizeSpeech(text: string, language?: string) {
  const scope = currentScope();
  const request = speechRequest("enjoy.read-aloud");
  const result = await runRuntimeSpeechSynthesize({ ...request, text, language });
  scope.signal.throwIfAborted();
  if (result.ok === false) throw result.error;
  const id = result.output.firstArtifact?.artifactId;
  if (!id) throw new Error("Nimi returned no speech recording.");
  const audio = await scope.client.ai.artifacts.read(id);
  scope.signal.throwIfAborted();
  return { buffer: Uint8Array.from(audio.bytes).buffer, type: audio.mimeType, model: result.trace?.modelResolved || "nimi" };
}
