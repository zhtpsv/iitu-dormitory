import React, { useState } from "react";

const API_URL = "http://localhost:3001/api/analyze-document";
const options = ["Early bird", "Night owl", "Flexible"];

const candidates = [
  { name: "Aruzhan", sleep: "Early bird", clean: 5, noise: 1, guests: 2, smoking: "No" },
  { name: "Madina", sleep: "Night owl", clean: 3, noise: 4, guests: 4, smoking: "No" },
  { name: "Dana", sleep: "Flexible", clean: 4, noise: 2, guests: 1, smoking: "No" },
];

const categoryLabels = {
  ORPHAN_STATUS: "Orphan / Without parental care",
  SOCIAL_QUOTA: "Social quota / Preferential category",
  ACADEMIC_EXCELLENCE: "Academic excellence",
  DISTANCE_PRIORITY: "Distance from campus",
  unknown: "Unknown / No category identified",
};

const statusLabels = {
  supported: "Supporting evidence detected",
  insufficient: "Insufficient evidence",
  inconsistent: "Potential inconsistencies detected",
  "Potentially supported": "Supporting evidence detected",
  "Insufficient evidence": "Insufficient evidence",
  "Potential inconsistencies detected": "Potential inconsistencies detected",
};

function InfoField({ label, value }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{value || "Not found"}</div>
    </div>
  );
}

function ResultItems({ title, items, emptyText }) {
  const values = Array.isArray(items) ? items : [];
  return (
    <div style={{ marginTop: 18 }}>
      <h4>{title}</h4>
      {values.length ? (
        <ul>{values.map((item, index) => <li key={index}>{String(item)}</li>)}</ul>
      ) : emptyText ? <p>{emptyText}</p> : null}
    </div>
  );
}

export default function AIAgent() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [me, setMe] = useState({
    sleep: "Early bird", clean: 4, noise: 2, guests: 2, smoking: "No",
  });

  const score = (candidate) => Math.max(0, Math.round(
    100 -
    (candidate.sleep === me.sleep ? 0 : 12) -
    Math.abs(candidate.clean - me.clean) * 7 -
    Math.abs(candidate.noise - me.noise) * 8 -
    Math.abs(candidate.guests - me.guests) * 5 -
    (candidate.smoking === me.smoking ? 0 : 30)
  ));

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    setResult(null);
    setError("");
    if (!selectedFile) { setFile(null); return; }

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    const allowedExtension = /\.(pdf|jpe?g|png)$/i.test(selectedFile.name);
    if (!allowedTypes.includes(selectedFile.type) || !allowedExtension) {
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
  };

  const inspect = async () => {
    if (!file || loading) return;
    setLoading(true);
    setResult(null);
    setError("");

    try {
      const formData = new FormData();
      formData.append("document", file);
      const response = await fetch(API_URL, { method: "POST", body: formData });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("Invalid response from Gemini server.");
      }
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Document analysis failed.");
      }
      if (!data.result || typeof data.result !== "object") {
        throw new Error("Gemini returned an empty result.");
      }
      setResult(data.result);
    } catch (err) {
      console.error("Gemini analysis error:", err);
      setError(err instanceof TypeError
        ? "Cannot connect to Gemini server. Check port 3001."
        : err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const formatCategory = (category) => categoryLabels[category] || category || "Unknown";

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <div>
          <div className="eyebrow">STUDENT SERVICES</div>
          <h1>AI Agent & Roommate Matching</h1>
          <p>AI-powered document eligibility screening and roommate compatibility in one place.</p>
        </div>
        <span className="demo-tag">Gemini AI Integration</span>
      </div>

      <div className="feature-grid">
        <section className="feature-card">
          <div className="feature-icon">✦</div>
          <h2>AI Document Eligibility Assistant</h2>
          <p>Upload a supporting document for preliminary AI screening.</p>

          <label className="upload-zone">
            <strong>{file ? file.name : "Choose a document"}</strong>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} disabled={loading} />
          </label>

          {file && (
            <div style={{ marginTop: 12, fontSize: 13, color: "#64748b" }}>
              Selected file: {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
            </div>
          )}

          <button type="button" className="feature-btn" disabled={!file || loading} onClick={inspect}>
            {loading ? "Analyzing document..." : "Check document with Gemini"}
          </button>

          {loading && <div className="info-strip">Gemini AI is analyzing your document. Please wait...</div>}

          {error && (
            <div className="feature-result" role="alert" style={{ borderLeft: "4px solid #ef4444" }}>
              <strong>Analysis Error</strong>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div className="feature-result">
              <h3>Gemini AI Screening Result</h3>
              <div style={{ padding: 12, borderRadius: 10, background: "#f1f5f9", marginBottom: 16, color: "#334155" }}>
                <strong>{statusLabels[result.status] || result.status || "Review required"}</strong>
              </div>
              <InfoField label="Document Type" value={result.documentType} />
              <InfoField label="Student Name" value={result.studentName} />
              <InfoField label="Issuing Organization" value={result.issuer} />
              <InfoField label="Issue Date" value={result.issueDate} />
              <InfoField label="Potential Eligibility Category" value={formatCategory(result.category)} />
              <div style={{ marginTop: 18 }}>
                <h4>AI Explanation</h4>
                <p>{result.explanation || "No explanation was provided."}</p>
              </div>
              <ResultItems title="Supporting Evidence" items={result.evidence} emptyText="No supporting evidence identified." />
              <ResultItems title="Missing Information" items={result.missingInformation} />
              <ResultItems title="Potential Inconsistencies" items={result.suspiciousDetails} />
              <div className="info-strip">
                AI findings are preliminary. Final eligibility must be verified by an authorized administrator.
              </div>
            </div>
          )}
        </section>

        <section className="feature-card">
          <div className="feature-icon">♡</div>
          <h2>Find a Compatible Roommate</h2>
          <p>Adjust your preferences to see compatibility scores. Sample profiles are for demonstration.</p>
          <div className="preference-grid">
            <label>
              Sleep schedule
              <select value={me.sleep} onChange={(e) => setMe({ ...me, sleep: e.target.value })}>
                {options.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            {[["clean", "Cleanliness"], ["noise", "Noise tolerance"], ["guests", "Guest frequency"]].map(([key, label]) => (
              <label key={key}>
                {label}: {me[key]}
                <input type="range" min="1" max="5" value={me[key]}
                  onChange={(e) => setMe({ ...me, [key]: Number(e.target.value) })} />
              </label>
            ))}
            <label>
              Smoking preference
              <select value={me.smoking} onChange={(e) => setMe({ ...me, smoking: e.target.value })}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </label>
          </div>
          <div className="match-list">
            {candidates
              .map((candidate) => ({ ...candidate, matchScore: score(candidate) }))
              .sort((a, b) => b.matchScore - a.matchScore)
              .map((candidate) => (
                <div className="match-row" key={candidate.name}>
                  <span className="match-avatar">{candidate.name[0]}</span>
                  <div>
                    <strong>{candidate.name}</strong>
                    <small>{candidate.sleep} · Cleanliness {candidate.clean}/5</small>
                  </div>
                  <b>{candidate.matchScore}% match</b>
                </div>
              ))}
          </div>
          <div className="info-strip">
            Compatibility is a rule-based estimate based on preferences, not a psychological assessment.
          </div>
        </section>
      </div>
    </div>
  );
}
