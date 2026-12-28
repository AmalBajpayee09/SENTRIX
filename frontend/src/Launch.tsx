import React, { useState, useEffect, useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as T from "three";
import { Bot } from "./World";
import {
  ArrowUpRight,
  ChevronRight,
  Play,
  ShieldAlert,
  Volume2,
  VolumeX,
  ArrowRight,
} from "lucide-react";

const cast = ["Atlas", "Nova", "Sentinel"];
const captions = [
  "I match every invoice with its original order.",
  "I find the crew and coordinate the audit.",
  "I check the work before anyone earns trust.",
];
function Flight({ pick, focus, still, threat }: any) {
  const squad = useRef<T.Group>(null!),
    gate = useRef<T.Group>(null!),
    comet = useRef<T.Group>(null!);
  const stars = useMemo(
    () =>
      new T.BufferAttribute(
        Float32Array.from({ length: 3600 }, () => Math.random() * 32 - 16),
        3,
      ),
    [],
  );
  useFrame(({ clock, pointer, viewport, camera }, delta) => {
    const t = still ? 3 : clock.elapsedTime,
      k = 1 - Math.exp(-Math.min(0.09, delta) * 4);
    const z = still ? 8 : 8 - 1.35 * Math.exp(-2 * t);
    camera.position.z = z;
    camera.position.x = still
      ? 0
      : 0.38 * pointer.x + 0.58 * Math.exp(-t * 1.8);
    camera.position.y = still ? 0 : 0.25 * pointer.y + 0.09 * Math.sin(t * 0.7);
    camera.lookAt(0, 0, 0);
    const scale = Math.min(
      0.87,
      (viewport.width * 8) / viewport.distance / 7.25,
    );
    squad.current.scale.setScalar(scale);
    gate.current.rotation.z = t * 0.14;
    comet.current.position.set(
      Math.sin(t * 0.92) * 2.96,
      0.45 + Math.cos(t * 0.92) * 1.95,
      Math.cos(t * 0.92) * 1.1,
    );
    squad.current.rotation.y = still ? 0 : pointer.x * 0.13;
    squad.current.children.forEach((obj, i) => {
      const depth = focus === i ? 0.67 : i === 1 ? 0.34 : -0.82;
      obj.position.z += (depth - obj.position.z) * (still ? 1 : k);
    });
  });
  return (
    <>
      <hemisphereLight args={["#dcfaff", "#7e5dff", 1.5]} />
      <directionalLight position={[3, 6, 4]} intensity={3.4} color="#ffe0bb" />
      <directionalLight position={[-3, 3, -4]} intensity={9} color="#68faff" />
      <pointLight position={[3, 0, 1]} intensity={9} color="#ff95bb" />
      <points>
        <bufferGeometry>
          <primitive attach="attributes-position" object={stars} />
        </bufferGeometry>
        <pointsMaterial size={0.019} color="#ecffff" />
      </points>
      <group ref={squad}>
        {cast.map((n, i) => (
          <group
            key={i}
            position={[
              (i - 1) * 1.97,
              i === 1 ? 0.05 : i === 0 ? -0.52 : 0.45,
              i === 1 ? 0.3 : -0.8,
            ]}
            rotation={[0, 0, [0.24, -0.1, -0.29][i]]}
            scale={i === 1 ? 1.23 : 0.87}
          >
            <Bot
              flight
              name={threat && i === 0 ? "Rogue" : n}
              i={i}
              active={focus === i}
              select={() => pick(i)}
              still={still}
            />
          </group>
        ))}
        <group position={[0, 0, -2.4]} rotation={[0.1, 0.13, 0.3]}>
          <group ref={gate}>
            {[3.16, 3.33, 3.45, 3.92].map((r, i) => (
              <mesh key={r}>
                <torusGeometry args={[r, i === 1 ? 0.043 : 0.009, 6, 128]} />
                <meshBasicMaterial
                  color={threat ? "#ff5769" : "#67fcff"}
                  transparent
                  opacity={i === 1 ? 0.95 : 0.35}
                />
              </mesh>
            ))}
            {Array.from({ length: 36 }, (_, i) => (
              <group key={i} rotation={[0, 0, (i * Math.PI) / 18]}>
                <mesh position={[3.59, 0, 0]}>
                  <boxGeometry args={[i % 3 ? 0.068 : 0.24, 0.027, 0.08]} />
                  <meshBasicMaterial color={i % 3 ? "#4fc8ef" : "#fffbc8"} />
                </mesh>
              </group>
            ))}
            {Array.from({ length: 8 }, (_, i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
                <torusGeometry args={[3.78, 0.094, 6, 32, 0.55]} />
                <meshStandardMaterial metalness={0.55} color="#3679b5" />
              </mesh>
            ))}
          </group>
        </group>
        <group ref={comet}>
          <mesh rotation={[0.2, 0.3, 0.5]}>
            <octahedronGeometry args={[0.14]} />
            <meshBasicMaterial color={threat ? "#ff4b61" : "#fff5af"} />
          </mesh>
          <pointLight intensity={1.6} color="#ffda9a" />
        </group>
      </group>
    </>
  );
}
export default function Launch({
  exit,
  begin,
  graphic,
  blocked,
  online,
  sound,
  audioButton,
}: any) {
  const [who, change] = useState(1),
    [lab, select] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  function chirp(on = sound) {
    if (!on || !window.AudioContext) return;
    const ctx = audio.current ?? (audio.current = new AudioContext());
    const oscillator = ctx.createOscillator(),
      g = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(420, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      980,
      ctx.currentTime + 0.13,
    );
    g.gain.setValueAtTime(0.012, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.21);
    oscillator.connect(g).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.22);
  }
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  const pick = (i: number) => {
    chirp();
    change(i);
  };
  return (
    <div className={"opening " + (lab ? "breach" : "")}>
      <div className="horizon" />
      <div className="dust" />
      <div className="mast">
        <div className="word">
          <i /> SENTRIX
        </div>
        <div>
          {audioButton}{" "}
          <button onClick={exit}>
            Skip to console <ArrowUpRight />
          </button>
        </div>
      </div>
      <section className="launchGrid">
        <div className="movie">
          {graphic === "2D" ? (
            <div className="fallbackRobot">
              <i />
              <i />
            </div>
          ) : (
            <Canvas
              gl={{ alpha: true, antialias: false }}
              camera={{ position: [0, 0, 8], fov: 38 }}
              dpr={graphic === "Performance" ? 0.75 : 1}
              frameloop={graphic === "Still" ? "demand" : "always"}
            >
              <Flight
                pick={pick}
                still={graphic === "Still"}
                focus={who}
                threat={lab}
              />
            </Canvas>
          )}
          <button className="radio" onClick={() => pick((who + 1) % 3)}>
            <strong>{lab && who === 0 ? "Rogue" : cast[who]}</strong>
            <span>
              {lab && who === 0
                ? "I changed one amount. Can they catch it?"
                : captions[who]}
            </span>
            <ChevronRight />
          </button>
        </div>
        <div className="story">
          <div className="eyeline">
            <i />
            {lab ? "Security simulation" : "Autonomous agent network"}
          </div>
          <h1 key={String(lab)}>
            {lab ? (
              <>
                One agent
                <br />
                went <em>rogue.</em>
              </>
            ) : (
              <>
                Who can
                <br />
                you <em>trust?</em>
              </>
            )}
          </h1>
          <p>
            {lab
              ? "Rogue will alter an invoice. Watch Sentinel catch the error and Nova find a replacement."
              : "Three AI agents. One ledger. Watch the crew check 100 fictional invoices and earn trust for verified work."}
          </p>
          <div className="paths">
            <button
              className="go"
              disabled={!online || blocked}
              onClick={() => {
                chirp();
                begin(lab);
              }}
            >
              <Play fill="currentColor" />
              {lab ? "Run the challenge" : "Start mission"}
              <ArrowRight />
            </button>
            <button
              className="alt"
              disabled={blocked}
              onClick={() => {
                select(!lab);
                pick(lab ? 1 : 0);
              }}
            >
              <ShieldAlert />
              {lab ? "Normal mission" : "Test a rogue agent"}
            </button>
          </div>
          {blocked && (
            <p>Open the console to clear the stop or reset the lab.</p>
          )}
        </div>
      </section>
    </div>
  );
}
