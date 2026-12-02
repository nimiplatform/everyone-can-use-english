import { useState } from "react";
import { currentScope } from "./session";
import { integrationId, listNotes, type StudyNote } from "./library-contract";
import { translateCommand } from "../commands/translate.command";

async function readNotes(offset: number): Promise<StudyNote[]> {
  const { client, signal } = currentScope();
  const targets = (await client.integration.listCatalog()).filter(row =>
    row.integrationId === integrationId && row.available && row.permittedOperations.includes(listNotes));
  signal.throwIfAborted();
  if (targets.length !== 1) throw new Error("Open your Enjoy desktop library and allow access to its study notes in Nimi Home.");
  let call = await client.integration.invoke({ targetRef: targets[0].targetRef, operation: listNotes, inputJson: JSON.stringify({ offset }) });
  while (call.status === "accepted") {
    await new Promise(resolve => setTimeout(resolve, 180));
    signal.throwIfAborted();
    call = await client.integration.getCall({ callId: call.callId });
  }
  signal.throwIfAborted();
  if (call.status !== "completed") throw new Error(call.errorCode || call.status);
  const data = JSON.parse(call.resultJson);
  if (!Array.isArray(data.notes) || data.notes.some((n: StudyNote) => typeof n?.id !== "string" || typeof n.content !== "string")) throw new Error("Invalid response from Enjoy.");
  return data.notes;
}

export function Companion() {
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [offset, setOffset] = useState(0);
  const [source, setSource] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState("zh-CN");
  async function act(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }
  async function list(start: number) {
    const page = await readNotes(start); setNotes(page); setOffset(start);
    if (!page.length) setResult("No study notes on this page.");
  }
  return <main className="enjoy-companion"><h1>Enjoy</h1>
    <p>Read a note from your desktop library or paste a passage to translate.</p>
    <button disabled={busy} onClick={() => void act(() => list(0))}>Open my study notes</button>
    {notes.map(note => <p key={note.id}><button disabled={busy} onClick={() => { setSource(note.content); setResult(""); }}>{note.content}</button></p>)}
    {offset > 0 && <button disabled={busy} onClick={() => void act(() => list(offset-12))}>Previous notes</button>}
    {notes.length === 12 && <button disabled={busy} onClick={() => void act(() => list(offset+12))}>Next notes</button>}
    <label>Passage<textarea readOnly={busy} value={source} onChange={e => {setSource(e.target.value); setResult("");}} /></label>
    <label>Translate into <select disabled={busy} value={target} onChange={e => setTarget(e.target.value)}>
      <option value="zh-CN">中文</option><option value="en-US">English</option><option value="es-ES">Español</option></select></label>
    <button disabled={busy || !source.trim()} onClick={() => void act(async () => setResult(await translateCommand(source,target)))}>Translate</button>
    {busy && <p role="status">Working…</p>}{error && <p role="alert">{error}</p>}{result && <p>{result}</p>}
  </main>;
}
