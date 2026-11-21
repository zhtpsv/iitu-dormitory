
import React, { useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation
} from "react-router-dom";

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
export const INITIAL_TEAM = [
  { id: 1, name: "Adil", role: "Admin", email: "adil@gmail.com", color: "#2f7d4f" },
  { id: 2, name: "Nurbek", role: "Admin", email: "nurbek@gmail.com", color: "#3b6ea5" },
  { id: 3, name: "Nika", role: "Admin", email: "nail@gmail.com", color: "#c0577a" },
  { id: 4, name: "Igor", role: "Admin", email: "igor@gmail.com", color: "#7a6a58" },
  { id: 5, name: "Anel", role: "Admin", email: "anny@gmail.com", color: "#8a7f9c" },
  { id: 6, name: "Aneltwo", role: "Admin", email: "anel@gmail.com", color: "#a0643c" },
  { id: 7, name: "Zhansaya", role: "Admin", email: "who@gmail.com", color: "#2c5b6e" },
  { id: 8, name: "Damirlan", role: "Admin", email: "what@gmail.com", color: "#b4566d" }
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

export default function App() {
  const [authed, setAuthed] = useState(
    () => localStorage.getItem("iitu_auth") === "1"
  );

  const [role, setRole] = useState(() => localStorage.getItem("iitu_role") === "admin" ? "admin" : "student");
  const [team, setTeam] = useState(INITIAL_TEAM);

  const login = (selectedRole = "student") => {
    const nextRole = selectedRole === "admin" ? "admin" : "student";
    localStorage.setItem("iitu_role", nextRole);
    setRole(nextRole);
    localStorage.setItem("iitu_auth", "1");
    setAuthed(true);
  };

  const logout = () => {
    localStorage.removeItem("iitu_auth");
    setAuthed(false);
  };

  return (
    <Routes>
      <Route
        path="/register"
        element={<Register onDone={login} />}
      />
      <Route
        path="/login"
        element={<Login onDone={login} />}
      />

      <Route
        element={
          <Protected authed={authed}>
            <Layout onLogout={logout} role={role} />
          </Protected>
        }
      >
        <Route path="/" element={role === "admin" ? <Dashboard /> : <StudentDashboard />} />

        <Route
          path="/admin"
          element={role === "admin" ? <AdminDashboard /> : <Navigate to="/" replace />}
        />

        <Route path="/rooms" element={<Rooms role={role} />} />
        <Route path="/apply" element={role === "student" ? <DormitoryApplication /> : <Navigate to="/applications" replace />} />
        <Route path="/applications" element={role === "admin" ? <ApplicationsAdmin /> : <Navigate to="/" replace />} />
        <Route path="/ai-agent" element={<AIAgent />} />
        <Route path="/payments" element={<Payments />} />

        <Route
          path="/messages"
          element={<Placeholder title="Messages" />}
        />

        <Route
          path="/complaints"
          element={<Complaints role={role} />}
        />

        <Route
          path="/students"
          element={role === "admin" ? <Placeholder title="Students" /> : <Navigate to="/" replace />}
        />

        <Route
          path="/team"
          element={role === "admin" ? <Team team={team} /> : <Navigate to="/" replace />}
        />

        <Route
          path="/team/new"
          element={role === "admin" ?
            <AddMember
              onAdd={(member) =>
                setTeam((previous) => [
                  ...previous,
                  member
                ])
              }
            /> : <Navigate to="/" replace />}
        />

        <Route
          path="/settings"
          element={<Placeholder title="Settings" />}
        />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
