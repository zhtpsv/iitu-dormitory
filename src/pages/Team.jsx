import React, {
  useEffect,
  useState
} from "react";

import { Link } from "react-router-dom";

import { api } from "../services/api.js";

const palette = [
  "#2f7d4f",
  "#3b6ea5",
  "#c0577a",
  "#7a6a58",
  "#8a7f9c",
  "#a0643c",
  "#2c5b6e"
];

export default function Team() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");

  const [passwordMember, setPasswordMember] =
    useState(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const loadMembers = async () => {
    try {
      const data = await api("/team");

      setMembers(data);
      setError("");

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const changeStatus = async member => {
    const action = member.isActive
      ? "deactivate"
      : "activate";

    if (!window.confirm(
      `Are you sure you want to ${action} ${member.fullName}?`
    )) {
      return;
    }

    setBusy(member.id);
    setError("");
    setSuccess("");

    try {
      await api(`/team/${member.id}/status`, {
        method: "PATCH",
        body: {
          isActive: !member.isActive
        }
      });

      await loadMembers();

      setSuccess(
        `Member ${member.isActive
          ? "deactivated"
          : "activated"} successfully.`
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setBusy("");
    }
  };

  const resetPassword = async event => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setBusy(passwordMember.id);

    try {
      await api(
        `/team/${passwordMember.id}/password`,
        {
          method: "PATCH",
          body: { password }
        }
      );

      setSuccess("Password updated successfully.");

      setPasswordMember(null);
      setPassword("");
      setConfirmPassword("");

    } catch (err) {
      setError(err.message);

    } finally {
      setBusy("");
    }
  };

  const activeCount = members.filter(
    member => member.isActive
  ).length;

  const filtered = members.filter(member => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      member.fullName,
      member.email,
      member.position,
      member.phone
    ].some(value =>
      String(value || "")
        .toLowerCase()
        .includes(query)
    );

    const matchesFilter =
      filter === "All" ||
      (filter === "Active" && member.isActive) ||
      (filter === "Inactive" && !member.isActive);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="workspace-page">

      <div className="team-head">

        <div>
          <span className="workspace-kicker">
            ADMIN WORKSPACE
          </span>

          <h1>Team Management</h1>

          <p>
            Manage dormitory administrators
            and their access.
          </p>
        </div>

        <Link
          to="/team/new"
          className="btn-blue"
        >
          Add New Member
        </Link>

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

      {success && (
        <p
          role="status"
          style={{
            color: "#267453",
            background: "#edf7f0",
            padding: 14,
            borderRadius: 10
          }}
        >
          {success}
        </p>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(160px, 1fr))",
        gap: 16,
        margin: "20px 0"
      }}>

        {[
          ["Total members", members.length],
          ["Active members", activeCount],
          ["Inactive members", members.length - activeCount]
        ].map(([label, value]) => (
          <div
            className="workspace-card"
            key={label}
          >
            <span>{label}</span>
            <h2 style={{ fontSize: 30 }}>
              {loading ? "—" : value}
            </h2>
          </div>
        ))}

      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 24
      }}>

        <input
          placeholder="Search team members..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            flex: 1,
            minWidth: 180,
            padding: 12,
            border: "1px solid #dce4df",
            borderRadius: 10
          }}
        />

        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          style={{
            padding: 12,
            border: "1px solid #dce4df",
            borderRadius: 10
          }}
        >
          <option>All</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>

        <button
          className="btn-soft"
          onClick={loadMembers}
        >
          Refresh
        </button>

      </div>

      {loading && <p>Loading team members...</p>}

      {!loading && !filtered.length && (
        <div className="workspace-card">
          No team members found.
        </div>
      )}

      <div className="team-grid">

        {filtered.map((member, index) => (
          <div
            className="member"
            key={member.id}
            style={{
              opacity: member.isActive ? 1 : 0.75
            }}
          >

            {member.avatar ? (
              <img
                src={member.avatar}
                alt={member.fullName}
                className="avatar"
                style={{
                  width: 72,
                  height: 72,
                  margin: "0 auto 14px",
                  display: "block",
                  objectFit: "cover",
                  borderRadius: "50%"
                }}
              />
            ) : (
              <div
                className="avatar"
                style={{
                  background:
                    palette[index % palette.length]
                }}
              >
                {member.fullName.charAt(0)}
              </div>
            )}

            <b>{member.fullName}</b>

            <span>{member.position}</span>

            <small>{member.email}</small>

            {member.phone && (
              <small>{member.phone}</small>
            )}

            <div style={{
              display: "flex",
              justifyContent: "center",
              gap: 6,
              flexWrap: "wrap",
              margin: "12px 0"
            }}>

              <span style={{
                padding: "5px 10px",
                borderRadius: 20,
                fontSize: 12,
                background: member.isActive
                  ? "#e4f3e8"
                  : "#f3e5e5",
                color: member.isActive
                  ? "#267453"
                  : "#a13d3d"
              }}>
                {member.isActive
                  ? "Active"
                  : "Inactive"}
              </span>

              {member.isCurrentUser && (
                <span style={{
                  padding: "5px 10px",
                  borderRadius: 20,
                  fontSize: 12,
                  background: "#e8eef8",
                  color: "#365d91"
                }}>
                  You
                </span>
              )}

            </div>

            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginTop: 15
            }}>

              <Link
                className="btn-soft"
                to={`/team/${member.id}/edit`}
              >
                Edit Member
              </Link>

              {!member.isCurrentUser && (
                <>
                  <button
                    className="btn-soft"
                    disabled={!!busy}
                    onClick={() => {
                      setPasswordMember(member);
                      setPassword("");
                      setConfirmPassword("");
                      setError("");
                    }}
                  >
                    Reset Password
                  </button>

                  <button
                    className="btn-soft"
                    disabled={!!busy}
                    style={{
                      color: member.isActive
                        ? "#b91c1c"
                        : "#267453"
                    }}
                    onClick={() =>
                      changeStatus(member)
                    }
                  >
                    {busy === member.id
                      ? "Please wait..."
                      : member.isActive
                        ? "Deactivate"
                        : "Activate"}
                  </button>
                </>
              )}

            </div>

          </div>
        ))}

      </div>

      {passwordMember && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            zIndex: 1000,
            display: "grid",
            placeItems: "center",
            padding: 20
          }}
        >

          <form
            className="form-card"
            onSubmit={resetPassword}
            style={{
              width: "100%",
              maxWidth: 460,
              background: "#fff",
              padding: 28,
              borderRadius: 16
            }}
          >

            <h2>Reset Password</h2>

            <p>{passwordMember.fullName}</p>

            <div className="fg">
              <label>New password</label>

              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={e =>
                  setPassword(e.target.value)
                }
                minLength={8}
                required
              />
            </div>

            <div className="fg">
              <label>Confirm password</label>

              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={e =>
                  setConfirmPassword(e.target.value)
                }
                required
              />
            </div>

            <p style={{
              fontSize: 12,
              color: "#64748b"
            }}>
              Minimum 8 characters, uppercase,
              lowercase, number and special character.
              Existing sessions will be invalidated.
            </p>

            {error && (
              <p role="alert" style={{ color: "#b91c1c" }}>
                {error}
              </p>
            )}

            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 20
            }}>

              <button
                type="button"
                className="btn-soft"
                disabled={!!busy}
                onClick={() => {
                  setPasswordMember(null);
                  setPassword("");
                  setConfirmPassword("");
                  setError("");
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn-blue"
                disabled={!!busy}
              >
                {busy ? "Saving..." : "Save Password"}
              </button>

            </div>

          </form>

        </div>
      )}

    </div>
  );
}