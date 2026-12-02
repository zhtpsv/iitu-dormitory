import React, {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import "./RoommateAnimation.css";

class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? this.props.fallback
      : this.props.children;
  }
}

function ParticleSphere({ color, direction, active, score }) {
  const group = useRef();
  const particles = useRef();
  const ring = useRef();

  const positions = useMemo(() => {
    const count = 650;
    const values = new Float32Array(count * 3);
    const angle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = angle * i;

      values[i * 3] = Math.cos(theta) * radius * 0.85;
      values[i * 3 + 1] = y * 0.85;
      values[i * 3 + 2] = Math.sin(theta) * radius * 0.85;
    }

    return values;
  }, []);

  useFrame(({ clock }, delta) => {
    const time = clock.getElapsedTime();
    const speed = active ? 1.5 : 0.25;

    const distance = active
      ? 1.12 + Math.sin(time * 2) * 0.12
      : score !== null
        ? 1.65 - (score / 100) * 0.65
        : 1.65;

    if (group.current) {
      group.current.position.x = THREE.MathUtils.lerp(
        group.current.position.x,
        direction * distance,
        1 - Math.exp(-4 * delta)
      );

      group.current.position.y =
        Math.sin(time * 1.5 + direction) * 0.08;
    }

    if (particles.current) {
      particles.current.rotation.y += delta * speed * direction;
      particles.current.rotation.x += delta * speed * 0.3;
    }

    if (ring.current) {
      ring.current.rotation.z += delta * speed * 0.5;
      ring.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <group ref={group} position={[direction * 1.65, 0, 0]}>
      <mesh>
        <sphereGeometry args={[0.78, 32, 32]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.1}
          roughness={0.3}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[0.58, 24, 24]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={0.09}
        />
      </mesh>

      <points ref={particles}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>

        <pointsMaterial
          color={color}
          size={0.045}
          transparent
          opacity={0.95}
          sizeAttenuation
        />
      </points>

      <group ref={ring} rotation={[0.8, 0.4, 0.2]}>
        <mesh>
          <torusGeometry args={[1.02, 0.012, 8, 96]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.55}
          />
        </mesh>

        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.08, 0.009, 8, 96]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.25}
          />
        </mesh>
      </group>
    </group>
  );
}

function Connection({ active, score, color }) {
  const points = useRef();
  const count = 90;

  const positions = useMemo(
    () => new Float32Array(count * 3),
    []
  );

  useFrame(({ clock }) => {
    if (!points.current) return;

    const time = clock.getElapsedTime();
    const speed = active ? 1.2 : 0.25;

    const distance = active
      ? 1.12 + Math.sin(time * 2) * 0.12
      : score !== null
        ? 1.65 - (score / 100) * 0.65
        : 1.65;

    const attribute =
      points.current.geometry.attributes.position;

    for (let i = 0; i < count; i++) {
      const progress = (i / count + time * speed) % 1;
      const x = (progress * 2 - 1) * distance;
      const wave = Math.sin(progress * Math.PI);
      const angle = progress * Math.PI * 8 + time * 2;

      attribute.array[i * 3] = x;
      attribute.array[i * 3 + 1] =
        Math.sin(angle) * 0.22 * wave;
      attribute.array[i * 3 + 2] =
        Math.cos(angle) * 0.22 * wave;
    }

    attribute.needsUpdate = true;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>

      <pointsMaterial
        color={color}
        size={active ? 0.055 : 0.035}
        transparent
        opacity={active ? 0.9 : 0.5}
      />
    </points>
  );
}

function Scene({ active, score, color }) {
  return (
    <>
      <ambientLight intensity={1.5} />

      <directionalLight
        position={[4, 5, 5]}
        intensity={2}
      />

      <ParticleSphere
        color="#246f51"
        direction={-1}
        active={active}
        score={score}
      />

      <ParticleSphere
        color={color}
        direction={1}
        active={active}
        score={score}
      />

      <Connection
        active={active}
        score={score}
        color={color}
      />
    </>
  );
}

function StaticScene() {
  return (
    <div className="rm-static-scene" aria-hidden="true">
      <div className="rm-static-sphere" />
      <div className="rm-static-connection" />
      <div className="rm-static-sphere" />
    </div>
  );
}

export default function RoommateAnimation({
  active = false,
  score = null,
  name = "",
  level = "",
  searched = false,
  error = false
}) {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  );

  const [displayScore, setDisplayScore] = useState(null);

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

  useEffect(() => {
    if (active || score === null) {
      setDisplayScore(null);
      return;
    }

    if (reducedMotion) {
      setDisplayScore(score);
      return;
    }

    let frame;
    const start = performance.now();

    function animate(now) {
      const progress = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setDisplayScore(
        Math.round(score * eased * 100) / 100
      );

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    }

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [score, active, reducedMotion]);

  const color =
    error ? "#b33a3a" :
    active ? "#35b879" :
    score === null ? "#399b70" :
    score >= 90 ? "#16834e" :
    score >= 80 ? "#399b70" :
    score >= 50 ? "#b68a28" :
    "#b33a3a";

  const status =
    error ? "Matching unavailable" :
    active ? "Analyzing preferences..." :
    score !== null ? `${level} compatibility` :
    searched ? "No matches found" :
    "Ready to find your match";

  return (
    <section
      className={`rm-animation ${active ? "rm-active" : ""}`}
      style={{ "--rm-color": color }}
      aria-label="Roommate compatibility visualization"
    >
      <div className="rm-animation-header">
        <div className="rm-animation-tag">
          <span className="rm-status-dot" />
          MACHINE LEARNING
        </div>

        <span className="rm-feature-count">
          7 parameters
        </span>
      </div>

      <div className="rm-animation-canvas" aria-hidden="true">
        {reducedMotion ? (
          <StaticScene />
        ) : (
          <SceneBoundary fallback={<StaticScene />}>
            <Canvas
              camera={{
                position: [0, 0, 8.5],
                fov: 45
              }}
              dpr={[1, 1.5]}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "low-power"
              }}
              fallback={<StaticScene />}
            >
              <Scene
                active={active}
                score={score}
                color={color}
              />
            </Canvas>
          </SceneBoundary>
        )}
      </div>

      <div className="rm-animation-labels">
        <span>You</span>
        <span>{name || "Potential roommate"}</span>
      </div>

      <div className="rm-animation-result">
        <div className="rm-animation-score" aria-hidden="true">
          {active
            ? "..."
            : displayScore !== null
              ? `${displayScore}%`
              : "—"}
        </div>

        <div
          className="rm-animation-status"
          role="status"
          aria-live="polite"
        >
          {score !== null && !active && !error
            ? `${score}% · ${status}`
            : status}
        </div>

        <p>
          {active
            ? "Comparing lifestyle and personal preferences"
            : score !== null
              ? "Best predicted roommate match"
              : "Discover compatible students using ML"}
        </p>
      </div>

      <div className="rm-animation-footer">
        {[
          "Sleep",
          "Cleanliness",
          "Noise",
          "Guests",
          "Smoking",
          "Study",
          "Personal space"
        ].map(item => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </section>
  );
}