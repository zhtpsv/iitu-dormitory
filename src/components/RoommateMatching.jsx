import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

const defaultPreferences = {
  sleep: "Flexible",
  clean: 3,
  noise: 3,
  guests: 3,
  smoking: "No",
  active: false
};

export default function RoommateMatching() {
  const [preferences, setPreferences] =
    useState(defaultPreferences);

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  async function loadPreferences() {
    try {
      setLoading(true);
      setError("");

      const data = await api("/roommates/me");

      if (data) {
        setPreferences({
          sleep: data.sleep,
          clean: data.clean,
          noise: data.noise,
          guests: data.guests,
          smoking: data.smoking,
          active: data.active
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function update(key, value) {
    setPreferences(previous => ({
      ...previous,
      [key]: value
    }));

    setMatches([]);
    setSearched(false);
    setSuccess("");
    setError("");
  }

  async function savePreferences(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setSuccess("");
    setMatches([]);
    setSearched(false);

    try {
      await api("/roommates/me", {
        method: "PUT",
        body: preferences
      });

      setSuccess("Preferences saved successfully");

      if (preferences.active) {
        const data = await api("/roommates/matches");

        setMatches(data);
        setSearched(true);
      } else {
        setSuccess("Roommate matching is disabled");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function getScoreColor(score) {
    if (score >= 80) return "#246f51";
    if (score >= 50) return "#a97816";
    return "#b33a3a";
  }

  const sliders = [
    {
      key: "clean",
      title: "Cleanliness",
      minLabel: "Relaxed",
      maxLabel: "Very tidy"
    },
    {
      key: "noise",
      title: "Noise tolerance",
      minLabel: "Quiet",
      maxLabel: "High tolerance"
    },
    {
      key: "guests",
      title: "Frequency of guests",
      minLabel: "Rarely",
      maxLabel: "Frequently"
    }
  ];

  if (loading) {
    return (
      <div className="workspace-card workspace-wide">
        <h2>Roommate Matching</h2>
        <p>Loading preferences...</p>
      </div>
    );
  }

  return (
    <div className="workspace-card workspace-wide">
      <h2>Roommate Matching</h2>

      <p style={{ color: "#64746b", lineHeight: 1.6 }}>
        Find compatible roommates based on your lifestyle
        and personal preferences.
      </p>

      <div
        style={{
          display: "inline-block",
          background: "#e2f4e8",
          color: "#246f51",
          padding: "7px 12px",
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 20
        }}
      >
        ML-powered recommendations
      </div>

      <form onSubmit={savePreferences}>
        <fieldset
          disabled={busy}
          style={{ border: 0, padding: 0, margin: 0 }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 20
            }}
          >
            <div className="field">
              <label htmlFor="rm-sleep">
                Sleep schedule
              </label>

              <select
                id="rm-sleep"
                value={preferences.sleep}
                onChange={e =>
                  update("sleep", e.target.value)
                }
              >
                <option value="Early bird">
                  Early bird
                </option>

                <option value="Night owl">
                  Night owl
                </option>

                <option value="Flexible">
                  Flexible
                </option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="rm-smoking">
                Smoking
              </label>

              <select
                id="rm-smoking"
                value={preferences.smoking}
                onChange={e =>
                  update("smoking", e.target.value)
                }
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
          </div>

          {sliders.map(item => (
            <div
              className="field"
              key={item.key}
              style={{ marginTop: 20 }}
            >
              <label
                htmlFor={`rm-${item.key}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between"
                }}
              >
                <span>{item.title}</span>

                <strong style={{ color: "#246f51" }}>
                  {preferences[item.key]}/5
                </strong>
              </label>

              <input
                id={`rm-${item.key}`}
                type="range"
                min="1"
                max="5"
                step="1"
                value={preferences[item.key]}
                onChange={e =>
                  update(
                    item.key,
                    Number(e.target.value)
                  )
                }
                style={{
                  width: "100%",
                  accentColor: "#246f51",
                  cursor: "pointer"
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "#64746b",
                  fontSize: 12
                }}
              >
                <span>{item.minLabel}</span>
                <span>{item.maxLabel}</span>
              </div>
            </div>
          ))}

          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              padding: 16,
              background: "#f3f7f5",
              borderRadius: 12,
              margin: "24px 0",
              cursor: "pointer"
            }}
          >
            <input
              type="checkbox"
              checked={preferences.active}
              onChange={e =>
                update("active", e.target.checked)
              }
              style={{ accentColor: "#246f51" }}
            />

            <span>
              Participate in roommate matching and allow
              other participating students to see my name
              and lifestyle preferences.
            </span>
          </label>

          <button
            className="workspace-primary"
            type="submit"
            disabled={busy}
            style={{
              padding: "12px 24px",
              cursor: busy ? "wait" : "pointer"
            }}
          >
            {busy
              ? "Processing..."
              : preferences.active
                ? "Save and find roommates"
                : "Save preferences"}
          </button>
        </fieldset>
      </form>

      {error && (
        <div
          className="error"
          role="alert"
          style={{ marginTop: 16 }}
        >
          {error}
        </div>
      )}

      {success && (
        <p
          role="status"
          style={{
            color: "#246f51",
            marginTop: 16
          }}
        >
          {success}
        </p>
      )}

      {searched && preferences.active && (
        <div
          style={{
            borderTop: "1px solid #dce8e0",
            marginTop: 30,
            paddingTop: 24
          }}
        >
          <h2>Recommended roommates</h2>

          <p style={{ color: "#64746b" }}>
            {matches.length} potential roommates found
          </p>

          {matches.length === 0 && (
            <p>
              No participating students found yet.
              Please check again later.
            </p>
          )}

          {matches.map(match => (
            <div
              key={match.id}
              style={{
                border: "1px solid #dce8e0",
                borderRadius: 14,
                padding: 20,
                marginTop: 16
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap"
                }}
              >
                <div>
                  <h3>{match.name}</h3>

                  <p
                    style={{
                      color: getScoreColor(
                        match.matchScore
                      )
                    }}
                  >
                    {match.compatibilityLevel}
                    {" compatibility"}
                  </p>
                </div>

                <strong
                  style={{
                    fontSize: 26,
                    color: getScoreColor(
                      match.matchScore
                    )
                  }}
                >
                  {match.matchScore}/100
                </strong>
              </div>

              <div
                role="progressbar"
                aria-label="Compatibility score"
                aria-valuenow={match.matchScore}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{
                  background: "#e8eeea",
                  height: 9,
                  borderRadius: 10,
                  overflow: "hidden",
                  margin: "14px 0"
                }}
              >
                <div
                  style={{
                    width: `${match.matchScore}%`,
                    height: "100%",
                    background: getScoreColor(
                      match.matchScore
                    ),
                    borderRadius: 10
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(130px, 1fr))",
                  gap: 12,
                  fontSize: 14
                }}
              >
                <div>
                  <small>Sleep schedule</small>
                  <p>{match.sleep}</p>
                </div>

                <div>
                  <small>Cleanliness</small>
                  <p>{match.clean}/5</p>
                </div>

                <div>
                  <small>Noise tolerance</small>
                  <p>{match.noise}/5</p>
                </div>

                <div>
                  <small>Guests</small>
                  <p>{match.guests}/5</p>
                </div>

                <div>
                  <small>Smoking</small>
                  <p>{match.smoking}</p>
                </div>
              </div>

              <small style={{ color: "#64746b" }}>
                ML model: {match.model}
              </small>
            </div>
          ))}
        </div>
      )}

      <p
        style={{
          fontSize: 12,
          color: "#64746b",
          lineHeight: 1.6,
          marginTop: 24
        }}
      >
        Compatibility scores are experimental estimates
        generated by a machine learning model trained on
        synthetic data. Recommendations do not guarantee
        successful cohabitation or automatic room
        assignment.
      </p>
    </div>
  );
}