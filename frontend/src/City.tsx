import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Bot } from "./World";

import {
  RadioTower,
  Bot as RobotIcon,
  FileCheck,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Rocket,
} from "lucide-react";
const symbols = [
  RadioTower,
  RobotIcon,
  FileCheck,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Rocket,
];
export const ports = [
  "Command tower",
  "Agent HQ",
  "Verification lab",
  "Trust vault",
  "Security arena",
  "Quarantine",
  "Recovery hangar",
];
export const places = [
  [50, 40],
  [18, 21],
  [78, 20],
  [18, 66],
  [78, 65],
  [54, 76],
  [44, 11],
];
const paint = [
  "#208eff",
  "#ff872e",
  "#b96aff",
  "#07c59b",
  "#fb4663",
  "#ff5e31",
  "#ffbc32",
];
function district(i: number) {
  const parts: T.BufferGeometry[] = [];
  const hue = paint[i],
    navy = "#223760",
    ice = "#e6faff",
    gold = "#ffdc77";
  function put(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (g.index) g = g.toNonIndexed();
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const color = new T.Color(c),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < a.length; j += 3) color.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    g.deleteAttribute("uv");
    parts.push(g);
  }
  const drum = (
    x: number,
    y: number,
    z: number,
    r: number,
    r2: number,
    h: number,
    c: string,
    n = 24,
  ) => put(new T.CylinderGeometry(r, r2, h, n), c, x, y, z);
  const ball = (x: number, y: number, z: number, r: number, c: string) =>
    put(new T.SphereGeometry(r, 14, 10), c, x, y, z);
  const ring = (
    x: number,
    y: number,
    z: number,
    r: number,
    c: string,
    a = 1.57,
    w = 0.045,
  ) => put(new T.TorusGeometry(r, w, 6, 36), c, x, y, z, a);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) => put(new T.BoxGeometry(w, h, d), c, x, y, z);
  drum(0, -0.56, 0, 1.92, 0.63, 1.08, "#30386b", 10);
  drum(0, -0.23, 0, 2.05, 1.88, 0.28, navy);
  drum(0, 0.015, 0, 1.98, 2.05, 0.22, ice);
  drum(0, 0.15, 0, 1.84, 1.87, 0.065, "#5285ab");
  ring(0, -0.13, 0, 2.02, hue);
  ring(0, -0.72, 0, 1.18, "#62ffff");
  drum(0, -1.1, 0, 0.63, 0.45, 0.22, "#6fffff");
  for (let k = 0; k < 10; k++) {
    const a = k * 0.628,
      x = Math.cos(a) * 1.57,
      z = Math.sin(a) * 1.57;
    if (z < 0.3) {
      const h = 0.4 + Math.abs(Math.sin(k * 29 + i)) * 0.78;
      box(x, h / 2 + 0.19, z, 0.42, h, 0.48, k % 2 ? ice : hue);
      for (let l = 0.32; l < h + 0.16; l += 0.18)
        box(x, l, z + 0.245, 0.29, 0.076, 0.02, navy);
      box(x, h + 0.19, z, 0.44, 0.08, 0.48, gold);
    } else if (k !== 2) {
      drum(x, 0.38, z, 0.048, 0.07, 0.4, "#344876");
      ball(x, 0.64, z, 0.21, k % 2 ? "#50f3c0" : "#0abda4");
    }
  }
  if (i === 0 || i === 1 || i === 2) {
    const h = [2.15, 1.05, 0.78][i];
    drum(0, h * 0.5 + 0.2, 0, 0.51, 0.92, h, ice);
    for (let j = 0; j < 3; j++)
      drum(
        0,
        0.38 + j * h * 0.25,
        0,
        0.91 - j * 0.095,
        0.92 - j * 0.095,
        0.13,
        hue,
      );
    drum(0, h, 0, 1.05, 0.65, 0.35, hue);
    drum(0, h + 0.26, 0, 0.96, 1, 0.24, navy);
    ring(0, h + 0.23, 0, 1, "#71ffff");
    drum(0, h + 0.44, 0, 1, 1.07, 0.15, ice);
    ball(0, h + 0.44, 0, 0.8, hue);
    ring(0, h + 0.57, 0, 0.8, gold);
    if (i === 2) {
      ring(0.22, h + 1.39, 0, 0.78, ice, 0.4, 0.09);
      ball(0.22, h + 1.39, 0, 0.31, "#4fffff");
    } else {
      drum(0, h + 1.42, 0, 0.03, 0.07, 0.81, ice);
      ball(0, h + 1.91, 0, 0.14, gold);
    }
  } else if (i === 3 || i === 4) {
    box(0, 0.9, 0, 1.95, 1.5, 1.28, hue);
    box(0, 1.65, 0, 2.1, 0.18, 1.4, ice);
    for (const r of [0.78, 0.57, 0.27])
      ring(0, 1, 0.72, r, r > 0.7 ? navy : gold, 0, 0.095);
    ball(0, 1, 0.73, 0.25, ice);
    if (i === 4)
      for (const x of [-0.8, 0.8]) {
        drum(x, 1.8, 0, 0.14, 0.22, 0.68, navy);
        ball(x, 2.22, 0, 0.21, "#ff386a");
      }
  } else if (i === 5) {
    drum(0, 0.3, 0, 1, 1.1, 0.23, navy);
    drum(0, 1.83, 0, 0.92, 1, 0.21, hue);
    for (let j = 0; j < 8; j++)
      drum(
        0.88 * Math.sin(j * 0.785),
        1,
        0.88 * Math.cos(j * 0.785),
        0.045,
        0.045,
        1.55,
        "#ff824f",
      );
    ball(0, 1, 0, 0.51, "#d33157");
    ring(0, 1, 0, 0.65, gold, 0.75);
  } else {
    drum(0, 0.58, 0, 0.42, 0.58, 0.74, hue);
    drum(0, 1.37, 0, 0.46, 0.46, 1.14, ice);
    drum(0, 2.35, 0, 0, 0.48, 0.9, hue);
    ball(0, 1.5, 0.35, 0.24, navy);
    for (const x of [-0.55, 0.55]) drum(x, 0.78, 0, 0.04, 0.35, 1.1, "#ff502d");
  }
  return mergeGeometries(parts)!;
}
const islands = ports.map((_, i) => district(i));
function Station({ id, select, still, focus }: any) {
  const ref = useRef<T.Group>(null!);
  useFrame(({ size, clock }, dt) => {
    const z = Math.min(size.width / 20, size.height / 11),
      viewport = { width: size.width / z, height: size.height / z };
    const t = still ? 0 : clock.elapsedTime;
    const [u, v] = places[id],
      p = ref.current;
    p.position.set(
      ((u - 50) * viewport.width) / 100,
      ((50 - v) * viewport.height) / 100,
      0,
    );
    const r =
      Math.min(viewport.width / 20, viewport.height / 11) *
      (id === 0 ? 1.02 : id === 6 ? 0.55 : 0.79);
    p.scale.setScalar(
      still
        ? r
        : T.MathUtils.lerp(
            p.scale.x,
            r * (focus === id ? 1.19 : 1),
            1 - Math.exp(-dt * 9),
          ),
    );
    p.rotation.y = Math.sin(t * 0.6 + id) * 0.16 + 0.2;
    p.position.y += Math.sin(t * 1.1 + id * 2) * r * 0.1;
  });
  return (
    <group
      ref={ref}
      scale={0.001}
      rotation={[0.29, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        select(id);
      }}
    >
      <mesh geometry={islands[id]} dispose={null}>
        <meshStandardMaterial vertexColors roughness={0.57} />
      </mesh>
    </group>
  );
}
function Routes({ still }: any) {
  const ref = useRef<T.Group>(null!);
  useFrame(({ size, clock }) => {
    const z = Math.min(size.width / 20, size.height / 11),
      viewport = { width: size.width / z, height: size.height / z };
    const t = still ? 1 : clock.elapsedTime;
    ref.current.children.forEach((p, i) => {
      const [u, v] = places[i + 1],
        dx = ((u - 50) * viewport.width) / 100,
        dy = ((40 - v) * viewport.height) / 100;
      p.position.set(dx / 2, viewport.height * 0.1 + dy / 2, -1);
      p.rotation.z = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy);
      p.children[0].scale.x = d;
      p.children[1].position.x = d * (((t * 0.23 + i * 0.21) % 1) - 0.5);
    });
  });
  return (
    <group ref={ref}>
      {ports.slice(1).map((n) => (
        <group key={n}>
          <mesh>
            <boxGeometry args={[1, 0.035, 0.01]} />
            <meshBasicMaterial color="#b6f8ff" transparent opacity={0.43} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.084, 9, 6]} />
            <meshBasicMaterial color="#fffebd" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
function Flight({ focus, still, opening }: any) {
  const ship = useRef<T.Group>(null!),
    crew = useRef<T.Group>(null!);
  useFrame(({ clock, camera, size, pointer }, dt) => {
    const t = still ? 7 : clock.elapsedTime;
    const zoom = Math.min(size.width / 20, size.height / 11),
      goal = focus >= 0 ? places[focus] : [50, 50];
    const dest =
      focus >= 0 ? 1.85 : opening ? 1 - 0.62 * Math.exp(-t * 1.2) : 1;
    camera.zoom =
      still || opening
        ? zoom * dest
        : T.MathUtils.lerp(camera.zoom, zoom * dest, 1 - Math.exp(-dt * 6));
    camera.position.x = T.MathUtils.lerp(
      camera.position.x,
      ((goal[0] - 50) * size.width) / zoom / 100,
      1 - Math.exp(-dt * 5),
    );
    camera.position.y = T.MathUtils.lerp(
      camera.position.y,
      ((50 - goal[1]) * size.height) / zoom / 100,
      1 - Math.exp(-dt * 5),
    );
    camera.updateProjectionMatrix();
    ship.current.position.set(
      ((t * 2.65) % 27) - 13,
      Math.sin(t) * 1.35 + 1.65,
      3,
    );
    ship.current.rotation.z = 0.25 * Math.cos(t);
    crew.current.visible = opening;
    if (opening) {
      crew.current.position.set(
        1 + Math.exp(-t * 2) * 9 + pointer.x * 0.2,
        0.2 + Math.cos(t * 1.1) * 0.26,
        5,
      );
      crew.current.scale.setScalar(
        Math.max(0.001, Math.min(1.65, (t - 0.3) * 1.65)),
      );
    }
  });
  return (
    <>
      <group ref={ship}>
        {[0, 0.38, 0.65].map((r, i) => (
          <mesh
            key={i}
            position={[-r, 0, 0]}
            scale={[0.42 - i * 0.06, 0.17 - i * 0.055, 0.18]}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial
              color={i === 0 ? "#ff974b" : "#caffff"}
              emissive={i === 0 ? "#7d3211" : "#72ffff"}
            />
          </mesh>
        ))}
      </group>
      <group ref={crew}>
        {opening && (
          <Bot
            flight
            name="Nova"
            i={1}
            still={still}
            active
            select={() => {}}
          />
        )}
      </group>
    </>
  );
}
export default function City({ select, graphic, focus, opening }: any) {
  const still = graphic === "Still";
  return (
    <div className="atlasMap">
      {graphic === "2D" && (
        <svg
          className="routes2"
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {places.slice(1).map(([x, y], i) => (
            <line key={i} x1="50" y1="44" x2={x} y2={y} />
          ))}
        </svg>
      )}
      {graphic !== "2D" && (
        <Canvas
          orthographic
          camera={{ position: [0, 0, 20], zoom: 20 }}
          dpr={graphic === "Performance" ? 0.74 : 1}
          gl={{ alpha: true, antialias: graphic !== "Performance" }}
          frameloop={still ? "demand" : "always"}
        >
          <hemisphereLight intensity={2.15} args={["#fff7e0", "#9992fb"]} />
          <directionalLight
            position={[4, 8, 6]}
            intensity={2.65}
            color="#fff2e0"
          />
          <directionalLight
            position={[-4, 1, -4]}
            intensity={4}
            color="#61e5ff"
          />
          <Flight {...{ focus, still, opening }} />
          <Routes still={still} />
          {ports.map((n, id) => (
            <Station key={n} {...{ id, select, still, focus }} />
          ))}
        </Canvas>
      )}
      {!opening &&
        focus < 0 &&
        ports.map((n, i) => (
          <button
            className="dock"
            key={n}
            style={{
              left: places[i][0] + "%",
              top: places[i][1] + (i === 0 ? 12 : i === 6 ? 6 : 8) + "%",
            }}
            onClick={() => select(i)}
          >
            {graphic === "2D" && (
              <span
                aria-hidden="true"
                className="mapGlyph"
                style={{ color: paint[i] }}
              >
                {React.createElement(symbols[i])}
              </span>
            )}
            <i style={{ background: paint[i] }} />
            {n}
          </button>
        ))}
    </div>
  );
}
