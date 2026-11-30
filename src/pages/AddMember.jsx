import React, {
  useEffect,
  useState
} from "react";

import {
  useNavigate,
  useParams
} from "react-router-dom";

import { Camera } from "../components/Icons.jsx";

import { api } from "../services/api.js";

const emptyForm = {
  first: "",
  last: "",
  email: "",
  phone: "",
  position: "Administrator",
  iin: "",
  password: "",
  confirmPassword: ""
};

export default function AddMember() {
  const nav = useNavigate();

  const { id } = useParams();

  const editing = Boolean(id);

  const [f, setF] = useState(emptyForm);
  const [photo, setPhoto] = useState("");

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [loadFailed, setLoadFailed] = useState(false);

  const set = key => event => {
    setF(previous => ({
      ...previous,
      [key]: event.target.value
    }));
  };

  useEffect(() => {
    if (!editing) {
      setF(emptyForm);
      setPhoto("");
      setLoading(false);
      setLoadFailed(false);
      return;
    }

    let active = true;

    setLoading(true);
    setLoadFailed(false);

    const loadMember = async () => {
      try {
        const member = await api(`/team/${id}`);

        if (!active) return;

        const parts = member.fullName.trim().split(/\s+/);

        setF({
          ...emptyForm,
          first: parts[0] || "",
          last: parts.slice(1).join(" "),
          email: member.email || "",
          phone: member.phone || "",
          position:
            member.position || "Administrator"
        });

        setPhoto(member.avatar || "");

      } catch (err) {
        if (active) {
          setError(err.message);
          setLoadFailed(true);
        }

      } finally {
        if (active) setLoading(false);
      }
    };

    loadMember();

    return () => {
      active = false;
    };

  }, [id, editing]);

  const pick = async event => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    if (![
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.type)) {
      setError("Use a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setPhotoLoading(true);

    const url = URL.createObjectURL(file);

    try {
      const image = new Image();

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = url;
      });

      const canvas = document.createElement("canvas");

      canvas.width = 160;
      canvas.height = 160;

      const ctx = canvas.getContext("2d");

      const size = Math.min(
        image.width,
        image.height
      );

      ctx.drawImage(
        image,
        (image.width - size) / 2,
        (image.height - size) / 2,
        size,
        size,
        0,
        0,
        160,
        160
      );

      const result = canvas.toDataURL(
        "image/jpeg",
        0.75
      );

      if (result.length > 85000) {
        throw new Error("Image is too large");
      }

      setPhoto(result);

    } catch {
      setError("Unable to process profile photo.");

    } finally {
      URL.revokeObjectURL(url);
      setPhotoLoading(false);
    }
  };

  const submit = async event => {
    event.preventDefault();

    if (saving || photoLoading || loadFailed) return;

    setError("");

    if (!f.first.trim() || !f.email.trim()) {
      setError("Enter the member's name and email.");
      return;
    }

    if (!editing) {
      if (!/^\d{12}$/.test(f.iin)) {
        setError("IIN must contain 12 digits.");
        return;
      }

      if (f.password !== f.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (
        f.password.length < 8 ||
        !/[A-Z]/.test(f.password) ||
        !/[a-z]/.test(f.password) ||
        !/\d/.test(f.password) ||
        !/[^A-Za-z0-9]/.test(f.password)
      ) {
        setError("Password does not meet requirements.");
        return;
      }
    }

    const body = {
      fullName: `${f.first.trim()} ${f.last.trim()}`.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      position: f.position.trim(),
      avatar: photo
    };

    if (!editing) {
      body.iin = f.iin;
      body.password = f.password;
    }

    setSaving(true);

    try {
      await api(
        editing ? `/team/${id}` : "/team",
        {
          method: editing ? "PATCH" : "POST",
          body
        }
      );

      nav("/team");

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading team member...</p>;
  }

  return (
    <>

      <h1 className="title">
        {editing
          ? "Edit Team Member"
          : "Add Team Member"}
      </h1>

      <form
        className="form-card"
        onSubmit={submit}
      >

        <div className="upload">

          <label htmlFor="photo">

            <span className="cam">
              {photo ? (
                <img
                  src={photo}
                  alt="Profile preview"
                />
              ) : (
                <Camera />
              )}
            </span>

            {photoLoading
              ? "Processing..."
              : "Upload Photo"}

          </label>

          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={pick}
            disabled={saving || photoLoading}
          />

          {photo && (
            <button
              type="button"
              className="btn-soft"
              disabled={saving || photoLoading}
              onClick={() => setPhoto("")}
            >
              Remove Photo
            </button>
          )}

        </div>

        {error && (
          <p
            role="alert"
            style={{
              color: "#b91c1c",
              background: "#fef2f2",
              padding: 14,
              borderRadius: 10
            }}
          >
            {error}
          </p>
        )}

        <div className="form-grid">

          <div className="fg">
            <label>First Name</label>

            <input
              placeholder="Enter first name"
              value={f.first}
              onChange={set("first")}
              required
            />
          </div>

          <div className="fg">
            <label>Last Name</label>

            <input
              placeholder="Enter last name"
              value={f.last}
              onChange={set("last")}
            />
          </div>

          <div className="fg">
            <label>Email</label>

            <input
              type="email"
              placeholder="Enter email"
              value={f.email}
              onChange={set("email")}
              required
            />
          </div>

          <div className="fg">
            <label>Phone Number</label>

            <input
              type="tel"
              placeholder="+7 (___) ___-__-__"
              value={f.phone}
              onChange={set("phone")}
              maxLength={30}
            />
          </div>

          <div className="fg">
            <label>Position</label>

            <input
              placeholder="Administrator"
              value={f.position}
              onChange={set("position")}
              maxLength={100}
            />
          </div>

          <div className="fg">
            <label>System Role</label>

            <input
              value="Administrator"
              readOnly
            />
          </div>

          {!editing && (
            <>

              <div className="fg">
                <label>IIN</label>

                <input
                  placeholder="Enter 12-digit IIN"
                  inputMode="numeric"
                  maxLength={12}
                  pattern="[0-9]{12}"
                  value={f.iin}
                  onChange={event =>
                    setF(previous => ({
                      ...previous,
                      iin: event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 12)
                    }))
                  }
                  required
                />
              </div>

              <div className="fg">
                <label>Password</label>

                <input
                  type="password"
                  placeholder="Create password"
                  autoComplete="new-password"
                  value={f.password}
                  onChange={set("password")}
                  minLength={8}
                  required
                />
              </div>

              <div className="fg">
                <label>Confirm Password</label>

                <input
                  type="password"
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  value={f.confirmPassword}
                  onChange={set("confirmPassword")}
                  required
                />
              </div>

            </>
          )}

        </div>

        {!editing && (
          <div style={{
            marginTop: 20,
            padding: 16,
            borderRadius: 10,
            background: "#edf7f0",
            color: "#267453",
            fontSize: 13
          }}>

            <strong>Administrator account</strong>

            <p>
              The new team member will be able to
              log in using their IIN and password.
            </p>

            <p>
              Password must contain at least
              8 characters, uppercase and lowercase
              letters, a number and a special character.
            </p>

          </div>
        )}

        <div
          className="form-actions"
          style={{
            display: "flex",
            gap: 12
          }}
        >

          <button
            type="button"
            className="btn-soft"
            disabled={saving}
            onClick={() => nav("/team")}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || photoLoading || loadFailed}
          >
            {saving
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Add Now"}
          </button>

        </div>

      </form>

    </>
  );
}