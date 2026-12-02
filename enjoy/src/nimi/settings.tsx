import { useEffect, useState } from "react";
import { ModelConfigAIConfigSurface } from "@nimiplatform/kit/features/model-config";
import { useNimiAppSession } from "@nimiplatform/kit/auth/app";

export function ModelSettings() {
  const { snapshot } = useNimiAppSession();
  const scope = snapshot.runtime.status === "connected" ? snapshot.runtime.scope : null;
  const [config, setConfig] = useState<Awaited<ReturnType<NonNullable<typeof scope>["client"]["aiConfig"]["get"]>>>();
  const [issue, setIssue] = useState("");
  async function refresh() {
    if (!scope) return;
    try {
      const next = await scope.client.aiConfig.get();
      if (!scope.signal.aborted) { setConfig(next); setIssue(""); }
    } catch (error) {
      if (!scope.signal.aborted) setIssue(error instanceof Error ? error.message : String(error));
    }
  }
  useEffect(() => { setConfig(undefined); void refresh(); }, [scope]);
  if (!scope) return null;
  return <section>{issue && <p role="alert">{issue}</p>}
    <ModelConfigAIConfigSurface context={{ owner: "app-ai-config", appId: "io.github.nimiplatform.everyone-can-use-english" }}
      language={navigator.language} capabilityContracts={["text.generate", "audio.transcribe", "audio.synthesize"]}
      capabilities={config?.config?.capabilities ?? (config ? null : undefined)} revision={config?.revision} effectiveSelections={config?.effectiveSelections}
      listOptions={query => scope.client.aiConfig.listOptions(query)}
      onOverwrite={async input => { const result = await scope.client.aiConfig.overwrite(input); await refresh(); return result; }}
      loading={!config && !issue} loadError={issue || null} onRetry={() => void refresh()} />
  </section>;
}
