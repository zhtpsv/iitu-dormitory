import React, {
  useEffect,
  useState
} from "react";

import { api } from "../services/api.js";

const categories = [
  "Cleaning",
  "Maintenance",
  "Internet",
  "Noise",
  "Security",
  "Other"
];

const statuses = [
  "Pending",
  "In Progress",
  "Resolved",
  "Rejected"
];

const statusColors = {
  Pending: {
    background: "#fff1d6",
    color: "#925b08"
  },

  "In Progress": {
    background: "#dbeafe",
    color: "#1d4ed8"
  },

  Resolved: {
    background: "#dcefe4",
    color: "#246e4d"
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
      style={statusColors[status] || {}}
    >
      {status}
    </span>
  );
}

function ComplaintItem({
  item,
  role,
  onUpdate
}) {
  const [status, setStatus] = useState(
    item.status
  );

  const [response, setResponse] = useState(
    item.adminResponse || ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setStatus(item.status);
    setResponse(item.adminResponse || "");
  }, [item.status, item.adminResponse]);

  const save = async () => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await onUpdate(item.id, {
        status,
        adminResponse: response
      });

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="complaint-item">

      <div className="complaint-item-head">
        <strong>{item.subject}</strong>

        <StatusBadge status={item.status} />
      </div>

      <div
        style={{
          marginTop: 10,
          fontSize: 13,
          fontWeight: 600,
          color: "#267453"
        }}
      >
        {item.category}
      </div>

      <p style={{ whiteSpace: "pre-wrap" }}>
        {item.description}
      </p>

      <small>
        {role === "admin" &&
          `${item.author} · ${item.email} · `}

        {new Date(
          item.createdAt
        ).toLocaleString()}
      </small>

      {role === "student" &&
        item.adminResponse && (
          <div
            style={{
              marginTop: 18,
              padding: 16,
              background: "#edf6f0",
              borderRadius: 10
            }}
          >
            <strong>
              Administrator response
            </strong>

            <p
              style={{
                whiteSpace: "pre-wrap"
              }}
            >
              {item.adminResponse}
            </p>
          </div>
        )}

      {role === "admin" && (
        <div
          className="complaint-form"
          style={{ marginTop: 20 }}
        >

          <label>
            Status

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value)
              }
              disabled={saving}
            >
              {statuses.map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            Administrator response

            <textarea
              rows={4}
              maxLength={2000}
              value={response}
              onChange={(e) =>
                setResponse(e.target.value)
              }
              placeholder="Write a response to the student"
              disabled={saving}
            />
          </label>

          {error && (
            <p
              role="alert"
              style={{ color: "#b91c1c" }}
            >
              {error}
            </p>
          )}

          <button
            type="button"
            className="feature-btn"
            onClick={save}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : "Save changes"}
          </button>
        </div>
      )}
    </article>
  );
}

export default function Complaints({
  role = "student"
}) {
  const [items, setItems] = useState([]);

  const [category, setCategory] =
    useState("Maintenance");

  const [subject, setSubject] = useState("");

  const [description, setDescription] =
    useState("");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [statusFilter, setStatusFilter] =
    useState("All");

  const [categoryFilter, setCategoryFilter] =
    useState("All");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const path =
        role === "admin"
          ? "/complaints"
          : "/complaints/my";

      const data = await api(path);

      setItems(
        Array.isArray(data) ? data : []
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setItems([]);
    setNotice("");
    load();
  }, [role]);

  const submit = async (event) => {
    event.preventDefault();

    if (
      submitting ||
      !subject.trim() ||
      !description.trim()
    ) {
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const complaint = await api(
        "/complaints",
        {
          method: "POST",
          body: {
            category,
            subject: subject.trim(),
            description: description.trim()
          }
        }
      );

      setItems((previous) => [
        complaint,
        ...previous
      ]);

      setSubject("");
      setDescription("");
      setCategory("Maintenance");

      setNotice(
        "Complaint submitted successfully."
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setSubmitting(false);
    }
  };

  const update = async (id, changes) => {
    const updated = await api(
      `/complaints/${id}`,
      {
        method: "PATCH",
        body: changes
      }
    );

    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? updated : item
      )
    );
  };

  const filteredItems = items.filter(
    (item) => {
      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" ||
        item.category === categoryFilter;

      return (
        matchesStatus &&
        matchesCategory
      );
    }
  );

  const statistics = [
    {
      label: "Total complaints",
      value: items.length
    },

    {
      label: "Pending",
      value: items.filter(
        (item) => item.status === "Pending"
      ).length
    },

    {
      label: "In progress",
      value: items.filter(
        (item) =>
          item.status === "In Progress"
      ).length
    },

    {
      label: "Resolved",
      value: items.filter(
        (item) => item.status === "Resolved"
      ).length
    }
  ];

  return (
    <main className="workspace-page">

      <div className="workspace-hero">
        <div>
          <span className="workspace-kicker">
            {role === "admin"
              ? "ADMIN WORKSPACE"
              : "DORMITORY SERVICES"}
          </span>

          <h1>Complaints</h1>

          <p>
            {role === "student"
              ? "Tell the dormitory team about an issue and track its status."
              : "Review and manage student complaints."}
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(160px, 1fr))",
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

            <h2 style={{ marginTop: 12 }}>
              {stat.value}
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
            marginBottom: 20
          }}
        >
          {error}
        </div>
      )}

      {role === "student" && (
        <section className="workspace-card complaint-form-card">

          <h2>Submit a complaint</h2>

          <form
            onSubmit={submit}
            className="complaint-form"
          >

            <label>
              Category

              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value)
                }
              >
                {categories.map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subject

              <input
                maxLength={100}
                required
                value={subject}
                onChange={(e) =>
                  setSubject(e.target.value)
                }
                placeholder="e.g. Room maintenance"
              />
            </label>

            <label>
              Description

              <textarea
                rows={5}
                maxLength={2000}
                required
                value={description}
                onChange={(e) =>
                  setDescription(e.target.value)
                }
                placeholder="Describe the issue"
              />
            </label>

            <button
              type="submit"
              className="feature-btn"
              disabled={
                submitting ||
                !subject.trim() ||
                !description.trim()
              }
            >
              {submitting
                ? "Submitting..."
                : "Submit complaint"}
            </button>

            {notice && (
              <div
                role="status"
                style={{
                  background: "#dcefe4",
                  color: "#246e4d",
                  padding: 15,
                  borderRadius: 10
                }}
              >
                {notice}
              </div>
            )}

          </form>
        </section>
      )}

      <section className="workspace-card workspace-wide">

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12
          }}
        >
          <h2>
            {role === "admin"
              ? "Student complaints"
              : "Submitted complaints"}
          </h2>

          <button
            type="button"
            className="btn-soft"
            onClick={load}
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
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginTop: 18,
            marginBottom: 24
          }}
        >
          <label>
            Filter by status

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value)
              }
            >
              <option>All</option>

              {statuses.map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            Filter by category

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value)
              }
            >
              <option>All</option>

              {categories.map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <p>Loading complaints...</p>
        ) : error && items.length === 0 ? (
          <p>Unable to load complaints.</p>
        ) : filteredItems.length === 0 ? (
          <p>No complaints found.</p>
        ) : (
          <div className="complaint-list">

            {filteredItems.map((item) => (
              <ComplaintItem
                key={item.id}
                item={item}
                role={role}
                onUpdate={update}
              />
            ))}

          </div>
        )}

      </section>

    </main>
  );
}