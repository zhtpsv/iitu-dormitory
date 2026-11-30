import React, {
    useEffect,
    useState
  } from "react";
  
  import { api } from "../services/api.js";
  
  const applicationStatuses = [
    "All",
    "Not submitted",
    "Pending",
    "Under review",
    "Approved",
    "Rejected"
  ];
  
  const accommodationStatuses = [
    "All",
    "Assigned",
    "Not assigned"
  ];
  
  const statusColors = {
    Approved: {
      background: "#dcefe4",
      color: "#246e4d"
    },
    Assigned: {
      background: "#dcefe4",
      color: "#246e4d"
    },
    Pending: {
      background: "#fff1d6",
      color: "#925b08"
    },
    "Under review": {
      background: "#dbeafe",
      color: "#1d4ed8"
    },
    Rejected: {
      background: "#fee2e2",
      color: "#b91c1c"
    }
  };
  
  function StatusBadge({ status }) {
    return (
      <span
        className="workspace-status"
        style={
          statusColors[status] || {
            background: "#f1f3f2",
            color: "#647067"
          }
        }
      >
        {status}
      </span>
    );
  }
  
  function StudentDetails({ student, onClose }) {
    const fields = [
      ["Full name", student.fullName],
      ["IIN", student.iin],
      ["Email", student.email],
      ["Phone", student.phone],
      ["Student ID", student.studentId],
      ["Program", student.program],
      ["Course", student.course],
      ["Registration city", student.registrationCity],
      [
        "Registered",
        new Date(student.createdAt).toLocaleDateString()
      ]
    ];
  
    return (
      <section
        className="workspace-card workspace-wide"
        style={{ marginBottom: 24 }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12
          }}
        >
          <h2>Student information</h2>
  
          <button
            type="button"
            className="btn-soft"
            onClick={onClose}
          >
            Close
          </button>
        </div>
  
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            margin: "24px 0"
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "#dcefe4",
              color: "#246e4d",
              display: "grid",
              placeItems: "center",
              fontSize: 24,
              fontWeight: 700,
              flexShrink: 0
            }}
          >
            {student.fullName
              .split(" ")
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase()}
          </div>
  
          <div>
            <h2>{student.fullName}</h2>
            <p>{student.email}</p>
          </div>
        </div>
  
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16
          }}
        >
          {fields.map(([label, value]) => (
            <div
              key={label}
              style={{
                background: "#f5f8f6",
                padding: 16,
                borderRadius: 10,
                overflowWrap: "anywhere"
              }}
            >
              <small style={{ color: "#647067" }}>
                {label}
              </small>
  
              <p
                style={{
                  fontWeight: 600,
                  marginTop: 6
                }}
              >
                {value || "Not provided"}
              </p>
            </div>
          ))}
        </div>
  
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 24
          }}
        >
          <StatusBadge
            status={student.applicationStatus}
          />
  
          <StatusBadge
            status={student.accommodationStatus}
          />
        </div>
  
        <div
          style={{
            background: "#edf6f0",
            borderRadius: 12,
            padding: 20,
            marginTop: 24
          }}
        >
          <h3>Accommodation</h3>
  
          {student.room ? (
            <>
              <p>
                Student House No. {student.room.house}
              </p>
  
              <p>Room: {student.room.number}</p>
  
              <p>Floor: {student.room.floor}</p>
  
              <p>
                Monthly price:{" "}
                {Number(student.room.price)
                  .toLocaleString("en-US")} ₸
              </p>
            </>
          ) : (
            <p>No room assigned yet.</p>
          )}
        </div>
      </section>
    );
  }
  
  export default function Students() {
    const [students, setStudents] = useState([]);
  
    const [search, setSearch] = useState("");
  
    const [applicationFilter, setApplicationFilter] =
      useState("All");
  
    const [accommodationFilter, setAccommodationFilter] =
      useState("All");
  
    const [selectedId, setSelectedId] =
      useState(null);
  
    const [loading, setLoading] = useState(true);
  
    const [error, setError] = useState("");
  
    const loadStudents = async () => {
      setLoading(true);
      setError("");
  
      try {
        const data = await api("/students");
  
        setStudents(
          Array.isArray(data) ? data : []
        );
  
      } catch (err) {
        setError(err.message);
  
      } finally {
        setLoading(false);
      }
    };
  
    useEffect(() => {
      loadStudents();
    }, []);
  
    const selectedStudent = students.find(
      (student) => student.id === selectedId
    );
  
    const filteredStudents = students.filter(
      (student) => {
        const query = search.trim().toLowerCase();
  
        const matchesSearch = [
          student.fullName,
          student.iin,
          student.email,
          student.studentId,
          student.program,
          student.registrationCity
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query)
        );
  
        const matchesApplication =
          applicationFilter === "All" ||
          student.applicationStatus ===
            applicationFilter;
  
        const matchesAccommodation =
          accommodationFilter === "All" ||
          student.accommodationStatus ===
            accommodationFilter;
  
        return (
          matchesSearch &&
          matchesApplication &&
          matchesAccommodation
        );
      }
    );
  
    const statistics = [
      {
        label: "Total students",
        value: students.length
      },
      {
        label: "Approved applications",
        value: students.filter(
          (student) =>
            student.applicationStatus === "Approved"
        ).length
      },
      {
        label: "Accommodated students",
        value: students.filter(
          (student) =>
            student.accommodationStatus === "Assigned"
        ).length
      },
      {
        label: "Without accommodation",
        value: students.filter(
          (student) =>
            student.accommodationStatus ===
            "Not assigned"
        ).length
      }
    ];
  
    const cellStyle = {
      padding: "16px 12px",
      textAlign: "left",
      borderBottom: "1px solid #e5ebe7",
      verticalAlign: "middle"
    };
  
    const headerStyle = {
      ...cellStyle,
      background: "#f5f8f6",
      color: "#52645a",
      fontSize: 13,
      fontWeight: 600
    };
  
    return (
      <main className="workspace-page">
  
        <div className="workspace-hero">
          <div>
            <span className="workspace-kicker">
              ADMIN WORKSPACE
            </span>
  
            <h1>Students</h1>
  
            <p>
              Manage registered students, review
              applications and monitor dormitory
              accommodation.
            </p>
          </div>
        </div>
  
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 18,
            marginBottom: 24
          }}
        >
          {statistics.map((stat) => (
            <section
              className="workspace-card"
              key={stat.label}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#267453",
                  textTransform: "uppercase"
                }}
              >
                {stat.label}
              </span>
  
              <h2
                style={{
                  fontSize: 32,
                  marginTop: 12
                }}
              >
                {loading || error ? "—" : stat.value}
              </h2>
            </section>
          ))}
        </div>
  
        {error && (
          <div
            role="alert"
            style={{
              background: "#fee2e2",
              color: "#b91c1c",
              padding: 16,
              borderRadius: 10,
              marginBottom: 24
            }}
          >
            {error}
          </div>
        )}
  
        {selectedStudent && (
          <StudentDetails
            student={selectedStudent}
            onClose={() => setSelectedId(null)}
          />
        )}
  
        <section className="workspace-card workspace-wide">
  
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12
            }}
          >
            <h2>Registered students</h2>
  
            <button
              type="button"
              className="btn-soft"
              onClick={loadStudents}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
  
          <div
            className="complaint-form"
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 16,
              marginTop: 24,
              marginBottom: 24
            }}
          >
            <label>
              Search students
  
              <input
                type="search"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Name, IIN, email..."
              />
            </label>
  
            <label>
              Application status
  
              <select
                value={applicationFilter}
                onChange={(e) =>
                  setApplicationFilter(e.target.value)
                }
              >
                {applicationStatuses.map((status) => (
                  <option key={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
  
            <label>
              Accommodation
  
              <select
                value={accommodationFilter}
                onChange={(e) =>
                  setAccommodationFilter(e.target.value)
                }
              >
                {accommodationStatuses.map((status) => (
                  <option key={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>
  
          {!loading && !error && (
            <p
              style={{
                fontSize: 13,
                color: "#647067",
                marginBottom: 16
              }}
            >
              Showing {filteredStudents.length} of{" "}
              {students.length} students
            </p>
          )}
  
          {loading ? (
            <p>Loading students...</p>
  
          ) : error ? (
            <p>Unable to load students.</p>
  
          ) : filteredStudents.length === 0 ? (
            <p>No students found.</p>
  
          ) : (
            <div style={{ overflowX: "auto" }}>
  
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 14,
                  minWidth: 850
                }}
              >
                <thead>
                  <tr>
                    <th style={headerStyle}>
                      Student
                    </th>
  
                    <th style={headerStyle}>
                      Program
                    </th>
  
                    <th style={headerStyle}>
                      Course
                    </th>
  
                    <th style={headerStyle}>
                      Application
                    </th>
  
                    <th style={headerStyle}>
                      Accommodation
                    </th>
  
                    <th style={headerStyle}>
                      Room
                    </th>
  
                    <th style={headerStyle}>
                      Actions
                    </th>
                  </tr>
                </thead>
  
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
  
                      <td style={cellStyle}>
                        <strong>
                          {student.fullName}
                        </strong>
  
                        <div
                          style={{
                            color: "#647067",
                            fontSize: 12,
                            marginTop: 5
                          }}
                        >
                          {student.email}
                        </div>
  
                        <div
                          style={{
                            color: "#647067",
                            fontSize: 12,
                            marginTop: 4
                          }}
                        >
                          IIN: ••••••••
                          {student.iin?.slice(-4)}
                        </div>
                      </td>
  
                      <td style={cellStyle}>
                        {student.program || "—"}
                      </td>
  
                      <td style={cellStyle}>
                        {student.course || "—"}
                      </td>
  
                      <td style={cellStyle}>
                        <StatusBadge
                          status={
                            student.applicationStatus
                          }
                        />
                      </td>
  
                      <td style={cellStyle}>
                        <StatusBadge
                          status={
                            student.accommodationStatus
                          }
                        />
                      </td>
  
                      <td style={cellStyle}>
                        {student.room
                          ? `House ${student.room.house}, Room ${student.room.number}`
                          : "—"}
                      </td>
  
                      <td style={cellStyle}>
                        <button
                          type="button"
                          className="btn-soft"
                          onClick={() => {
                            setSelectedId(student.id);
  
                            window.scrollTo({
                              top: 0,
                              behavior: "smooth"
                            });
                          }}
                        >
                          View details
                        </button>
                      </td>
  
                    </tr>
                  ))}
                </tbody>
              </table>
  
            </div>
          )}
  
        </section>
  
      </main>
    );
  }