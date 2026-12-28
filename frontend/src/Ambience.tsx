import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, AudioLines } from "lucide-react";

const key = "sentrix-muted";
export function useAmbience() {
  const [enabled, set] = useState(() => {
    try {
      return localStorage.getItem(key) !== "1";
    } catch {
      return true;
    }
  });
  const [playing, show] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const level = useRef<GainNode | null>(null);
  const tone = useRef<BiquadFilterNode | null>(null);
  const track = useRef<HTMLAudioElement | null>(null);
  const wanted = useRef(enabled);
  const start = () => {
    const a = track.current;
    if (!a || !wanted.current || document.hidden || !a.paused) return;
    if (window.AudioContext && !ctx.current)
      try {
        const c = (ctx.current = new AudioContext());
        const l = (level.current = c.createGain()),
          f = (tone.current = c.createBiquadFilter());
        f.type = "lowpass";
        f.frequency.value = 15000;
        c.createMediaElementSource(a)
          .connect(f)
          .connect(l)
          .connect(c.destination);
      } catch {}
    void ctx.current?.resume();
    void a.play().catch(() => show(false));
  };
  useEffect(() => {
    const a = new Audio("/orbit.mp3");
    track.current = a;
    a.loop = true;
    a.onplaying = () => show(true);
    a.onpause = () => show(false);
    a.onerror = () => show(false);
    function unlock(e: Event) {
      if ((e.target as Element)?.closest?.("[data-audio]")) return;
      start();
    }
    const visible = () => {
      if (document.hidden) a.pause();
      else if (a.currentTime > 0) start();
    };
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      document.removeEventListener("visibilitychange", visible);
      a.pause();
      void ctx.current?.close();
      track.current = null;
    };
  }, []);
  const label = playing
    ? "Mute sound"
    : enabled
      ? "Play sound"
      : "Unmute sound";
  const button = (
    <button
      type="button"
      data-audio=""
      title={label}
      aria-label={label}
      aria-pressed={playing}
      onClick={() => {
        const next = !playing;
        wanted.current = next;
        set(next);
        try {
          localStorage.setItem(key, next ? "0" : "1");
        } catch {}
        if (next) start();
        else track.current?.pause();
      }}
    >
      {playing ? <Volume2 /> : enabled ? <AudioLines /> : <VolumeX />}
    </button>
  );
  function cue(event: string) {
    const c = ctx.current;
    if (!c || !wanted.current || track.current?.paused || document.hidden)
      return;
    const red = event === "alarm" || event === "tense";
    const t = c.currentTime;
    level.current?.gain.setTargetAtTime(
      red ? 0.63 : event === "success" ? 1.08 : 0.93,
      t,
      0.35,
    );
    tone.current?.frequency.setTargetAtTime(red ? 900 : 14500, t, 0.3);
    const fx: Record<string, number[]> = {
      alarm: [185, 114, 0.38],
      rescue: [340, 810, 0.34],
      pick: [490, 640, 0.11],
      paper: [250, 135, 0.08],
      success: [550, 1100, 0.48],
    };
    if (!fx[event]) return;
    const [a, b, d] = fx[event],
      o = c.createOscillator(),
      g = c.createGain();
    o.type = event === "paper" ? "triangle" : "sine";
    o.frequency.setValueAtTime(a, t);
    o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(0.00001, t);
    g.gain.exponentialRampToValueAtTime(0.024, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.00001, t + d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + d);
  }
  return { button, enabled, cue };
}
