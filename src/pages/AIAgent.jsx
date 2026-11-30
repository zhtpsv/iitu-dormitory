import React, { useState } from "react";
import RoommateMatching from "../components/RoommateMatching.jsx";

const API_URL = "http://localhost:3001/api/analyze-document";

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

  const role = localStorage.getItem("iitu_role");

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
          Gemini AI · ML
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

        {role === "student" && <RoommateMatching />}

      </div>
    </div>
  );
}
