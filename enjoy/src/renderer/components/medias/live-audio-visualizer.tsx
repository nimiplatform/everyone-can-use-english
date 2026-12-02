import { useEffect, useRef } from "react";

type Props = {
  mediaRecorder: MediaRecorder; width: number; height: number | string; barWidth: number; gap: number;
  fftSize: number; maxDecibels: number; minDecibels: number; smoothingTimeConstant: number; barColor?: string;
};
export function LiveAudioVisualizer({ mediaRecorder, width, height, barWidth, gap, fftSize, maxDecibels, minDecibels, smoothingTimeConstant, barColor }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !mediaRecorder?.stream.active) return;
    const pixels = canvas.current.height;
    const audio = new AudioContext();
    const source = audio.createMediaStreamSource(mediaRecorder.stream);
    const analyser = audio.createAnalyser();
    Object.assign(analyser, { fftSize, maxDecibels, minDecibels, smoothingTimeConstant });
    source.connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    let frame: number;
    function draw() {
      analyser.getByteFrequencyData(bins);
      ctx.clearRect(0, 0, width, pixels);
      ctx.fillStyle = barColor || "#556b7c";
      for (let x = 0; x < width; x += barWidth + gap) {
        const h = Math.max(1, bins[Math.floor(x / width * bins.length)] * pixels / 255);
        ctx.fillRect(x, (pixels - h) / 2, barWidth, h);
      }
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => { cancelAnimationFrame(frame); source.disconnect(); analyser.disconnect(); void audio.close(); };
  }, [mediaRecorder, width, height, barWidth, gap, fftSize, maxDecibels, minDecibels, smoothingTimeConstant, barColor]);
  return <canvas ref={canvas} width={width} height={typeof height === "number" ? height : 100} style={{ height }} aria-hidden="true" />;
}
