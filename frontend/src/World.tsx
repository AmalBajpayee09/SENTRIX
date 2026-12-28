import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const helmet = new RoundedBoxGeometry(1.44, 1.12, 1.1, 4, 0.42),
  visor = new RoundedBoxGeometry(1.29, 0.86, 0.55, 4, 0.27);
function Ball({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c = "#d8e7ff",
  lit = false,
}: any) {
  return (
    <mesh position={p} scale={s}>
      <sphereGeometry args={[1, 16, 10]} />
      {lit ? (
        <meshBasicMaterial color={c} />
      ) : (
        <meshStandardMaterial color={c} metalness={0.28} roughness={0.3} />
      )}
    </mesh>
  );
}
export function Bot({
  flight = false,
  name,
  i,
  active,
  select,
  still,
  mood = "",
  incoming = false,
}: any) {
  const ref = useRef<T.Group>(null!),
    eye = useRef<T.Group>(null!),
    hand = useRef<T.Group>(null!);
  const c =
    (
      {
        Atlas: "#28f6cb",
        Nova: "#4fbcff",
        Sentinel: "#bd8aff",
        Orbit: "#ffc95d",
        Phantom: "#c5ffff",
        Hydra: "#baff54",
        Echo1: "#dfbfff",
        Echo2: "#85eaff",
        Echo3: "#ffe5be",
      } as any
    )[name] || "#ff515d";
  const dark = "#172144";
  const paint =
    (
      {
        Nova: "#2468f9",
        Atlas: "#f97719",
        Sentinel: "#8238e6",
        Orbit: "#eec012",
        Phantom: "#5580a8",
        Hydra: "#099f8e",
        Echo1: "#9966f7",
        Echo2: "#2680ac",
        Echo3: "#d9639a",
      } as any
    )[name] || "#dd2148";
  const mouth = useRef<T.Mesh>(null!),
    leg = useRef<T.Group>(null!),
    left = useRef<T.Group>(null!);
  const worried = mood === "alarm",
    joy = mood === "joy",
    working = mood === "work";
  const arrive = useRef<number>(-1);
  useFrame(({ clock, pointer }) => {
    if (still) return;
    let t = clock.elapsedTime + i * 2;
    if (arrive.current < 0) arrive.current = clock.elapsedTime;
    const age = clock.elapsedTime - arrive.current;
    const bob = joy ? 0.38 * Math.abs(Math.sin(t * 5)) : 0;
    ref.current.position.x = incoming
      ? -6 * Math.pow(Math.max(0, 1 - age / 0.92), 2)
      : 0;
    ref.current.rotation.x = working
      ? 0.21 + 0.13 * Math.sin(7 * t)
      : worried
        ? -0.14
        : 0;
    mouth.current.scale.y =
      active && !worried ? 0.45 + Math.abs(Math.sin(t * 12)) : 1;
    eye.current.position.x = pointer.x * 0.083;
    eye.current.position.y = 0.51 + pointer.y * 0.055;
    leg.current.rotation.x =
      age < 1 ? Math.sin(age * 15) * 0.83 : 0.15 * Math.sin(t * 2);
    left.current.rotation.z = joy
      ? -2.4
      : working
        ? -1.1 - 0.28 * Math.sin(t * 8)
        : -0.24;
    ref.current.position.y =
      bob +
      Math.pow(Math.max(0, 1 - (clock.elapsedTime - arrive.current) / 0.8), 3) *
        4 +
      0.135 * Math.sin(t * 1.7) +
      (active ? 0.16 : 0);
    ref.current.rotation.y =
      pointer.x * 0.2 + (1 - i) * 0.26 + (active ? 0.32 : 0.13) * Math.sin(t);
    ref.current.rotation.z = 0.075 * Math.sin(2 * t);
    eye.current.scale.y = Math.sin(t * 2) > 0.98 ? 0.09 : 1;
    hand.current.rotation.z = joy
      ? 2.4
      : working
        ? 1.25 + 0.46 * Math.sin(t * 8)
        : worried
          ? 0.7
          : active
            ? 1.7 + Math.sin(t * 7) * 0.45
            : 0.22 + 0.12 * Math.sin(t * 2);
  });
  return (
    <group
      position={flight ? [0, 0, 0] : [(i - 1) * 3.55, i === 1 ? 0.3 : 0, 0]}
      scale={i === 1 ? 1.16 : 0.94}
      onClick={() => select(name)}
    >
      <group ref={ref}>
        <mesh geometry={helmet} position={[0, 0.49, 0]}>
          <meshStandardMaterial
            color={paint}
            metalness={0.32}
            roughness={0.23}
          />
        </mesh>
        <mesh geometry={visor} position={[0, 0.49, 0.355]}>
          <meshStandardMaterial
            color="#040d21"
            metalness={0.4}
            roughness={0.22}
          />
        </mesh>
        <group ref={eye} position={[0, 0.51, 0.635]}>
          {[-1, 1].map((x) => (
            <Ball
              key={x}
              p={[x * 0.257, 0, 0]}
              s={[0.078, 0.155, 0.03]}
              c={c}
              lit
            />
          ))}
        </group>
        {(worried || name === "Rogue") &&
          [-1, 1].map((x) => (
            <mesh
              key={x}
              position={[x * 0.26, 0.71, 0.66]}
              rotation={[0, 0, x * (worried ? -0.45 : 0.5)]}
            >
              <boxGeometry args={[0.24, 0.048, 0.018]} />
              <meshBasicMaterial color={c} />
            </mesh>
          ))}
        <mesh
          ref={mouth}
          position={[0, worried ? 0.3 : 0.38, 0.64]}
          rotation={[0, 0, worried ? 0 : Math.PI]}
        >
          <torusGeometry args={[0.084, 0.015, 6, 18, Math.PI]} />
          <meshBasicMaterial color={c} />
        </mesh>
        {[-1, 1].map((x) => (
          <group key={x}>
            <Ball
              p={[x * 0.42, 0.37, 0.6]}
              s={[0.07, 0.028, 0.032]}
              c="#ff98b5"
              lit
            />
            <Ball p={[x * 0.752, 0.49, 0]} s={[0.155, 0.29, 0.3]} c={paint} />
            <Ball
              p={[x * 0.855, 0.49, 0.04]}
              s={[0.067, 0.19, 0.19]}
              c={c}
              lit
            />
            <Ball
              p={[x * 0.235, 0.595, 0.66]}
              s={[0.035, 0.036, 0.013]}
              c="#ffffff"
              lit
            />
            {i === 2 && (
              <mesh
                position={[x * 0.56, -0.43, -0.25]}
                rotation={[0, 0, x * -0.64]}
              >
                <coneGeometry args={[0.23, 1.4, 5]} />
                <meshStandardMaterial color="#cb9bff" />
              </mesh>
            )}
          </group>
        ))}
        {i === 0 && (
          <group position={[0, 0.94, 0.16]}>
            <Ball s={[0.78, 0.245, 0.52]} c={paint} />
            <Ball p={[0, -0.06, 0.24]} s={[0.85, 0.075, 0.57]} c="#ffba43" />
          </group>
        )}
        <mesh position={[0, -0.092, 0]}>
          <cylinderGeometry args={[0.39, 0.48, 0.18, 28]} />
          <meshStandardMaterial color={i === 1 ? "#ff4951" : "#f1eeff"} />
        </mesh>
        {i === 1 && (
          <mesh position={[-0.51, -0.21, -0.28]} rotation={[0, 0, -0.42]}>
            <boxGeometry args={[0.87, 0.19, 0.09]} />
            <meshStandardMaterial color="#ef324f" />
          </mesh>
        )}
        <Ball p={[0, -0.465, 0]} s={[0.48, 0.55, 0.39]} c={paint} />
        <Ball p={[0, -0.405, 0.34]} s={[0.21, 0.21, 0.065]} c={dark} />
        <Ball p={[0, -0.405, 0.4]} s={[0.108, 0.108, 0.035]} c={c} lit />
        {[-1, 1].map((x) => (
          <group key={x}>
            <Ball p={[x * 0.71, 0.49, 0]} s={[0.14, 0.25, 0.24]} c={c} />
            <group
              position={[x * 0.26, -0.72, 0]}
              ref={x === 1 ? leg : undefined}
            >
              <Ball p={[0, -0.27, 0]} s={[0.188, 0.215, 0.25]} c={paint} />
            </group>
            <group
              ref={x === 1 ? hand : left}
              position={[x * 0.51, -0.21, 0]}
              rotation={[0, 0, x * 0.35]}
            >
              <Ball s={[0.15, 0.15, 0.15]} c={dark} />
              <Ball p={[0, -0.28, 0]} s={[0.165, 0.315, 0.19]} />
              <Ball p={[0, -0.53, 0]} s={[0.133, 0.137, 0.15]} c={c} />
            </group>
            {i !== 1 && (
              <Ball
                p={[x * 0.52, 1, 0]}
                s={[0.1, i === 2 ? 0.36 : 0.17, 0.12]}
                c={c}
              />
            )}
          </group>
        ))}
        {i === 1 && (
          <>
            <Ball p={[0, 1.2, 0]} s={[0.025, 0.22, 0.025]} c={dark} />
            <Ball p={[0, 1.4, 0]} s={[0.1, 0.1, 0.1]} c={c} lit />
          </>
        )}
      </group>
      {!flight && (
        <>
          <Ball p={[0, -1.33, 0]} s={[0.54, 0.018, 0.36]} c="#10163e" />
          <group position={[0, -1.72, 0]}>
            <mesh>
              <cylinderGeometry args={[1.09, 0.76, 0.27, 16]} />
              <meshStandardMaterial color={paint} />
            </mesh>
            <Ball p={[0, -0.15, 0]} s={[0.61, 0.13, 0.61]} c={c} lit />
          </group>
          <group position={[0, -1.44, 0]} rotation={[0.24, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[1.28, 1.1, 0.24, 64]} />
              <meshStandardMaterial color="#334585" />
            </mesh>
            {[0.85, 1.21, 1.34].map((r, j) => (
              <mesh
                key={r}
                rotation={[Math.PI / 2, 0, 0]}
                position={[0, 0.13, 0]}
              >
                <torusGeometry args={[r, j === 1 ? 0.028 : 0.009, 6, 64]} />
                <meshBasicMaterial
                  color={c}
                  transparent
                  opacity={active ? 1 : 0.62}
                />
              </mesh>
            ))}
          </group>
        </>
      )}
    </group>
  );
}
function Gate({ still, color, lit }: any) {
  const ring = useRef<T.Group>(null!);
  useFrame(({ clock }) => {
    if (!still)
      ring.current.rotation.z = clock.elapsedTime * (lit ? 0.45 : 0.13);
  });
  return (
    <group ref={ring}>
      {[1.56, 1.68, 1.74].map((r, i) => (
        <mesh key={r}>
          <torusGeometry args={[r, i === 0 ? 0.019 : 0.008, 5, 80]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={lit ? 0.93 : i === 0 ? 0.52 : 0.25}
          />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
          <torusGeometry args={[1.81, 0.035, 4, 16, 0.44]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={lit ? 0.97 : 0.47}
          />
        </mesh>
      ))}
      <Ball p={[0, 1.68, 0]} s={[0.055, 0.055, 0.055]} c="#ffefd4" lit />
    </group>
  );
}
function Sky({ still }: any) {
  const planet = useRef<T.Group>(null!);
  useFrame(({ clock }) => {
    if (!still)
      planet.current.rotation.z =
        0.38 + Math.sin(clock.elapsedTime * 0.45) * 0.12;
  });
  return (
    <group ref={planet} position={[4.1, 3.1, -7]} scale={0.68}>
      <Ball s={[1.3, 1.3, 1.3]} c="#ff9964" />
      {[1.88, 2.1, 2.25].map((r, i) => (
        <mesh key={r} rotation={[1.36, 0, 0]}>
          <torusGeometry args={[r, i === 0 ? 0.105 : 0.025, 8, 64]} />
          <meshBasicMaterial color="#ffe0aa" />
        </mesh>
      ))}
    </group>
  );
}
function Closeup({ name, still, select }: any) {
  const portrait = useRef<T.Group>(null!);
  useFrame(({ pointer, clock }) => {
    if (!still)
      portrait.current.rotation.y =
        pointer.x * 0.42 + Math.sin(clock.elapsedTime) * 0.13;
  });
  const index = name === "Nova" ? 1 : name === "Sentinel" ? 2 : 0;
  return (
    <>
      <hemisphereLight args={["#d7ffff", "#8876ff", 2]} />
      <directionalLight position={[4, 5, 4]} intensity={3.8} />
      <directionalLight position={[-4, 3, -3]} intensity={8} color="#70edff" />
      <group position={[0, 0, -0.9]}>
        <Gate color="#74f6fe" still={still} lit />
      </group>
      <group
        ref={portrait}
        rotation={[0, (index - 1) * 0.22, 0]}
        scale={index === 1 ? 0.87 : 1.1}
      >
        <Bot
          flight
          name={name}
          i={index}
          active
          select={select}
          still={still}
        />
      </group>
    </>
  );
}
export function Portrait({ name, graphic, select }: any) {
  if (graphic === "2D")
    return <div className="faceLarge">{name.slice(0, 2)}</div>;
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 36 }}
      dpr={graphic === "Performance" ? 0.75 : 1}
      gl={{ alpha: true, antialias: true }}
      frameloop={graphic === "Still" ? "demand" : "always"}
    >
      <Closeup name={name} still={graphic === "Still"} select={select} />
    </Canvas>
  );
}
function Dispatch({ a, b, still }: any) {
  const start = useRef(-1);
  const ref = useRef<T.Group>(null!);
  useFrame(({ clock }) => {
    if (start.current < 0) start.current = clock.elapsedTime;
    const f = still
      ? 0.5
      : Math.min(1, (clock.elapsedTime - start.current) * 1.7);
    ref.current.position.set(
      3.55 * (a - 1 + (b - a) * f),
      0.55 + 1.16 * Math.sin(Math.PI * f),
      1.01,
    );
    ref.current.rotation.z = 0.4 - f * 0.8;
  });
  return (
    <group ref={ref}>
      <mesh>
        <boxGeometry args={[0.46, 0.55, 0.05]} />
        <meshBasicMaterial color="#fff7df" />
      </mesh>
      {[0, 0.09, -0.09].map((y) => (
        <mesh key={y} position={[0, y, 0.031]}>
          <boxGeometry args={[0.29, 0.035, 0.01]} />
          <meshBasicMaterial color="#3151b1" />
        </mesh>
      ))}
    </group>
  );
}
function Effect({ name, still, alert, success, worker, search, active }: any) {
  const ref = useRef<T.Group>(null!);
  useFrame(({ clock }) => {
    const t = still ? 1.2 : clock.elapsedTime;
    ref.current.children.forEach((item, i) => {
      const a = t * 1.7 + i * 2.094;
      if (success) {
        item.position.set(
          (i % 2 ? -1 : 1) * (i % 11) * 0.54,
          3 - ((i * 3.74 + t * 1.24) % 5.7),
          1.25,
        );
        item.rotation.set(a, 0, a * 0.66);
      } else if (name === "Hydra") {
        item.position.set(
          -3.55 + Math.cos(a) * 1.35,
          0.7 + Math.sin(a) * 0.97,
          1.1,
        );
        item.rotation.z = a * 0.4;
      } else if (name === "Phantom") {
        item.position.y = Math.sin(t * 4) * 1.35;
      } else if (active === 2) {
        item.position.y = 0.05 + 0.85 * Math.sin(t * 4);
      } else item.rotation.y = Math.sin(t * 1.3) * 0.3;
    });
  });
  const fx = success
    ? "win"
    : name === "Hydra"
      ? "star"
      : name === "Phantom"
        ? "laser"
        : alert
          ? "lock"
          : active === 2
            ? "check"
            : active === 0
              ? "type"
              : search
                ? "map"
                : "";
  return (
    <group ref={ref}>
      {fx === "win" &&
        Array.from({ length: 42 }, (_, i) => (
          <mesh key={i}>
            <boxGeometry args={[0.14, 0.055, 0.015]} />
            <meshBasicMaterial
              color={["#ffc851", "#fff4ad", "#ff6799", "#60ffe0"][i % 4]}
            />
          </mesh>
        ))}
      {fx === "star" &&
        [1, 2, 3].map((j) => (
          <group key={j} scale={alert ? 0.55 : 1}>
            <mesh>
              <octahedronGeometry args={[0.29]} />
              <meshBasicMaterial color={alert ? "#ff5040" : "#ffeb66"} />
            </mesh>
            <mesh rotation={[0, 0, 0.785]}>
              <boxGeometry args={[0.42, 0.42, 0.08]} />
              <meshBasicMaterial color={alert ? "#ff6052" : "#ffcc26"} />
            </mesh>
          </group>
        ))}
      {(fx === "check" || fx === "laser") && (
        <group position={[fx === "check" ? 3.55 : -3.55, 0, 1.03]}>
          <mesh>
            <boxGeometry args={[2.3, 0.048, 0.05]} />
            <meshBasicMaterial color={alert ? "#ff1931" : "#7dfff1"} />
          </mesh>
          <mesh>
            <boxGeometry args={[2.3, 0.36, 0.05]} />
            <meshBasicMaterial color="#80fff9" transparent opacity={0.22} />
          </mesh>
        </group>
      )}
      {fx === "type" && (
        <group position={[-3.55, -0.65, 0.82]} rotation={[0.55, 0, 0]}>
          <mesh>
            <boxGeometry args={[1.53, 0.085, 0.73]} />
            <meshStandardMaterial color="#274580" />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh
              key={i}
              position={[((i % 6) - 2.5) * 0.21, 0.064, i < 6 ? 0.16 : -0.12]}
            >
              <boxGeometry args={[0.17, 0.032, 0.16]} />
              <meshBasicMaterial color={i % 2 ? "#68ffff" : "#fff3b9"} />
            </mesh>
          ))}
        </group>
      )}
      {fx === "map" && (
        <group position={[0, -0.57, 1]}>
          <mesh>
            <icosahedronGeometry args={[0.62, 1]} />
            <meshBasicMaterial wireframe color="#87fff9" />
          </mesh>
          <mesh rotation={[1.2, 0.3, 0]}>
            <torusGeometry args={[0.8, 0.024, 5, 32]} />
            <meshBasicMaterial color="#ffe380" />
          </mesh>
        </group>
      )}
    </group>
  );
}
function Scene({ names, event, select, still, intro, alert, success }: any) {
  const points = useMemo(
    () =>
      new T.BufferAttribute(
        Float32Array.from({ length: 2400 }, () => Math.random() * 32 - 16),
        3,
      ),
    [],
  );
  const group = useRef<T.Group>(null!);
  const a = names.indexOf(event?.actor),
    b = names.indexOf(event?.to);
  useFrame(({ clock, pointer, viewport, camera }, dt) => {
    group.current.scale.setScalar(
      Math.min(viewport.width / 11.65, viewport.height / 5.9),
    );
    if (still) {
      camera.position.set(0, 0, 9);
      group.current.rotation.set(0.08, 0, 0);
    }
    if (!still) {
      group.current.rotation.y = pointer.x * 0.12;
      group.current.rotation.x = pointer.y * 0.05 + 0.08;
    }
    const k = 1 - Math.exp(-Math.min(dt, 0.12) * 3);
    const t = clock.elapsedTime;
    camera.position.x +=
      ((intro
        ? Math.sin(t * 2) * 2
        : still
          ? 0
          : (a >= 0 ? (a - 1) * 0.53 : 0) + pointer.x * 0.24) -
        camera.position.x) *
      k;
    camera.position.z +=
      ((intro
        ? 5.5
        : still
          ? 9
          : alert
            ? 8.35
            : a >= 0
              ? 8.56
              : success
                ? 8.5
                : 9) -
        camera.position.z) *
      k;
    camera.position.y +=
      ((intro ? 1.45 : still ? 0 : 0.25 + Math.sin(t * 0.52) * 0.12) -
        camera.position.y) *
      k;
    camera.lookAt(camera.position.x * 0.56, 0, 0);
  });
  return (
    <>
      <Sky still={still} />
      <hemisphereLight args={["#fff4fa", "#7462e9", 1.95]} />
      <directionalLight
        position={[-4, 6, -3]}
        intensity={5}
        color={alert ? "#ff3322" : "#ffc388"}
      />
      <directionalLight position={[5, 8, 5]} intensity={3.5} />
      <directionalLight color="#787aff" position={[-4, 3, -2]} intensity={6} />
      <points>
        <bufferGeometry>
          <primitive attach="attributes-position" object={points} />
        </bufferGeometry>
        <pointsMaterial size={0.024} color="#b4ceff" />
      </points>
      <group ref={group}>
        {names.map((n: string, i: number) => (
          <group
            key={n}
            position={[(i - 1) * 3.55, 0.12, -0.65]}
            scale={i === 1 ? 1.15 : 0.95}
          >
            <Gate
              color={
                alert && i === 0
                  ? "#ff6258"
                  : success
                    ? "#8bffcd"
                    : ["#ffc78c", "#79eaff", "#dbadff"][i]
              }
              still={still}
              lit={a === i || success}
            />
          </group>
        ))}
        <Effect
          name={names[0]}
          still={still}
          success={success}
          alert={alert}
          active={a}
          search={a === 1}
        />
        {alert && (
          <mesh position={[-3.55, 0, 0]}>
            <sphereGeometry args={[1.55, 16, 12]} />
            <meshBasicMaterial
              wireframe
              color="#ff3656"
              transparent
              opacity={0.33}
            />
          </mesh>
        )}
        {success && (
          <mesh position={[0, 0, -1]}>
            <torusGeometry args={[2, 0.038, 8, 64]} />
            <meshBasicMaterial color="#fff6ad" />
          </mesh>
        )}
        {names.map((n: string, i: number) => (
          <Bot
            key={n + i}
            name={
              n === "Phantom" && !alert && event?.title?.startsWith("Claiming")
                ? "Atlas"
                : n
            }
            i={i}
            active={a === i || success}
            incoming={i === 0 && event?.title?.startsWith("Recovery")}
            mood={
              alert
                ? "alarm"
                : success
                  ? "joy"
                  : a === i && i !== 1
                    ? "work"
                    : ""
            }
            select={() => select(n)}
            still={still}
          />
        ))}
        {a >= 0 && b >= 0 && a !== b && (
          <>
            <mesh position={[(a + b - 2) * 1.775, 0, -1]}>
              <boxGeometry args={[Math.abs(a - b) * 3.55, 0.012, 0.01]} />
              <meshBasicMaterial color="#77eeff" />
            </mesh>
            <Dispatch key={event.id} a={a} b={b} still={still} />
          </>
        )}
      </group>
    </>
  );
}
export default function World(props: any) {
  return (
    <Canvas
      camera={{ position: [0, 0, 9], fov: 37 }}
      dpr={props.fast ? 0.7 : 1}
      gl={{ alpha: true, antialias: !props.fast }}
      frameloop={props.still ? "demand" : "always"}
    >
      <Scene {...props} />
    </Canvas>
  );
}
