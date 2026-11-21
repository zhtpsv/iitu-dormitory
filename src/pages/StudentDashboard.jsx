import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function StudentDashboard() {
  const [applications, setApplications] = useState([]);
  useEffect(() => {
    const update = () => {
      try { const items = JSON.parse(localStorage.getItem("iitu_dormitory_applications") || "[]"); setApplications(Array.isArray(items) ? items : []); }
      catch { setApplications([]); }
    };
    update();
    window.addEventListener("applications-updated", update);
    return () => window.removeEventListener("applications-updated", update);
  }, []);
  const latest = applications.at(-1);
  return <div className="workspace-page">
    <div className="workspace-hero"><div><span className="workspace-kicker">STUDENT WORKSPACE</span><h1>Welcome to IITU Dormitory</h1><p>Apply for accommodation, check your application and manage payments in one place.</p></div><Link className="workspace-primary" to="/apply">Apply for Dormitory →</Link></div>
    <div className="workspace-cards">
      <div className="workspace-card"><span>01 · APPLICATION</span><h2>My application</h2><p>{latest ? `Status: ${latest.status || "Pending"}` : "You haven't submitted an application yet."}</p><Link to="/apply">{latest ? "Submit another application" : "Start application"} →</Link></div>
      <div className="workspace-card"><span>02 · AI ASSISTANT</span><h2>Document screening</h2><p>Check supporting documents using Gemini AI before submission.</p><Link to="/ai-agent">Open AI Agent →</Link></div>
      <div className="workspace-card"><span>03 · PAYMENTS</span><h2>Dormitory payments</h2><p>View payment options and proceed to the payment page.</p><Link to="/payments">View payments →</Link></div>
    </div>
    <div className="workspace-card workspace-wide"><h2>My recent applications</h2>{applications.length ? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Student</th><th>Category</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{[...applications].reverse().slice(0,5).map((a,i)=><tr key={a.id || i}><td>{a.fullName || "Student"}</td><td>{a.category || "Regular"}</td><td>{a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "—"}</td><td><span className="workspace-status">{a.status || "Pending"}</span></td></tr>)}</tbody></table></div> : <p>No applications yet. Use the Apply for Dormitory page to get started.</p>}</div>
  </div>;
}
