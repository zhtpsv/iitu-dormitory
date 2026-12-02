
import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";

function Block({ position, size, color, roughness = 0.7 }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
      />
    </mesh>
  );
}

function Tree({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.7, 8]} />
        <meshStandardMaterial color="#80654b" />
      </mesh>

      <mesh position={[0, 0.9, 0]}>
        <icosahedronGeometry args={[0.48, 1]} />
        <meshStandardMaterial color="#438b61" />
      </mesh>

      <mesh position={[0.15, 1.15, 0]}>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color="#76b98b" />
      </mesh>
    </group>
  );
}

function Building({ reducedMotion }) {
  const building = useRef();

  useFrame(({ clock }) => {
    if (building.current && !reducedMotion) {
      building.current.rotation.y =
        Math.sin(clock.getElapsedTime() * 0.45) * 0.65;
    }
  });

  const floors = [0.45, 1.25, 2.05, 2.85];
  const frontWindows = [-1.65, -0.55, 0.55, 1.65];
  const sideWindows = [-1.1, 0, 1.1];

  return (
    <group position={[0, -1.4, 0]}>
      <group ref={building}>

        <Block
          position={[0, -0.12, 0]}
          size={[7, 0.24, 6]}
          color="#b8d5bb"
        />

        <Block
          position={[0, 0.08, 2.2]}
          size={[1.4, 0.12, 1.6]}
          color="#e1e7e2"
        />

        <Block
          position={[0, 1.6, 0]}
          size={[4.6, 3.2, 3.4]}
          color="#edf3ee"
        />

        {[0.8, 1.6, 2.4].map(y => (
          <Block
            key={y}
            position={[0, y, 0]}
            size={[4.72, 0.09, 3.52]}
            color="#8bb39a"
          />
        ))}

        <Block
          position={[0, 3.3, 0]}
          size={[4.9, 0.2, 3.7]}
          color="#246f51"
        />

        <Block
          position={[0, 3.48, 0]}
          size={[4.4, 0.16, 3.2]}
          color="#d4e5d8"
        />

        <Block
          position={[-1.2, 3.7, -0.5]}
          size={[0.8, 0.35, 0.7]}
          color="#a5b9ab"
        />

        {floors.map((y, floor) =>
          frontWindows.map((x, index) => {
            if (floor === 0 && Math.abs(x) < 1) {
              return null;
            }

            return (
              <group key={`${floor}-${index}`}>
                <Block
                  position={[x, y, 1.73]}
                  size={[0.73, 0.53, 0.08]}
                  color="#246f51"
                />

                <Block
                  position={[x, y, 1.79]}
                  size={[0.61, 0.41, 0.04]}
                  color={
                    (floor + index) % 3 === 0
                      ? "#f2d9a0"
                      : "#85b8ae"
                  }
                  roughness={0.2}
                />

                <Block
                  position={[x, y, 1.82]}
                  size={[0.035, 0.41, 0.03]}
                  color="#edf3ee"
                />
              </group>
            );
          })
        )}

        {floors.map((y, floor) =>
          sideWindows.map((z, index) =>
            [-1, 1].map(side => (
              <group key={`${floor}-${index}-${side}`}>
                <Block
                  position={[side * 2.33, y, z]}
                  size={[0.08, 0.53, 0.7]}
                  color="#246f51"
                />

                <Block
                  position={[side * 2.39, y, z]}
                  size={[0.04, 0.41, 0.58]}
                  color="#85b8ae"
                  roughness={0.2}
                />
              </group>
            ))
          )
        )}

        <Block
          position={[0, 0.49, 1.77]}
          size={[1.25, 0.98, 0.13]}
          color="#246f51"
        />

        <Block
          position={[0, 0.49, 1.85]}
          size={[1.08, 0.88, 0.06]}
          color="#8abdb5"
          roughness={0.15}
        />

        <Block
          position={[0, 0.49, 1.9]}
          size={[0.045, 0.88, 0.03]}
          color="#edf3ee"
        />

        <Block
          position={[0, 1.1, 1.98]}
          size={[1.7, 0.13, 0.8]}
          color="#246f51"
        />

        <Block
          position={[0, 0.08, 1.95]}
          size={[1.55, 0.16, 0.6]}
          color="#d5ded7"
        />

        <Tree position={[-2.8, 0, 1.8]} />
        <Tree position={[2.8, 0, 1.8]} />
        <Tree position={[-2.8, 0, -1.6]} />
        <Tree position={[2.8, 0, -1.6]} />

      </group>
    </group>
  );
}

export default function DormitoryAnimation() {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  );

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const handleChange = event => {
      setReducedMotion(event.matches);
    };

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);

  return (
    <section
      style={{
        background:
          "radial-gradient(ellipse at center, #ffffff 0%, #e5f2e9 100%)",
        border: "1px solid #dce8e0",
        borderRadius: 20,
        padding: 24,
        marginBottom: 24,
        overflow: "hidden"
      }}
    >
      <h2
        style={{
          color: "#193e2d",
          margin: "8px 0"
        }}
      >
        Student Residence
      </h2>

      <p
        style={{
          color: "#64746b",
          fontSize: 14,
          margin: 0
        }}
      >
        Your home away from home.
      </p>

      <div
        style={{
          height: "clamp(250px, 35vw, 400px)",
          width: "100%"
        }}
        aria-hidden="true"
      >
        <Canvas
          camera={{
            position: [7, 5, 10],
            fov: 38
          }}
          dpr={[1, 1.5]}
          frameloop={reducedMotion ? "demand" : "always"}
          gl={{
            antialias: true,
            alpha: true
          }}
          fallback={
            <div>3D visualization is unavailable.</div>
          }
        >
          <ambientLight intensity={1.5} />

          <directionalLight
            position={[5, 8, 5]}
            intensity={2.5}
          />

          <directionalLight
            position={[-5, 3, -5]}
            intensity={0.8}
          />

          <Building reducedMotion={reducedMotion} />
        </Canvas>
      </div>

      <div
        style={{
          textAlign: "center",
          color: "#246f51",
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 3
        }}
      >
        LIVE · STUDY · CONNECT
      </div>
    </section>
  );
}
