import React, { useState, useEffect } from "react";

import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { api } from "./services/api.js";

import Layout from "./components/Layout.jsx";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import ApplicationsAdmin from "./pages/ApplicationsAdmin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import Rooms from "./pages/Rooms.jsx";
import Team from "./pages/Team.jsx";
import AddMember from "./pages/AddMember.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import AIAgent from "./pages/AIAgent.jsx";
import Payments from "./pages/Payments.jsx";
import Complaints from "./pages/Complaints.jsx";
import DormitoryApplication from "./pages/DormitoryApplication.jsx";
import Students from "./pages/Students.jsx";
import Messages from "./pages/Messages.jsx";
import Notifications from "./pages/Notifications.jsx";

export const INITIAL_TEAM = [
  {
    id: 1,
    name: "Adil",
    role: "Admin",
    email: "adil@gmail.com",
    color: "#2f7d4f",
  },
  {
    id: 2,
    name: "Nurbek",
    role: "Admin",
    email: "nurbek@gmail.com",
    color: "#3b6ea5",
  },
  {
    id: 3,
    name: "Nika",
    role: "Admin",
    email: "nail@gmail.com",
    color: "#c0577a",
  },
  {
    id: 4,
    name: "Igor",
    role: "Admin",
    email: "igor@gmail.com",
    color: "#7a6a58",
  },
  {
    id: 5,
    name: "Anel",
    role: "Admin",
    email: "anny@gmail.com",
    color: "#8a7f9c",
  },
  {
    id: 6,
    name: "Aneltwo",
    role: "Admin",
    email: "anel@gmail.com",
    color: "#a0643c",
  },
  {
    id: 7,
    name: "Zhansaya",
    role: "Admin",
    email: "who@gmail.com",
    color: "#2c5b6e",
  },
  {
    id: 8,
    name: "Damirlan",
    role: "Admin",
    email: "what@gmail.com",
    color: "#b4566d",
  },
];

function Protected({ authed, children }) {
  const loc = useLocation();

  if (!authed) {
    return (
      <Navigate
        to="/login"
        state={{ from: loc }}
        replace
      />
    );
  }

  return children;
}

function clearSession() {
  localStorage.removeItem("iitu_token");
  localStorage.removeItem("iitu_user");
  localStorage.removeItem("iitu_role");
  localStorage.removeItem("iitu_auth");
}

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState(INITIAL_TEAM);

  const login = (data) => {
    const { token, user } = data;

    if (
      typeof token !== "string" ||
      !token ||
      !user ||
      !["student", "admin"].includes(user.role)
    ) {
      throw new Error("Invalid authentication response");
    }

    const nextRole = user.role;

    localStorage.setItem("iitu_token", token);

    localStorage.setItem(
      "iitu_user",
      JSON.stringify(user)
    );

    localStorage.setItem("iitu_role", nextRole);
    localStorage.setItem("iitu_auth", "1");

    setRole(nextRole);
    setAuthed(true);
  };

  const logout = () => {
    clearSession();

    setRole("student");
    setAuthed(false);
  };

  useEffect(() => {
    let cancelled = false;

    const checkAuth = async () => {
      const token = localStorage.getItem("iitu_token");

      if (!token) {
        clearSession();

        if (!cancelled) {
          setLoading(false);
        }

        return;
      }

      try {
        const user = await api("/auth/me");

        if (!cancelled) {
          login({ token, user });
        }

      } catch (error) {
        if (!cancelled) {
          logout();
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    checkAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Loading...
      </div>
    );
  }

  return (
    <Routes>

      <Route
        path="/register"
        element={
          authed ? (
            <Navigate to="/" replace />
          ) : (
            <Register onDone={login} />
          )
        }
      />

      <Route
        path="/login"
        element={
          authed ? (
            <Navigate to="/" replace />
          ) : (
            <Login onDone={login} />
          )
        }
      />

      <Route
        element={
          <Protected authed={authed}>
            <Layout
              onLogout={logout}
              role={role}
            />
          </Protected>
        }
      >

        <Route
          path="/"
          element={
            role === "admin" ? (
              <Dashboard />
            ) : (
              <StudentDashboard />
            )
          }
        />

        <Route
          path="/admin"
          element={
            role === "admin" ? (
              <AdminDashboard />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/rooms"
          element={<Rooms role={role} />}
        />

        <Route
          path="/apply"
          element={
            role === "student" ? (
              <DormitoryApplication />
            ) : (
              <Navigate
                to="/applications"
                replace
              />
            )
          }
        />

        <Route
          path="/applications"
          element={
            role === "admin" ? (
              <ApplicationsAdmin />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/ai-agent"
          element={<AIAgent />}
        />

        <Route
          path="/payments"
          element={<Payments />}
        />

        <Route
          path="/messages"
          element={
            <Messages />
          }
        />

        <Route
          path="/notifications"
          element={<Notifications />}
        />

        <Route
          path="/complaints"
          element={<Complaints role={role} />}
        />

        <Route
          path="/students"
          element={
            role === "admin" ? (
              <Students />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/team"
          element={
            role === "admin" ? (
              <Team team={team} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/team/new"
          element={
            role === "admin" ? (
              <AddMember
                onAdd={(member) =>
                  setTeam((previous) => [
                    ...previous,
                    member,
                  ])
                }
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/settings"
          element={
            <Placeholder title="Settings" />
          }
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}