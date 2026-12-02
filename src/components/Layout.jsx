import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { api } from "../services/api.js";

import {
  Bell,
  Burger,
  Chat,
  Chevron,
  Cube,
  Gear,
  Grid,
  Layers,
  Power,
  Search,
  User,
  Users
} from "./Icons.jsx";

const items = [
  {
    to: "/",
    icon: <Grid />,
    cls: "dash",
    end: true,
    title: "Dashboard"
  },
  {
    to: "/admin",
    icon: (
      <span className="nav-symbol">⚙</span>
    ),
    title: "Admin Dashboard", adminOnly: true
  },
  {
    to: "/rooms",
    icon: <Cube />,
    title: "Rooms"
  },
  {
  to: "/apply", studentOnly: true,
  icon: <span className="nav-symbol">✎</span>,
  title: "Apply for Dormitory"
},
  {
    to: "/ai-agent",
    icon: <span className="nav-symbol">✦</span>,
    title: "AI Agent"
  },
  {
    to: "/payments",
    icon: <span className="nav-symbol">₸</span>,
    title: "Payments"
  },
  { to: "/applications", icon: <Layers />, title: "Applications", adminOnly: true },
  { gap: true },
  {
    to: "/notifications",
    icon: <Bell />,
    title: "Notifications"
  },
  {
    to: "/messages",
    icon: <Chat />,
    title: "Messages"
  },
  {
    to: "/complaints",
    icon: <Layers />,
    title: "Complaints"
  },
  {
    to: "/students",
    icon: <Users />,
    title: "Students", adminOnly: true
  },
  {
    to: "/team",
    icon: <User />,
    title: "Team", adminOnly: true
  },
  {
    to: "/settings",
    icon: <Gear />,
    title: "Settings"
  }
];

export default function Layout({ onLogout, role }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  const [profile, setProfile] = useState(() => {
    try { return { name: role === "admin" ? "Administrator" : "Student", email: "", ...JSON.parse(localStorage.getItem(`iitu_profile_${role}`) || "{}") }; }
    catch { return { name: role === "admin" ? "Administrator" : "Student", email: "" }; }
  });
  const [draft, setDraft] = useState(profile);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const panelRef = useRef(null);
  const location = useLocation();
  const contentRef = useRef(null);

  useLayoutEffect(() => {
    const page = contentRef.current;

    if (
      !page ||
      typeof page.animate !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const animation = page.animate(
      [{ opacity: 0.5 }, { opacity: 1 }],
      {
        duration: 350,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
      }
    );

    return () => animation.cancel();
  }, [location.pathname]);


  const loadNotifications = async () => {
    try {
      const [data, messages] = await Promise.all([
        api("/notifications"),
        api("/messages/unread")
      ]);

      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setUnreadMessages(messages.count);
      setNotificationError("");
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  const markAllRead = async () => {
    try {
      await api("/notifications/read-all", {
        method: "PATCH"
      });
      await loadNotifications();
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  const markRead = async id => {
    try {
      await api(`/notifications/${id}/read`, {
        method: "PATCH"
      });
      await loadNotifications();
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  useEffect(() => {
    loadNotifications();

    const timer = setInterval(loadNotifications, 5000);

    window.addEventListener(
      "notifications-updated",
      loadNotifications
    );

    return () => {
      clearInterval(timer);
      window.removeEventListener(
        "notifications-updated",
        loadNotifications
      );
    };
  }, []);

  useEffect(() => {
    const close = (event) => {
      if (event.key === "Escape") setPanel(null);
      if (panelRef.current && !panelRef.current.contains(event.target)) setPanel(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  const saveProfile = (event) => {
    event.preventDefault();
    const next = { ...draft, name: draft.name.trim() || "Student" };
    localStorage.setItem(`iitu_profile_${role}`, JSON.stringify(next));
    setProfile(next);
    setPanel("profile");
  };
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);
  return (
    <div className={`app ${menuOpen ? "mobile-nav-open" : ""}`}>
      {menuOpen && <button type="button" className="nav-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className="sidebar" aria-label="Main navigation">
        <button
          className="burger"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Burger />
        </button>

        {items.filter(item => !((item.adminOnly && role !== "admin") || (item.studentOnly && role !== "student"))).map((item, index) =>
          item.gap ? (
            <div
              className="nav-gap"
              key={index}
            />
          ) : (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              end={item.end}
              title={item.title}
              aria-label={item.title}
              className={({ isActive }) =>
                `nav-item ${item.cls || ""} ${
                  isActive ? "active" : ""
                }`
              }
            >
              {item.icon}
              {item.to === "/messages" && unreadMessages > 0 && (
                <span style={{
                  position: "absolute",
                  top: 2,
                  right: 2,
                  background: "#267453",
                  color: "#fff",
                  fontSize: 10,
                  padding: "2px 5px",
                  borderRadius: 10
                }}>
                  {Math.min(unreadMessages, 99)}
                </span>
              )}
              <span className="nav-tooltip" aria-hidden="true">{item.title}</span>
            </NavLink>
          )
        )}

        <div className="nav-spacer" />

        <button
          className="logout"
          onClick={onLogout}
          aria-label="logout"
        >
          <Power />
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="mobile-menu-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Burger /></button>
          <label className="search">
            <Search />
            <input placeholder="Search" />
          </label>

          <div className="top-right" ref={panelRef}>
            <div className="header-popover-anchor">
              <button type="button" className="header-icon-button" aria-label="Notifications" aria-expanded={panel === "notifications"} onClick={() => { loadNotifications(); setPanel(panel === "notifications" ? null : "notifications"); }}>
                <Bell />
                {unreadCount > 0 && <span className="notification-count">{Math.min(unreadCount, 99)}</span>}
              </button>
              {panel === "notifications" && (
                <div className="header-dropdown notification-dropdown" role="region" aria-label="Notifications">
                  <div className="dropdown-heading">
                    <strong>Notifications</strong>
                    <span>{unreadCount} unread</span>
                  </div>

                  {notificationError && (
                    <p role="alert">{notificationError}</p>
                  )}

                  <button
                    className="dropdown-action"
                    type="button"
                    onClick={markAllRead}
                    disabled={!unreadCount}
                  >
                    Mark all as read
                  </button>

                  <div className="notification-list">

                    {!notifications.length ? (
                      <p className="empty-notifications">
                        No notifications yet.
                      </p>
                    ) : notifications.slice(0, 8).map(item => (
                      <Link
                        key={item._id}
                        to={item.link}
                        className="notification-entry"
                        onClick={() => {
                          markRead(item._id);
                          setPanel(null);
                        }}
                        style={{
                          textDecoration: "none",
                          color: "inherit",
                          background: item.read
                            ? "transparent"
                            : "#edf7f0"
                        }}
                      >
                        <strong>{item.title}</strong>
                        <span>{item.message}</span>
                        <small>
                          {new Date(item.createdAt).toLocaleString()}
                        </small>
                      </Link>
                    ))}

                  </div>

                  <Link
                    to="/notifications"
                    className="dropdown-action"
                    onClick={() => setPanel(null)}
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>
            <div className="header-popover-anchor">
              <button type="button" className="user user-button" aria-label="Open profile menu" aria-expanded={panel === "profile" || panel === "edit"} onClick={() => { setDraft(profile); setPanel(panel === "profile" || panel === "edit" ? null : "profile"); }}>
                <span className="avatar" style={{ background: "linear-gradient(135deg,#2f7d4f,#174b36)" }}>{(profile.name || "S").charAt(0).toUpperCase()}</span>
                <span className="meta"><b>{profile.name}</b><small>{role === "admin" ? "Admin" : "Student"}</small></span>
                <span className="chev"><Chevron size={9} /></span>
              </button>
              {(panel === "profile" || panel === "edit") && (
                <div className="header-dropdown profile-dropdown" role="region" aria-label="Profile menu">
                  {panel === "profile" ? <>
                    <div className="dropdown-heading"><strong>My Profile</strong><span>{role === "admin" ? "Admin" : "Student"}</span></div>
                    <p className="profile-summary">{profile.name}<small>{profile.email || "Email not set"}</small></p>
                    <button className="dropdown-action" type="button" onClick={() => setPanel("edit")}>Edit profile</button>
                    <button className="dropdown-action danger" type="button" onClick={() => { setPanel(null); onLogout(); }}>Log out</button>
                  </> : <form className="profile-form" onSubmit={saveProfile}>
                    <strong>Edit profile</strong>
                    <label>Full name<input required maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}/></label>
                    <label>Email<input type="email" maxLength={120} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })}/></label>

                    <div className="profile-actions"><button type="button" onClick={() => setPanel("profile")}>Cancel</button><button type="submit">Save changes</button></div>
                  </form>}
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="content" ref={contentRef}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
