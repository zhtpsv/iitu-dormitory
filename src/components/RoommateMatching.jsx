import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import RoommateAnimation from "../components/RoommateAnimation.jsx";

const defaultPreferences = {
  sleep: "Flexible",
  clean: 3,
  noise: 3,
  guests: 3,
  smoking: "No",
  study: "",
  personal_space: "",
  active: false
};

const STUDY_OPTIONS = [
  "Morning",
  "Afternoon",
  "Evening",
  "Flexible"
];

const SLEEP_OPTIONS = [
  "Early bird",
  "Night owl",
  "Flexible"
];

const SMOKING_OPTIONS = ["No", "Yes"];

export default function RoommateMatching() {
  const [preferences, setPreferences] =
    useState(defaultPreferences);

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [matching, setMatching] = useState(false);
  const [matchingError, setMatchingError] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searched, setSearched] = useState(false);
  const [needsUpdate, setNeedsUpdate] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  async function loadPreferences() {
    try {
      setLoading(true);
      setError("");

      const data = await api("/roommates/me");

      if (data) {
        const validStudy =
          STUDY_OPTIONS.includes(data.study);

        const validPersonalSpace =
          Number.isInteger(data.personal_space) &&
          data.personal_space >= 1 &&
          data.personal_space <= 5;

        setPreferences({
          sleep: data.sleep,
          clean: data.clean,
          noise: data.noise,
          guests: data.guests,
          smoking: data.smoking,
          study: validStudy ? data.study : "",
          personal_space: validPersonalSpace
            ? data.personal_space
            : "",
          active: data.active === true
        });

        setNeedsUpdate(
          !validStudy || !validPersonalSpace
        );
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
    setMatchingError(false);
    setSuccess("");
    setError("");
  }

  function validatePreferences() {
    const validSleep =
      SLEEP_OPTIONS.includes(preferences.sleep);

    const validSmoking =
      SMOKING_OPTIONS.includes(preferences.smoking);

    const validStudy =
      STUDY_OPTIONS.includes(preferences.study);

    const validNumbers = [
      preferences.clean,
      preferences.noise,
      preferences.guests,
      preferences.personal_space
    ].every(
      value =>
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5
    );

    return (
      validSleep &&
      validSmoking &&
      validStudy &&
      validNumbers
    );
  }

  async function savePreferences(event) {
    event.preventDefault();

    if (busy) return;

    if (!validatePreferences()) {
      setError(
        "Please complete all seven preference parameters."
      );

      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");
    setMatches([]);
    setSearched(false);
    setMatchingError(false);

    let searchStarted = false;

    try {
      await api("/roommates/me", {
        method: "PUT",
        body: preferences
      });

      setNeedsUpdate(false);
      setSuccess("Preferences saved successfully");

      if (preferences.active) {
        searchStarted = true;
        setMatching(true);

        const data = await api("/roommates/matches");

        if (!Array.isArray(data)) {
          throw new Error("Invalid matching response");
        }

        const sortedMatches = [...data].sort(
          (a, b) => b.matchScore - a.matchScore
        );

        setMatches(sortedMatches);
        setSearched(true);
      } else {
        setSuccess("Roommate matching is disabled");
      }
    } catch (err) {
      setError(err.message);

      if (searchStarted) {
        setMatchingError(true);
      }
    } finally {
      setMatching(false);
      setBusy(false);
    }
  }

  function getScoreColor(score) {
    if (score >= 80) return "#246f51";
    if (score >= 50) return "#a97816";
    return "#b33a3a";
  }

  const bestMatch =
    matches.length > 0 ? matches[0] : null;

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

      <p
        style={{
          color: "#64746b",
          lineHeight: 1.6
        }}
      >
        Find compatible roommates based on your lifestyle
        and seven personal preference parameters.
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
        ML-powered recommendations · 7 parameters
      </div>

      {needsUpdate && (
        <div
          role="status"
          style={{
            background: "#fff7e5",
            color: "#805b12",
            padding: 16,
            borderRadius: 10,
            marginBottom: 20,
            lineHeight: 1.6
          }}
        >
          <strong>Update your preferences</strong>

          <p style={{ margin: "6px 0 0" }}>
            Roommate matching has been upgraded.
            Please complete your study schedule and
            personal space preferences.
          </p>
        </div>
      )}

      <form onSubmit={savePreferences}>
        <fieldset
          disabled={busy}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            minWidth: 0
          }}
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
                required
              >
                {SLEEP_OPTIONS.map(option => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                ))}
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
                required
              >
                {SMOKING_OPTIONS.map(option => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="rm-study">
                Study schedule
              </label>

              <select
                id="rm-study"
                value={preferences.study}
                onChange={e =>
                  update("study", e.target.value)
                }
                required
              >
                <option value="" disabled>
                  Select study schedule
                </option>

                {STUDY_OPTIONS.map(option => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                ))}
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

          <div
            className="field"
            style={{ marginTop: 20 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <span style={{ fontWeight: 500 }}>
                Personal space
              </span>

              <strong style={{ color: "#246f51" }}>
                {preferences.personal_space === ""
                  ? "Not selected"
                  : `${preferences.personal_space}/5`}
              </strong>
            </div>

            <p
              style={{
                color: "#64746b",
                fontSize: 13,
                margin: "6px 0 12px"
              }}
            >
              How important is privacy and personal
              space to you?
            </p>

            <div
              role="group"
              aria-label="Personal space preference"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: 10
              }}
            >
              {[1, 2, 3, 4, 5].map(value => {
                const selected =
                  preferences.personal_space === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Personal space ${value} out of 5`}
                    onClick={() =>
                      update("personal_space", value)
                    }
                    style={{
                      padding: "12px 4px",
                      borderRadius: 9,
                      border: selected
                        ? "1px solid #246f51"
                        : "1px solid #dce8e0",
                      background: selected
                        ? "#246f51"
                        : "#f3f7f5",
                      color: selected
                        ? "#ffffff"
                        : "#246f51",
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    {value}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "#64746b",
                fontSize: 12,
                marginTop: 8
              }}
            >
              <span>Low need for privacy</span>
              <span>High need for privacy</span>
            </div>
          </div>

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
            {matching
              ? "Finding roommates..."
              : busy
                ? "Saving preferences..."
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

      {preferences.active && (
        <RoommateAnimation
          active={matching}
          score={bestMatch?.matchScore ?? null}
          name={bestMatch?.name ?? ""}
          level={bestMatch?.compatibilityLevel ?? ""}
          searched={searched}
          error={matchingError}
        />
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
              No participating students with complete
              preferences found yet. Please check again
              later.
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
                    borderRadius: 10,
                    transition: "width 0.5s ease"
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

                <div>
                  <small>Study schedule</small>
                  <p>{match.study}</p>
                </div>

                <div>
                  <small>Personal space</small>
                  <p>{match.personal_space}/5</p>
                </div>
              </div>

              <div
                style={{
                  background: "#f3f7f5",
                  padding: "10px 12px",
                  borderRadius: 8,
                  marginTop: 12,
                  fontSize: 12,
                  color: "#64746b",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <span>
                  ML model: {match.model}
                </span>

                <span>
                  Features: {match.numberOfFeatures}
                </span>

                <span>
                  Dataset: {match.datasetType}
                </span>
              </div>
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
        Compatibility scores are predictions generated
        by a machine learning model trained on synthetic
        data. They are recommendations and do not guarantee
        successful roommate relationships.
      </p>
    </div>
  );
}