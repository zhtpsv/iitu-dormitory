import React, { useState, useEffect } from "react";
import { api } from "../services/api.js";

const API_URL = "http://localhost:3001/api/analyze-document";

const options = [
  "Early bird",
  "Night owl",
  "Flexible"
];

const initialPreferences = {
  sleep: "Early bird",
  clean: 4,
  noise: 2,
  guests: 2,
  smoking: "No",
  active: false
};

const categoryLabels = {
  ORPHAN_STATUS: "Orphan / Without parental care",
  SOCIAL_QUOTA: "Social quota / Preferential category",
  ACADEMIC_EXCELLENCE: "Academic excellence",
  DISTANCE_PRIORITY: "Distance from campus",
  unknown: "Unknown / No category identified"
};

const statusLabels = {
  supported: "Supporting evidence detected",
  insufficient: "Insufficient evidence",
  inconsistent: "Potential inconsistencies detected",
  "Potentially supported": "Supporting evidence detected",
  "Insufficient evidence": "Insufficient evidence",
  "Potential inconsistencies detected":
    "Potential inconsistencies detected"
};

function InfoField({ label, value }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div
        style={{
          fontSize: 12,
          color: "#64748b",
          marginBottom: 4
        }}
      >
        {label}
      </div>

      <div style={{ fontWeight: 600 }}>
        {value || "Not found"}
      </div>
    </div>
  );
}

function ResultItems({ title, items, emptyText }) {
  const values = Array.isArray(items) ? items : [];

  return (
    <div style={{ marginTop: 18 }}>
      <h4>{title}</h4>

      {values.length ? (
        <ul>
          {values.map((item, index) => (
            <li key={index}>{String(item)}</li>
          ))}
        </ul>
      ) : emptyText ? (
        <p>{emptyText}</p>
      ) : null}
    </div>
  );
}

export default function AIAgent() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [me, setMe] = useState(initialPreferences);
  const [matches, setMatches] = useState([]);
  const [matchLoading, setMatchLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [matchError, setMatchError] = useState("");
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [profileReady, setProfileReady] = useState(false);

  const [role] = useState(() =>
    localStorage.getItem("iitu_role") === "admin"
      ? "admin"
      : "student"
  );

  useEffect(() => {
    if (role !== "student") {
      setMatchLoading(false);
      return;
    }

    loadPreferences();
  }, [role]);

  async function loadPreferences() {
    setMatchLoading(true);
    setMatchError("");
    setProfileReady(false);

    try {
      const data = await api("/roommates/me");

      if (data) {
        setMe({
          sleep: data.sleep,
          clean: data.clean,
          noise: data.noise,
          guests: data.guests,
          smoking: data.smoking,
          active: data.active
        });
      }

      setProfileReady(true);

      const candidates = await api("/roommates/matches");

      setMatches(
        Array.isArray(candidates) ? candidates : []
      );

      setDirty(false);
    } catch (err) {
      setMatchError(err.message);
    } finally {
      setMatchLoading(false);
    }
  }

  function updatePreference(key, value) {
    setMe(previous => ({
      ...previous,
      [key]: value
    }));

    setDirty(true);
    setMessage("");
    setMatches([]);
  }

  async function savePreferences() {
    if (saving || !profileReady) return;

    setSaving(true);
    setMatchError("");
    setMessage("");

    try {
      await api("/roommates/me", {
        method: "PUT",
        body: me
      });

      setDirty(false);

      setMessage(
        me.active
          ? "Preferences saved successfully."
          : "Your matching profile is hidden."
      );

      if (me.active) {
        const candidates = await api("/roommates/matches");

        setMatches(
          Array.isArray(candidates) ? candidates : []
        );
      } else {
        setMatches([]);
      }
    } catch (err) {
      setMatchError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function refreshMatches() {
    if (dirty || saving || matchLoading) return;

    setMatchLoading(true);
    setMatchError("");

    try {
      const data = await api("/roommates/matches");

      setMatches(Array.isArray(data) ? data : []);
    } catch (err) {
      setMatchError(err.message);
    } finally {
      setMatchLoading(false);
    }
  }

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0];

    setResult(null);
    setError("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    const allowedExtension =
      /\.(pdf|jpe?g|png)$/i.test(selectedFile.name);

    if (
      !allowedTypes.includes(selectedFile.type) ||
      !allowedExtension
    ) {
      setFile(null);
      setError("Only PDF, JPG and PNG documents are supported.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 8 * 1024 * 1024) {
      setFile(null);
      setError("File size must not exceed 8 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  async function inspect() {
    if (!file || loading) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const formData = new FormData();

      formData.append("document", file);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData
      });

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("Invalid analysis response.");
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Document analysis failed."
        );
      }

      if (
        !data.result ||
        typeof data.result !== "object"
      ) {
        throw new Error("No analysis result received.");
      }

      setResult(data.result);
    } catch (err) {
      console.error("Gemini analysis error:", err);

      setError(
        err instanceof TypeError
          ? "Document analysis is temporarily unavailable."
          : err.message || "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const formatCategory = category =>
    categoryLabels[category] || category || "Unknown";

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <div>
          <div className="eyebrow">
            STUDENT SERVICES
          </div>

          <h1>AI Agent & Roommate Matching</h1>

          <p>
            Document screening and roommate compatibility
            in one place.
          </p>
        </div>

        <span className="demo-tag">
          Gemini AI
        </span>
      </div>

      <div className="feature-grid">

        <section className="feature-card">
          <div className="feature-icon">✦</div>

          <h2>AI Document Eligibility Assistant</h2>

          <p>
            Upload a supporting document for preliminary
            screening.
          </p>

          <label className="upload-zone">
            <strong>
              {file ? file.name : "Choose a document"}
            </strong>

            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              disabled={loading}
            />
          </label>

          <button
            type="button"
            className="feature-btn"
            disabled={!file || loading}
            onClick={inspect}
          >
            {loading
              ? "Analyzing document..."
              : "Check document"}
          </button>

          {error && (
            <div
              className="feature-result"
              role="alert"
              style={{
                borderLeft: "4px solid #ef4444"
              }}
            >
              <strong>Analysis Error</strong>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div className="feature-result">
              <h3>Gemini AI Screening Result</h3>

              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "#f1f5f9",
                  marginBottom: 16,
                  color: "#334155"
                }}
              >
                <strong>
                  {statusLabels[result.status] ||
                    result.status ||
                    "Review required"}
                </strong>
              </div>

              <InfoField
                label="Document Type"
                value={result.documentType}
              />

              <InfoField
                label="Student Name"
                value={result.studentName}
              />

              <InfoField
                label="Issuing Organization"
                value={result.issuer}
              />

              <InfoField
                label="Issue Date"
                value={result.issueDate}
              />

              <InfoField
                label="Potential Eligibility Category"
                value={formatCategory(result.category)}
              />

              <div style={{ marginTop: 18 }}>
                <h4>AI Explanation</h4>

                <p>
                  {result.explanation ||
                    "No explanation was provided."}
                </p>
              </div>

              <ResultItems
                title="Supporting Evidence"
                items={result.evidence}
                emptyText="No supporting evidence identified."
              />

              <ResultItems
                title="Missing Information"
                items={result.missingInformation}
              />

              <ResultItems
                title="Potential Inconsistencies"
                items={result.suspiciousDetails}
              />

              <div className="info-strip">
                Final eligibility is determined by an
                authorized administrator.
              </div>
            </div>
          )}
        </section>

        <section className="feature-card">
          <div className="feature-icon">♡</div>

          <h2>Find a Compatible Roommate</h2>

          {role === "admin" ? (
            <p>
              Roommate matching is available to students.
            </p>
          ) : (
            <>
              <p>
                Set your preferences and find compatible
                roommates.
              </p>

              {matchLoading && !profileReady && (
                <p>Loading preferences...</p>
              )}

              <fieldset
                disabled={
                  saving ||
                  matchLoading ||
                  !profileReady
                }
                style={{
                  border: 0,
                  padding: 0,
                  margin: 0,
                  minWidth: 0
                }}
              >
                <div className="preference-grid">

                  <label>
                    Sleep schedule

                    <select
                      value={me.sleep}
                      onChange={e =>
                        updatePreference(
                          "sleep",
                          e.target.value
                        )
                      }
                    >
                      {options.map(option => (
                        <option key={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  {[
                    ["clean", "Cleanliness"],
                    ["noise", "Noise tolerance"],
                    ["guests", "Guest frequency"]
                  ].map(([key, label]) => (
                    <label key={key}>
                      {label}: {me[key]}/5

                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={me[key]}
                        onChange={e =>
                          updatePreference(
                            key,
                            Number(e.target.value)
                          )
                        }
                      />
                    </label>
                  ))}

                  <label>
                    Smoking preference

                    <select
                      value={me.smoking}
                      onChange={e =>
                        updatePreference(
                          "smoking",
                          e.target.value
                        )
                      }
                    >
                      <option>No</option>
                      <option>Yes</option>
                    </select>
                  </label>
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    marginTop: 20,
                    fontSize: 14
                  }}
                >
                  <input
                    type="checkbox"
                    checked={me.active}
                    onChange={e =>
                      updatePreference(
                        "active",
                        e.target.checked
                      )
                    }
                    style={{
                      width: 17,
                      height: 17,
                      accentColor: "#246f51"
                    }}
                  />

                  <span>
                    Show my name and roommate preferences
                    to other participating students.
                  </span>
                </label>

                <button
                  type="button"
                  className="feature-btn"
                  onClick={savePreferences}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : "Save Preferences"}
                </button>
              </fieldset>

              {message && (
                <div
                  className="info-strip"
                  role="status"
                  style={{
                    background: "#e5f3eb",
                    color: "#246f51"
                  }}
                >
                  {message}
                </div>
              )}

              {matchError && (
                <div
                  className="feature-result"
                  role="alert"
                  style={{
                    borderLeft: "4px solid #ef4444"
                  }}
                >
                  <p>{matchError}</p>

                  {!profileReady && (
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={loadPreferences}
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}

              {profileReady && me.active && !dirty && (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 24,
                      gap: 12
                    }}
                  >
                    <h3>Compatible Roommates</h3>

                    <button
                      type="button"
                      className="btn-soft"
                      onClick={refreshMatches}
                      disabled={matchLoading || saving}
                    >
                      Refresh
                    </button>
                  </div>

                  {matchLoading ? (
                    <p>Finding roommates...</p>
                  ) : matches.length === 0 ? (
                    <div className="info-strip">
                      No participating roommates found yet.
                    </div>
                  ) : (
                    <div className="match-list">
                      {matches.map(candidate => (
                        <div
                          className="match-row"
                          key={candidate.id}
                        >
                          <span className="match-avatar">
                            {candidate.name
                              ?.charAt(0)
                              .toUpperCase() || "S"}
                          </span>

                          <div>
                            <strong>
                              {candidate.name}
                            </strong>

                            <small>
                              {candidate.sleep}
                              {" · "}
                              Cleanliness {candidate.clean}/5
                            </small>

                            <small>
                              Noise {candidate.noise}/5
                              {" · "}
                              Guests {candidate.guests}/5
                            </small>

                            <small>
                              Smoking: {candidate.smoking}
                            </small>
                          </div>

                          <b
                            style={{
                              color:
                                candidate.matchScore >= 80
                                  ? "#246f51"
                                  : candidate.matchScore >= 60
                                    ? "#b7791f"
                                    : "#b45353"
                            }}
                          >
                            {candidate.matchScore}% match
                          </b>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {profileReady && dirty && (
                <div className="info-strip">
                  Save your preferences to update matching.
                </div>
              )}

              {profileReady && !me.active && !dirty && (
                <div className="info-strip">
                  Enable roommate matching to discover
                  other students.
                </div>
              )}

              <div className="info-strip">
                Compatibility is estimated from shared
                preferences.
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}