
import React, { useEffect, useState } from "react";
import { Chevron, HeartFill } from "../components/Icons.jsx";
import { api } from "../services/api.js";

const houses = [
  {
    id: 1,
    title: "Student House No. 1",
    grad: ["#d9c9a0", "#6b5a3a"]
  },
  {
    id: 2,
    title: "Student House No. 2",
    grad: ["#a8c9b5", "#7a5236"]
  },
  {
    id: 3,
    title: "Student House No. 3",
    grad: ["#d7dde3", "#5a4a40"]
  }
];

const banners = [
  "Find your new home",
  "Explore available rooms",
  "IITU Student Accommodation"
];

const emptyForm = {
  house: 1,
  number: "",
  floor: 1,
  capacity: 2,
  price: 30000
};

const buttonStyle = {
  padding: "10px 16px",
  margin: "4px",
  cursor: "pointer"
};

export default function Rooms({ role = "student" }) {
  const isAdmin = role === "admin";

  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [fav, setFav] = useState({});
  const [slide, setSlide] = useState(0);
  const [house, setHouse] = useState(1);

  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reload = async () => {
    setLoading(true);

    try {
      const data = await api("/rooms");
      setRooms(data);

      if (isAdmin) {
        setStudents(await api("/rooms/eligible"));
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, [role]);

  const run = async (action, message) => {
    if (busy) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await action();
      setSuccess(message);
      await reload();

    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const update = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value
    }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      house
    });
    setShowForm(true);
  };

  const openEdit = room => {
    setEditing(room.id);

    setForm({
      house: room.house,
      number: room.number,
      floor: room.floor,
      capacity: room.capacity,
      price: room.price
    });

    setShowForm(true);
  };

  const saveRoom = e => {
    e.preventDefault();

    run(async () => {
      await api(
        editing ? `/rooms/${editing}` : "/rooms",
        {
          method: editing ? "PATCH" : "POST",
          body: form
        }
      );

      setHouse(Number(form.house));
      setShowForm(false);
      setEditing(null);

    }, editing ? "Room updated" : "Room created");
  };

  const assign = roomId => {
    const studentId = selected[roomId];

    if (!studentId) {
      setError("Select a student");
      return;
    }

    run(async () => {
      await api(`/rooms/${roomId}/assign`, {
        method: "POST",
        body: { studentId }
      });

      setSelected(previous => ({
        ...previous,
        [roomId]: ""
      }));

    }, "Student assigned successfully");
  };

  const removeStudent = (roomId, studentId) => {
    if (!window.confirm("Remove this student from the room?")) {
      return;
    }

    run(
      () => api(
        `/rooms/${roomId}/residents/${studentId}`,
        { method: "DELETE" }
      ),
      "Student removed"
    );
  };

  const deleteRoom = roomId => {
    if (!window.confirm("Delete this room?")) return;

    run(
      () => api(`/rooms/${roomId}`, {
        method: "DELETE"
      }),
      "Room deleted"
    );
  };

  const go = direction => {
    setSlide(previous =>
      (previous + direction + banners.length) %
      banners.length
    );
  };

  const visibleRooms = rooms.filter(
    room => room.house === house
  );

  const myRoom = rooms.find(room => room.myRoom);

  const totalCapacity = rooms.reduce(
    (sum, room) => sum + room.capacity, 0
  );

  const totalOccupied = rooms.reduce(
    (sum, room) => sum + room.occupied, 0
  );

  const totalAvailable = totalCapacity - totalOccupied;

  return (
    <>
      <div className="hero" style={{ marginTop: 40 }}>
        <button
          className="arrow l"
          onClick={() => go(-1)}
          aria-label="Previous banner"
        >
          <Chevron dir="left" />
        </button>

        <small>IITU Dormitory</small>
        <h2>{banners[slide]}</h2>

        <button
          className="arrow r"
          onClick={() => go(1)}
          aria-label="Next banner"
        >
          <Chevron dir="right" />
        </button>
      </div>

      <div className="rooms">
        {houses.map(h => {
          const list = rooms.filter(
            room => room.house === h.id
          );

          const available = list.reduce(
            (sum, room) => sum + room.available, 0
          );

          return (
            <div className="room" key={h.id}>
              <div
                className="photo"
                style={{
                  background: `linear-gradient(
                    160deg,
                    ${h.grad[0]},
                    ${h.grad[1]}
                  )`
                }}
              />

              <div className="body">
                <h3>{h.title}</h3>

                <button
                  className={`heart ${fav[h.id] ? "on" : ""}`}
                  onClick={() =>
                    setFav(previous => ({
                      ...previous,
                      [h.id]: !previous[h.id]
                    }))
                  }
                  aria-label="Favorite"
                >
                  <HeartFill />
                </button>

                <div className="price">
                  {available} available beds
                </div>

                <p>{list.length} rooms</p>

                <button
                  className="btn-soft"
                  onClick={() => setHouse(h.id)}
                  style={{
                    ...buttonStyle,
                    background:
                      house === h.id ? "#246f51" : undefined,
                    color:
                      house === h.id ? "#fff" : undefined
                  }}
                >
                  View rooms
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="workspace-page">

        <div className="workspace-cards">

          <div className="workspace-card">
            <span>TOTAL ROOMS</span>
            <h2>{rooms.length}</h2>
          </div>

          <div className="workspace-card">
            <span>OCCUPIED BEDS</span>
            <h2>{totalOccupied}</h2>
          </div>

          <div className="workspace-card">
            <span>AVAILABLE BEDS</span>
            <h2>{totalAvailable}</h2>
          </div>

        </div>

        {!isAdmin && (
          <div className="workspace-card workspace-wide">
            <h2>My accommodation</h2>

            {myRoom ? (
              <>
                <p>Student House No. {myRoom.house}</p>
                <p>Room: {myRoom.number}</p>
                <p>Floor: {myRoom.floor}</p>
                <p>
                  Monthly price:{" "}
                  {myRoom.price.toLocaleString()} ₸
                </p>

                <span
                  className="workspace-status"
                  style={{
                    background: "#e2f4e8",
                    color: "#246f51"
                  }}
                >
                  Assigned
                </span>
              </>
            ) : (
              <p>You have not been assigned a room yet.</p>
            )}
          </div>
        )}

        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <p
            role="status"
            style={{ color: "#246f51", padding: 12 }}
          >
            {success}
          </p>
        )}

        <div className="workspace-card workspace-wide">

          <h2>Student House No. {house}</h2>

          <button
            className="btn-soft"
            style={buttonStyle}
            onClick={reload}
            disabled={loading || busy}
          >
            Refresh
          </button>

          {isAdmin && (
            <button
              className="workspace-primary"
              style={buttonStyle}
              onClick={openCreate}
              disabled={busy}
            >
              + Add room
            </button>
          )}

          {showForm && isAdmin && (
            <form
              onSubmit={saveRoom}
              style={{
                padding: 20,
                margin: "20px 0",
                background: "#f3f7f5",
                borderRadius: 12
              }}
            >
              <h2>
                {editing ? "Edit room" : "Create room"}
              </h2>

              <div className="field">
                <label>Student House</label>

                <select
                  value={form.house}
                  onChange={e =>
                    update("house", Number(e.target.value))
                  }
                >
                  {houses.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Room number</label>
                <input
                  value={form.number}
                  onChange={e =>
                    update("number", e.target.value)
                  }
                  required
                />
              </div>

              <div className="field">
                <label>Floor</label>
                <input
                  type="number"
                  min="1"
                  value={form.floor}
                  onChange={e =>
                    update("floor", e.target.value)
                  }
                  required
                />
              </div>

              <div className="field">
                <label>Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={form.capacity}
                  onChange={e =>
                    update("capacity", e.target.value)
                  }
                  required
                />
              </div>

              <div className="field">
                <label>Monthly price (KZT)</label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={e =>
                    update("price", e.target.value)
                  }
                  required
                />
              </div>

              <button
                className="workspace-primary"
                style={buttonStyle}
                type="submit"
                disabled={busy}
              >
                {busy ? "Saving..." : "Save room"}
              </button>

              <button
                className="btn-soft"
                style={buttonStyle}
                type="button"
                onClick={() => setShowForm(false)}
                disabled={busy}
              >
                Cancel
              </button>

            </form>
          )}

          {loading ? (
            <p>Loading rooms...</p>
          ) : visibleRooms.length === 0 ? (
            <p>No rooms available in this student house.</p>
          ) : (
            <div className="workspace-table-wrap">
              <table className="workspace-table">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Floor</th>
                    <th>Capacity</th>
                    <th>Occupied</th>
                    <th>Available</th>
                    <th>Monthly price</th>
                    <th>Status</th>
                    {isAdmin && <th>Actions</th>}
                  </tr>
                </thead>

                <tbody>
                  {visibleRooms.map(room => (
                    <tr key={room.id}>
                      <td>{room.number}</td>
                      <td>{room.floor}</td>
                      <td>{room.capacity}</td>
                      <td>{room.occupied}</td>
                      <td>{room.available}</td>
                      <td>
                        {room.price.toLocaleString()} ₸
                      </td>

                      <td>
                        <span
                          className="workspace-status"
                          style={{
                            background:
                              room.available > 0
                                ? "#e2f4e8"
                                : "#fce4e4",
                            color:
                              room.available > 0
                                ? "#246f51"
                                : "#b33a3a"
                          }}
                        >
                          {room.available > 0
                            ? "Available"
                            : "Full"}
                        </span>
                      </td>

                      {isAdmin && (
                        <td>
                          <button
                            className="btn-soft"
                            onClick={() => openEdit(room)}
                            disabled={busy}
                          >
                            Edit
                          </button>

                          <button
                            className="btn-soft"
                            onClick={() => deleteRoom(room.id)}
                            disabled={busy || room.occupied > 0}
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="workspace-card workspace-wide">

            <h2>Student assignment</h2>

            {visibleRooms.map(room => (
              <div
                key={room.id}
                style={{
                  padding: "20px 0",
                  borderBottom: "1px solid #dce8e0"
                }}
              >
                <h3>Room {room.number}</h3>

                <p>
                  {room.occupied} / {room.capacity} occupied
                </p>

                {room.residents?.map(student => (
                  <div
                    key={student._id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 0"
                    }}
                  >
                    <span>{student.fullName}</span>

                    <button
                      className="btn-soft"
                      disabled={busy}
                      onClick={() =>
                        removeStudent(room.id, student._id)
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {room.available > 0 && (
                  <div className="field">
                    <label>Approved students</label>

                    <select
                      value={selected[room.id] || ""}
                      onChange={e =>
                        setSelected(previous => ({
                          ...previous,
                          [room.id]: e.target.value
                        }))
                      }
                    >
                      <option value="">
                        Select student
                      </option>

                      {students.map(student => (
                        <option
                          key={student.id}
                          value={student.id}
                        >
                          {student.fullName} — {student.studentId}
                        </option>
                      ))}
                    </select>

                    <button
                      className="workspace-primary"
                      style={buttonStyle}
                      onClick={() => assign(room.id)}
                      disabled={busy || !selected[room.id]}
                    >
                      Assign student
                    </button>
                  </div>
                )}
              </div>
            ))}

            {!visibleRooms.length && (
              <p>Create a room to assign students.</p>
            )}

          </div>
        )}
      </div>
    </>
  );
}

