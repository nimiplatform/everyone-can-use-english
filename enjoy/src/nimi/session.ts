import type { NimiAppSession } from "@nimiplatform/kit/core/app-session";

let session: NimiAppSession;

export function bindEnjoySession(value: NimiAppSession) {
  session = value;
}

export function currentScope() {
  const runtime = session.getSnapshot().runtime;
  if (runtime.status !== "connected") throw new Error("Connect to Nimi to use AI.");
  runtime.scope.signal.throwIfAborted();
  return runtime.scope;
}
