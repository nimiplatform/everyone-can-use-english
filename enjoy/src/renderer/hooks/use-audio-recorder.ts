import { useEffect, useRef, useState } from "react";

export function useAudioRecorder(constraints?: MediaTrackConstraints, onError?: (cause: DOMException) => void, options?: MediaRecorderOptions) {
  const [mediaRecorder, setRecorder] = useState<MediaRecorder>();
  const [recordingBlob, setBlob] = useState<Blob>();
  const [state, setState] = useState<RecordingState>("inactive");
  const [recordingTime, setTime] = useState(0);
  const generation = useRef(0);
  const active = useRef<MediaRecorder | null>(null);
  const opening = useRef(false);
  useEffect(() => () => {
    generation.current++;
    const recorder = active.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recorder?.stream.getTracks().forEach(track => track.stop());
    active.current = null;
  }, []);
  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setTime(seconds => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  async function startRecording() {
    if (opening.current || active.current) return;
    opening.current = true;
    const id = ++generation.current;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: constraints || true });
      if (generation.current !== id) { stream.getTracks().forEach(track => track.stop()); return; }
      const recorder = new MediaRecorder(stream, options);
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach(track => track.stop());
        if (generation.current !== id) return;
        active.current = null; setState("inactive"); setRecorder(undefined);
        setBlob(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorder.start();
      active.current = recorder; setBlob(undefined); setRecorder(recorder); setState("recording"); setTime(0);
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop());
      if (id === generation.current) onError?.(error as DOMException);
    } finally { opening.current = false; }
  }
  function stopRecording() {
    const recorder = active.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    else if (opening.current) generation.current++;
  }
  function togglePauseResume() {
    const recorder = active.current;
    if (recorder?.state === "paused") { recorder.resume(); setState("recording"); }
    else if (recorder?.state === "recording") { recorder.pause(); setState("paused"); }
  }
  return { startRecording, stopRecording, togglePauseResume, recordingBlob, isRecording: state !== "inactive", isPaused: state === "paused", recordingTime, mediaRecorder };
}
