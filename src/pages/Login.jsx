import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye } from "../components/Icons.jsx";
import { api } from "../services/api.js";

export default function Login({ onDone }) {
  const nav = useNavigate();

  const [iin, setIin] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const valid = iin.length === 12 && pw.length > 0;

  const submit = async (e) => {
    e.preventDefault();

    if (!valid || loading) return;

    setErr("");
    setLoading(true);

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: {
          iin,
          password: pw
        }
      });

      onDone(data);
      nav("/", { replace: true });

    } catch (error) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <span className="logo-dot" />

      <form className="login-card" onSubmit={submit}>
        <h2>Sign in</h2>

        <div className="field">
          <label>Enter IIN</label>
          <input
            value={iin}
            onChange={(e) =>
              setIin(
                e.target.value.replace(/\D/g, "").slice(0, 12)
              )
            }
            inputMode="numeric"
            autoComplete="username"
          />
        </div>

        <div className="field">
          <label>
            <span>Your password</span>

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
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            type={show ? "text" : "password"}
            autoComplete="current-password"
          />
        </div>

        {err && <div className="error">{err}</div>}

        <button
          className={`btn-pill ${valid ? "active" : ""}`}
          disabled={!valid || loading}
          type="submit"
        >
          {loading ? "Signing in..." : "Log in"}
        </button>

        <a href="#" className="forgot link-u">
          Forget your password
        </a>
      </form>

      <div className="or-line">New to our community</div>

      <Link to="/register" className="btn-outline">
        Create an account
      </Link>
    </div>
  );
}