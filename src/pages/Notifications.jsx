import React, {
    useEffect,
    useState
  } from "react";
  
  import { Link } from "react-router-dom";
  import { api } from "../services/api.js";
  
  export default function Notifications() {
    const [items, setItems] = useState([]);
    const [unread, setUnread] = useState(0);
    const [filter, setFilter] = useState("All");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
  
    const load = async () => {
      try {
        const data = await api("/notifications");
  
        setItems(data.notifications);
        setUnread(data.unreadCount);
        setError("");
  
      } catch (err) {
        setError(err.message);
  
      } finally {
        setLoading(false);
      }
    };
  
    useEffect(() => {
      load();
  
      const timer = setInterval(load, 5000);
  
      return () => clearInterval(timer);
    }, []);
  
    const markRead = async id => {
      try {
        await api(`/notifications/${id}/read`, {
          method: "PATCH"
        });
  
        await load();
  
        window.dispatchEvent(
          new Event("notifications-updated")
        );
  
      } catch (err) {
        setError(err.message);
      }
    };
  
    const markAll = async () => {
      try {
        await api("/notifications/read-all", {
          method: "PATCH"
        });
  
        await load();
  
        window.dispatchEvent(
          new Event("notifications-updated")
        );
  
      } catch (err) {
        setError(err.message);
      }
    };
  
    const filtered = items.filter(item =>
      filter === "All" ||
      (filter === "Unread" && !item.read) ||
      (filter === "Read" && item.read)
    );
  
    return (
      <div className="workspace-page">
  
        <div className="workspace-hero">
          <div>
            <span className="workspace-kicker">
              COMMUNICATION
            </span>
  
            <h1>Notifications</h1>
  
            <p>
              Stay informed about dormitory updates.
            </p>
          </div>
  
          <button
            className="btn-soft"
            onClick={markAll}
            disabled={!unread}
          >
            Mark all as read
          </button>
        </div>
  
        {error && <p role="alert">{error}</p>}
  
        <section className="workspace-card workspace-wide">
  
          <h2>{unread} unread notifications</h2>
  
          <div style={{
            display: "flex",
            gap: 10,
            margin: "20px 0"
          }}>
  
            {["All", "Unread", "Read"].map(item => (
              <button
                key={item}
                className="btn-soft"
                onClick={() => setFilter(item)}
                style={{
                  background: filter === item
                    ? "#267453"
                    : "#fff",
                  color: filter === item
                    ? "#fff"
                    : "#267453"
                }}
              >
                {item}
              </button>
            ))}
  
          </div>
  
          {loading && <p>Loading notifications...</p>}
  
          {!loading && !filtered.length && (
            <p>No notifications found.</p>
          )}
  
          {filtered.map(item => (
            <div
              key={item._id}
              style={{
                padding: 20,
                border: "1px solid #e2e8e4",
                borderRadius: 12,
                marginBottom: 12,
                background: item.read
                  ? "#fff"
                  : "#edf7f0"
              }}
            >
  
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10
              }}>
  
                <strong>{item.title}</strong>
  
                <span className="workspace-status">
                  {item.read ? "Read" : "New"}
                </span>
  
              </div>
  
              <p>{item.message}</p>
  
              <small style={{ color: "#64748b" }}>
                {new Date(item.createdAt).toLocaleString()}
              </small>
  
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 15,
                marginTop: 15
              }}>
  
                <Link
                  to={item.link}
                  onClick={() => markRead(item._id)}
                >
                  Open →
                </Link>
  
                {!item.read && (
                  <button
                    className="btn-soft"
                    onClick={() => markRead(item._id)}
                  >
                    Mark as read
                  </button>
                )}
  
              </div>
  
            </div>
          ))}
  
        </section>
  
      </div>
    );
  }