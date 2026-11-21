
import React, { useState } from "react";

const initialApplications = [
  {
    id: 1,
    name: "Aliya Testova",
    document: "Справка о льготной категории.pdf",
    category: "Orphan / Without parental care",
    aiStatus: "inconsistent",
    status: "Pending",
    date: "19.11.2026",
    explanation:
      "The document mentions orphan status, but the issuing organization and official verification details are missing.",
    evidence: [
      "Orphan / without parental care category mentioned"
    ],
    missing: [
      "Issuing organization",
      "Signature or other verification details"
    ]
  },
  {
    id: 2,
    name: "Aruzhan A.",
    document: "social_certificate.pdf",
    category: "Social quota",
    aiStatus: "supported",
    status: "Pending",
    date: "18.11.2026",
    explanation:
      "The document contains information suggesting a social benefit category. Official eligibility has not been verified.",
    evidence: ["Social benefit category mentioned"],
    missing: []
  },
  {
    id: 3,
    name: "Madina K.",
    document: "transcript.pdf",
    category: "Academic excellence",
    aiStatus: "supported",
    status: "Approved",
    date: "17.11.2026",
    explanation:
      "The transcript contains academic performance information.",
    evidence: ["Academic transcript"],
    missing: []
  }
];

export default function AdminDashboard() {
  const [applications, setApplications] = useState(
    initialApplications
  );
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("All");

  const updateStatus = (id, status) => {
    setApplications((previous) =>
      previous.map((app) =>
        app.id === id ? { ...app, status } : app
      )
    );

    setSelected((previous) =>
      previous?.id === id
        ? { ...previous, status }
        : previous
    );
  };

  const total = applications.length;
  const pending = applications.filter(
    (a) => a.status === "Pending"
  ).length;
  const approved = applications.filter(
    (a) => a.status === "Approved"
  ).length;
  const rejected = applications.filter(
    (a) => a.status === "Rejected"
  ).length;

  const filtered = applications.filter(
    (a) => filter === "All" || a.status === filter
  );

  const cardStyle = {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 16,
    padding: 20
  };

  const buttonStyle = {
    padding: "9px 14px",
    border: "1px solid #d1d5db",
    borderRadius: 9,
    background: "#fff",
    cursor: "pointer"
  };

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h1>Admin Dashboard</h1>
          <p>
            Manage dormitory applications and review
            Gemini AI document screening results.
          </p>
        </div>
        <span className="demo-tag">Demo data</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 16,
          marginBottom: 24
        }}
      >
        {[
          ["Total Applications", total],
          ["Pending Review", pending],
          ["Approved", approved],
          ["Rejected", rejected]
        ].map(([label, value]) => (
          <div key={label} style={cardStyle}>
            <div style={{ color: "#64748b", fontSize: 13 }}>
              {label}
            </div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 700,
                marginTop: 8
              }}
            >
              {value}
            </div>
          </div>
        ))}
      </div>

      <section className="feature-card">
        <h2>Student Applications</h2>
        <p>
          Review supporting documents and update
          application decisions.
        </p>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            margin: "18px 0"
          }}
        >
          {["All", "Pending", "Approved", "Rejected",
            "Request documents"].map((item) => (
            <button
              key={item}
              style={{
                ...buttonStyle,
                background:
                  filter === item ? "#e2e8f0" : "#fff"
              }}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left"
            }}
          >
            <thead>
              <tr>
                {[
                  "Student",
                  "Category",
                  "AI Screening",
                  "Status",
                  "Action"
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: 12,
                      borderBottom: "1px solid #e2e8f0"
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.map((app) => (
                <tr key={app.id}>
                  <td style={{ padding: 12 }}>
                    <strong>{app.name}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {app.date}
                    </div>
                  </td>
                  <td style={{ padding: 12 }}>
                    {app.category}
                  </td>
                  <td style={{ padding: 12 }}>
                    {app.aiStatus}
                  </td>
                  <td style={{ padding: 12 }}>
                    {app.status}
                  </td>
                  <td style={{ padding: 12 }}>
                    <button
                      style={buttonStyle}
                      onClick={() => setSelected(app)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p>No applications found.</p>
          )}
        </div>
      </section>

      {selected && (
        <section
          className="feature-card"
          style={{ marginTop: 24 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12
            }}
          >
            <h2>Application Review</h2>
            <button
              style={buttonStyle}
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <p><strong>Student:</strong> {selected.name}</p>
          <p><strong>Document:</strong> {selected.document}</p>
          <p><strong>Category:</strong> {selected.category}</p>
          <p><strong>AI status:</strong> {selected.aiStatus}</p>
          <p><strong>Decision:</strong> {selected.status}</p>

          <h3>Gemini AI Explanation</h3>
          <p>{selected.explanation}</p>

          <h3>Supporting Evidence</h3>
          <ul>
            {selected.evidence.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>

          <h3>Missing Information</h3>
          {selected.missing.length ? (
            <ul>
              {selected.missing.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>None reported by AI.</p>
          )}

          <div className="info-strip">
            AI screening does not verify document authenticity
            or determine official quota eligibility.
            Administrator decisions require manual verification.
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 20
            }}
          >
            <button
              className="feature-btn"
              onClick={() =>
                updateStatus(selected.id, "Approved")
              }
            >
              Approve
            </button>

            <button
              style={buttonStyle}
              onClick={() =>
                updateStatus(selected.id, "Rejected")
              }
            >
              Reject
            </button>

            <button
              style={buttonStyle}
              onClick={() =>
                updateStatus(
                  selected.id,
                  "Request documents"
                )
              }
            >
              Request documents
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
