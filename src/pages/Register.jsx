
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye } from "../components/Icons.jsx";
import { api } from "../services/api.js";

const rules = [
  ["Use 8 or more characters", (v) => v.length >= 8],
  ["One Uppercase character", (v) => /[A-Z]/.test(v)],
  ["One lowercase character", (v) => /[a-z]/.test(v)],
  ["One special character", (v) => /[^A-Za-z0-9]/.test(v)],
  ["One number", (v) => /\d/.test(v)],
];

function Cubes() {
  return (
    <svg viewBox="0 0 370 635" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1b2b" />
          <stop offset=".75" stopColor="#14202f" />
          <stop offset="1" stopColor="#3a2a2a" />
        </linearGradient>

        <linearGradient id="topC" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3548" />
          <stop offset=".8" stopColor="#d9822b" />
          <stop offset="1" stopColor="#f5a742" />
        </linearGradient>

        <linearGradient id="leftC" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#a9582f" />
          <stop offset="1" stopColor="#2c2630" />
        </linearGradient>

        <linearGradient id="rightC" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2d2c3a" />
          <stop offset="1" stopColor="#1b1b26" />
        </linearGradient>

        <linearGradient id="bl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#25364d" />
          <stop offset="1" stopColor="#1a2638" />
        </linearGradient>

        <linearGradient id="or" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6a3a24" />
          <stop offset="1" stopColor="#2a1f26" />
        </linearGradient>

        <radialGradient id="floor" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#6b4030" stopOpacity=".5" />
          <stop offset="1" stopColor="#6b4030" stopOpacity="0" />
        </radialGradient>

        <filter id="blur">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <rect width="370" height="635" fill="url(#bg)" />

      <ellipse
        cx="190"
        cy="540"
        rx="230"
        ry="50"
        fill="url(#floor)"
      />

      <polygon
        points="30,115 85,95 100,150 40,210"
        fill="url(#bl)"
      />

      <polygon
        points="85,95 195,125 180,200 100,150"
        fill="url(#or)"
      />

      <polygon
        points="25,205 100,150 180,200 40,230"
        fill="#1c2a3d"
        opacity=".7"
      />

      <polygon
        points="130,205 245,160 335,222 220,260"
        fill="url(#topC)"
      />

      <polygon
        points="130,205 220,260 215,390 140,340"
        fill="url(#leftC)"
      />

      <polygon
        points="220,260 335,222 330,330 215,390"
        fill="url(#rightC)"
      />

      <ellipse cx="350" cy="225" rx="22" ry="12" fill="#0a0e14" />

      <rect x="328" y="225" width="44" height="60" fill="#0a0e14" />

      <polygon
        points="225,430 310,365 370,400 290,470"
        fill="#26283a"
      />

      <polygon
        points="225,430 290,470 270,550 215,510"
        fill="#1a1c2a"
      />

      <polygon
        points="290,470 370,400 370,520 270,550"
        fill="#202335"
      />

      <ellipse cx="55" cy="430" rx="30" ry="14" fill="#3a2028" />

      <polygon
        points="25,430 85,430 105,500 45,520"
        fill="#2a1a24"
      />

      <ellipse cx="95" cy="505" rx="32" ry="12" fill="#1a1119" />

      <circle cx="300" cy="145" r="23" fill="#f8fa6e" />

      <circle cx="72" cy="343" r="23" fill="#f8fa6e" />
    </svg>
  );
}

export default function Register({ onDone }) {
  const nav = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [iin, setIin] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const emailOk =
    /^[^@\s]+@dormitory\.iitu\.edu\.kz$/i.test(email.trim());

  const iinOk = /^\d{12}$/.test(iin);

  const pwOk =
    rules.every(([, test]) => test(pw)) &&
    new TextEncoder().encode(pw).length <= 72;

  const valid =
    fullName.trim().length > 0 &&
    emailOk &&
    iinOk &&
    pwOk;

  const submit = async (e) => {
    e.preventDefault();

    if (!valid || loading) return;

    setErr("");
    setLoading(true);

    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          iin,
          password: pw,
        },
      });

      onDone(data);

      nav("/", { replace: true });

    } catch (error) {
      setErr(error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reg-page">
      <div className="reg-left">
        <span className="logo-dot" />

        <form className="reg-form" onSubmit={submit}>
          <h1>Welcome to IITU Dormitory</h1>

          <p className="sub">
            Already have an account?{" "}
            <Link to="/login" className="link-u">
              Log in
            </Link>
          </p>

          <div className="field">
            <label htmlFor="register-name">Full Name</label>

            <input
              id="register-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              type="text"
              autoComplete="name"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="register-email">
              Email (use dormitory.iitu.edu.kz)
            </label>

            <input
              id="register-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="register-iin">IIN</label>

            <input
              id="register-iin"
              value={iin}
              onChange={(e) =>
                setIin(
                  e.target.value.replace(/\D/g, "").slice(0, 12)
                )
              }
              inputMode="numeric"
              maxLength={12}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="register-password">
              <span>Password</span>

              <button
                type="button"
                className="hide-btn"
                onClick={() => setShow(!show)}
              >
                <Eye off={!show} />
                {show ? "Hide" : "Show"}
              </button>
            </label>

            <input
              id="register-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="rules">
            {rules.map(([label, test]) => (
              <span
                key={label}
                className={test(pw) ? "ok" : ""}
              >
                {label}
              </span>
            ))}
          </div>

          {new TextEncoder().encode(pw).length > 72 && (
            <div className="error">
              Password must not exceed 72 bytes.
            </div>
          )}

          {err && (
            <div className="error" role="alert">
              {err}
            </div>
          )}

          <p className="terms">
            By creating an account, you agree to the{" "}
            <a href="#" className="link-u">
              Terms of use
            </a>{" "}
            and{" "}
            <a href="#" className="link-u">
              Privacy Policy.
            </a>
          </p>

          <button
            className={`btn-pill ${valid ? "active" : ""}`}
            type="submit"
            disabled={!valid || loading}
          >
            {loading ? "Creating account..." : "Create an account"}
          </button>

          <p className="bottom">
            Already have an account?{" "}
            <Link to="/login" className="link-u">
              Log in
            </Link>
          </p>
        </form>
      </div>

      <div className="reg-right">
        <Cubes />
      </div>
    </div>
  );
}
