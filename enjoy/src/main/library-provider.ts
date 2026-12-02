import type { NimiLocalAppIntegrationClient } from "@nimiplatform/sdk/app";
import { integrationId, listNotes } from "../nimi/library-contract";
import db from "./db";
import { Note } from "./db/models";

const operation = {
  name: listNotes, displayName: "Read study notes", description: "Read a page of notes from the Enjoy library currently open on this PC.",
  inputSchemaJson: JSON.stringify({ type: "object", properties: { offset: { type: "integer", minimum: 0 } }, required: ["offset"], additionalProperties: false }),
  outputSchemaJson: JSON.stringify({ type: "object", properties: { notes: { type: "array", items: { type: "object", properties: { id: { type: "string" }, content: { type: "string" } }, required: ["id", "content"] } } }, required: ["notes"] }),
  effect: "read", supportsCancel: false, retryPolicy: "none",
};

export async function provideLibrary(api: NimiLocalAppIntegrationClient, signal: AbortSignal) {
  const target = await api.registerProvider({ integrationId, displayName: "Enjoy library", operations: [operation], skill: "Read the study notes from the Enjoy account open on this PC." });
  try {
    while (!signal.aborted) {
      const { calls } = await api.pollProvider({ waitMs: 25000 });
      for (const call of calls) {
        signal.throwIfAborted();
        let resultJson = "", errorCode = "";
        try {
          if (call.operation !== listNotes) throw new Error("ENJOY_UNKNOWN_OPERATION");
          if (!db.connection) throw new Error("ENJOY_LIBRARY_CLOSED");
          const { offset } = JSON.parse(call.inputJson);
          if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("ENJOY_INVALID_OFFSET");
          const connection = db.connection;
          const notes = await Note.findAll({ attributes: ["id", "content"], order: [["createdAt","DESC"], ["id","ASC"]], limit: 12, offset, raw: true });
          if (connection !== db.connection) throw new Error("ENJOY_LIBRARY_CLOSED");
          resultJson = JSON.stringify({ notes });
        } catch (error) {
          errorCode = error instanceof Error && /^ENJOY_[A-Z_]+$/.test(error.message) ? error.message : "ENJOY_READ_FAILED";
        }
        signal.throwIfAborted();
        await api.completeProvider({ callId: call.callId, resultJson, errorCode });
      }
    }
  } finally {
    await api.unregisterProvider({ targetRef: target.targetRef });
  }
}
