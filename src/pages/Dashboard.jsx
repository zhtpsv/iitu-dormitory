import React, {
  useEffect,
  useState
} from "react";

import { Link } from "react-router-dom";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Pie,
  PieChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend
} from "recharts";

import { api } from "../services/api.js";

const COLORS = [
  "#e5b65c",
  "#719bba",
  "#267453",
  "#d47777"
];

const gridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 18,
  marginBottom: 24
};

function StatCard({ label, value }) {
  return (
    <div className="workspace-card">
      <span
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: "#267453",
          textTransform: "uppercase"
        }}
      >
        {label}
      </span>

      <h2
        style={{
          fontSize: 30,
          marginTop: 12
        }}
      >
        {value}
      </h2>
    </div>
  );
}

function StatusChart({ title, data }) {
  const total = data.reduce(
    (sum, item) => sum + item.value,
    0
  );

  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
      </div>

      {total === 0 ? (
        <p>No data available yet.</p>
      ) : (
        <div style={{ height: 260 }}>
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={2}
              >
                {data.map((item, index) => (
                  <Cell
                    key={item.name}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    let busy = false;

    const load = async () => {
      if (busy) return;

      busy = true;

      try {
        const result = await api("/dashboard/admin");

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

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refresh]);

  const stats = data?.statistics;

  const cards = stats ? [
    ["Total students", stats.totalStudents],
    ["Total applications", stats.totalApplications],
    ["Pending review", stats.pendingApplications],
    ["Approved applications", stats.approvedApplications],
    ["Total rooms", stats.totalRooms],
    ["Occupied beds", stats.occupiedBeds],
    ["Available beds", stats.availableBeds],
    ["Total complaints", stats.totalComplaints],
    ["Open complaints", stats.openComplaints],
    ["Resolved complaints", stats.resolvedComplaints]
  ] : [];

  return (
    <div className="workspace-page">

      <div className="workspace-hero">
        <div>
          <span className="workspace-kicker">
            ADMIN WORKSPACE
          </span>

          <h1>Dashboard Overview</h1>

          <p>
            Monitor dormitory occupancy,
            student applications and complaints.
          </p>
        </div>

        <button
          className="btn-soft"
          onClick={() => setRefresh(v => v + 1)}
        >
          Refresh statistics
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {error}
        </p>
      )}

      {loading && <p>Loading statistics...</p>}

      {stats && (
        <>
          <div style={gridStyle}>
            {cards.map(([label, value]) => (
              <StatCard
                key={label}
                label={label}
                value={value}
              />
            ))}
          </div>

          <section className="workspace-card workspace-wide">

            <h2>Dormitory occupancy</h2>

            <p>
              {stats.occupiedBeds} of {stats.totalBeds}
              {" "}beds occupied
            </p>

            <div
              style={{
                height: 14,
                background: "#e4ebe6",
                borderRadius: 20,
                overflow: "hidden",
                margin: "20px 0"
              }}
            >
              <div
                style={{
                  width: `${stats.occupancyRate}%`,
                  height: "100%",
                  background: "#267453",
                  borderRadius: 20
                }}
              />
            </div>

            <strong>
              {stats.occupancyRate}% occupancy
            </strong>

          </section>

          <section className="card">

            <div className="card-head">
              <h2>Monthly activity</h2>
              <span>Last 6 months</span>
            </div>

            <div style={{ height: 300 }}>
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart data={data.monthlyActivity}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="month" />

                  <YAxis allowDecimals={false} />

                  <Tooltip />
                  <Legend />

                  <Area
                    type="monotone"
                    dataKey="students"
                    name="New students"
                    stroke="#267453"
                    fill="#dcefe4"
                  />

                  <Area
                    type="monotone"
                    dataKey="applications"
                    name="Applications"
                    stroke="#4379ee"
                    fill="#dce7ff"
                  />

                  <Area
                    type="monotone"
                    dataKey="complaints"
                    name="Complaints"
                    stroke="#d5a34e"
                    fill="#fff1d6"
                  />

                </AreaChart>
              </ResponsiveContainer>
            </div>

          </section>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20
            }}
          >
            <StatusChart
              title="Application statistics"
              data={data.applicationStatuses}
            />

            <StatusChart
              title="Complaint statistics"
              data={data.complaintStatuses}
            />
          </div>

          <section className="card">

            <div className="card-head">
              <h2>Occupancy by student house</h2>
            </div>

            <div style={{ height: 280 }}>
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart data={data.houses}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />

                  <Tooltip />
                  <Legend />

                  <Bar
                    dataKey="occupied"
                    name="Occupied beds"
                    stackId="beds"
                    fill="#267453"
                  />

                  <Bar
                    dataKey="available"
                    name="Available beds"
                    stackId="beds"
                    fill="#cde5d6"
                  />

                </BarChart>
              </ResponsiveContainer>
            </div>

          </section>

          <section className="workspace-card workspace-wide">

            <div className="card-head">
              <h2>Recent applications</h2>
              <Link to="/applications">View all →</Link>
            </div>

            {data.recentApplications.length ? (
              <div className="workspace-table-wrap">
                <table className="workspace-table">

                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recentApplications.map(a => (
                      <tr key={a._id}>
                        <td>{a.fullName}</td>
                        <td>{a.category}</td>

                        <td>
                          <span className="workspace-status">
                            {a.status}
                          </span>
                        </td>

                        <td>
                          {new Date(a.createdAt)
                            .toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            ) : (
              <p>No applications yet.</p>
            )}

          </section>

          <section className="workspace-card workspace-wide">

            <div className="card-head">
              <h2>Recent complaints</h2>
              <Link to="/complaints">View all →</Link>
            </div>

            {data.recentComplaints.length ? (
              <div className="workspace-table-wrap">

                <table className="workspace-table">

                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.recentComplaints.map(c => (
                      <tr key={c._id}>
                        <td>{c.author}</td>
                        <td>{c.subject}</td>

                        <td>
                          <span className="workspace-status">
                            {c.status}
                          </span>
                        </td>

                        <td>
                          {new Date(c.createdAt)
                            .toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>
            ) : (
              <p>No complaints yet.</p>
            )}

          </section>

        </>
      )}

    </div>
  );
}