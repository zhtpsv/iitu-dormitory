import React, {
    useEffect,
    useState
  } from "react";
  
  import { Link } from "react-router-dom";
  import { api } from "../services/api.js";
  
  const money = amount =>
    `${new Intl.NumberFormat("en-US").format(amount)} ₸`;
  
  export default function StudentDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
  
    useEffect(() => {
      let active = true;
      let busy = false;
  
      const load = async () => {
        if (busy) return;
  
        busy = true;
  
        try {
          const result = await api("/dashboard/student");
  
          if (active) {
            setData(result);
            setError("");
          }
  
        } catch (err) {
          if (active) setError(err.message);
  
        } finally {
          busy = false;
          if (active) setLoading(false);
        }
      };
  
      load();
  
      const timer = setInterval(load, 15000);
  
      window.addEventListener("focus", load);
  
      return () => {
        active = false;
        clearInterval(timer);
        window.removeEventListener("focus", load);
      };
    }, []);
  
    const latest = data?.latestApplication;
    const room = data?.room;
    const stats = data?.statistics;
  
    return (
      <div className="workspace-page">
  
        <div className="workspace-hero">
  
          <div>
            <span className="workspace-kicker">
              STUDENT WORKSPACE
            </span>
  
            <h1>
              {data
                ? `Welcome, ${data.fullName}`
                : "Welcome to IITU Dormitory"}
            </h1>
  
            <p>
              Manage your accommodation,
              applications and student services.
            </p>
          </div>
  
          <Link
            className="workspace-primary"
            to="/apply"
          >
            Apply for Dormitory →
          </Link>
  
        </div>
  
        {error && (
          <p role="alert" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        )}
  
        {loading && <p>Loading dashboard...</p>}
  
        {data && (
          <>
            <div className="workspace-cards">
  
              <div className="workspace-card">
  
                <span>01 · APPLICATION</span>
  
                <h2>My application</h2>
  
                {latest ? (
                  <>
                    <p>Latest application status:</p>
  
                    <span className="workspace-status">
                      {latest.status}
                    </span>
                  </>
                ) : (
                  <p>No applications submitted yet.</p>
                )}
  
                <p>
                  <Link to="/apply">
                    {latest
                      ? "Submit another application"
                      : "Start application"} →
                  </Link>
                </p>
  
              </div>
  
              <div className="workspace-card">
  
                <span>02 · AI ASSISTANT</span>
  
                <h2>Document screening</h2>
  
                <p>
                  {latest
                    ? latest.aiStatus
                    : "Check supporting documents using Gemini AI."}
                </p>
  
                <Link to="/ai-agent">
                  Open AI Agent →
                </Link>
  
              </div>
  
              <div className="workspace-card">
  
                <span>03 · ACCOMMODATION</span>
  
                <h2>My room</h2>
  
                {room ? (
                  <>
                    <p>
                      Student House No. {room.house}
                    </p>
  
                    <h2>Room {room.number}</h2>
  
                    <p>Floor: {room.floor}</p>
  
                    <span className="workspace-status">
                      Assigned
                    </span>
                  </>
                ) : (
                  <p>No room assigned yet.</p>
                )}
  
                <p>
                  <Link to="/rooms">
                    View rooms →
                  </Link>
                </p>
  
              </div>
  
              <div className="workspace-card">
  
                <span>04 · PAYMENTS</span>
  
                <h2>Dormitory payments</h2>
  
                {room ? (
                  <p>
                    Monthly room price:
                    {" "}<strong>{money(room.price)}</strong>
                  </p>
                ) : (
                  <p>View available payment options.</p>
                )}
  
                <Link to="/payments">
                  View payments →
                </Link>
  
              </div>
  
              <div className="workspace-card">
  
                <span>05 · STUDENT SUPPORT</span>
  
                <h2>My complaints</h2>
  
                <p>Total: {stats.totalComplaints}</p>
                <p>Open: {stats.openComplaints}</p>
                <p>Resolved: {stats.resolvedComplaints}</p>
  
                <Link to="/complaints">
                  View complaints →
                </Link>
  
              </div>
  
              <div className="workspace-card">
  
                <span>06 · ROOMMATES</span>
  
                <h2>Roommate matching</h2>
  
                <p>
                  Find compatible roommates
                  based on your preferences.
                </p>
  
                <Link to="/rooms">
                  Find roommates →
                </Link>
  
              </div>
  
            </div>
  
            <div className="workspace-card workspace-wide">
  
              <h2>My recent applications</h2>
  
              {data.applications.length ? (
                <div className="workspace-table-wrap">
  
                  <table className="workspace-table">
  
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>AI screening</th>
                        <th>Submitted</th>
                        <th>Status</th>
                      </tr>
                    </thead>
  
                    <tbody>
                      {data.applications.map(a => (
                        <tr key={a._id}>
  
                          <td>{a.category}</td>
                          <td>{a.aiStatus}</td>
  
                          <td>
                            {new Date(a.createdAt)
                              .toLocaleDateString()}
                          </td>
  
                          <td>
                            <span className="workspace-status">
                              {a.status}
                            </span>
                          </td>
  
                        </tr>
                      ))}
                    </tbody>
  
                  </table>
  
                </div>
              ) : (
                <p>No applications yet.</p>
              )}
  
            </div>
  
            <div className="workspace-card workspace-wide">
  
              <h2>My recent complaints</h2>
  
              {data.recentComplaints.length ? (
                <div className="workspace-table-wrap">
  
                  <table className="workspace-table">
  
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Status</th>
                        <th>Administrator response</th>
                      </tr>
                    </thead>
  
                    <tbody>
                      {data.recentComplaints.map(c => (
                        <tr key={c._id}>
  
                          <td>{c.subject}</td>
  
                          <td>
                            <span className="workspace-status">
                              {c.status}
                            </span>
                          </td>
  
                          <td>
                            {c.adminResponse || "No response yet"}
                          </td>
  
                        </tr>
                      ))}
                    </tbody>
  
                  </table>
  
                </div>
              ) : (
                <p>No complaints submitted yet.</p>
              )}
  
            </div>
  
          </>
        )}
  
      </div>
    );
  }