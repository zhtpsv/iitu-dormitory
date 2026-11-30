import React, {
    useEffect,
    useState,
    useRef
  } from "react";
  
  import { api } from "../services/api.js";
  
  export default function Messages() {
    const [contacts, setContacts] = useState([]);
    const [selected, setSelected] = useState("");
    const [messages, setMessages] = useState([]);
    const [search, setSearch] = useState("");
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);
  
    const bottomRef = useRef(null);
  
    const loadContacts = async () => {
      const data = await api("/messages/contacts");
      setContacts(data);
    };
  
    useEffect(() => {
      let active = true;
  
      const load = async () => {
        try {
          const data = await api("/messages/contacts");
  
          if (active) {
            setContacts(data);
            setLoading(false);
          }
        } catch (err) {
          if (active) {
            setError(err.message);
            setLoading(false);
          }
        }
      };
  
      load();
  
      const timer = setInterval(load, 5000);
  
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, []);
  
    useEffect(() => {
      if (!selected) return;
  
      let active = true;
      let busy = false;
  
      setMessages([]);
  
      const load = async () => {
        if (busy) return;
  
        busy = true;
  
        try {
          const data = await api(
            `/messages/${selected}`
          );
  
          if (!active) return;
  
          setMessages(data);
          setError("");
  
          if (document.visibilityState === "visible") {
            await api(
              `/messages/${selected}/read`,
              { method: "PATCH" }
            );
  
            if (active) {
              await loadContacts();
  
              window.dispatchEvent(
                new Event("notifications-updated")
              );
            }
          }
  
        } catch (err) {
          if (active) setError(err.message);
  
        } finally {
          busy = false;
        }
      };
  
      load();
  
      const timer = setInterval(load, 3000);
  
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [selected]);
  
    useEffect(() => {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth"
      });
    }, [messages.length, selected]);
  
    const sendMessage = async event => {
      event.preventDefault();
  
      if (!selected || !text.trim() || sending) {
        return;
      }
  
      setSending(true);
      setError("");
  
      try {
        const message = await api("/messages", {
          method: "POST",
          body: {
            recipient: selected,
            text: text.trim()
          }
        });
  
        setMessages(previous =>
          previous.some(m => m._id === message._id)
            ? previous
            : [...previous, message]
        );
  
        setText("");
  
      } catch (err) {
        setError(err.message);
  
      } finally {
        setSending(false);
      }
    };
  
    const contact = contacts.find(
      item => item.id === selected
    );
  
    const filtered = contacts.filter(item =>
      item.fullName.toLowerCase().includes(
        search.toLowerCase()
      )
    );
  
    return (
      <div className="workspace-page">
  
        <div className="workspace-hero">
          <div>
            <span className="workspace-kicker">
              COMMUNICATION
            </span>
  
            <h1>Messages</h1>
  
            <p>
              Communicate with dormitory
              administrators and students.
            </p>
          </div>
        </div>
  
        {error && (
          <p role="alert" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        )}
  
        <div style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: 20
        }}>
  
          <section className="workspace-card">
  
            <h2>Contacts</h2>
  
            <input
              placeholder="Search contacts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: 12,
                border: "1px solid #dce4df",
                borderRadius: 10,
                margin: "15px 0",
                boxSizing: "border-box"
              }}
            />
  
            <div style={{
              maxHeight: 500,
              overflowY: "auto"
            }}>
  
              {loading && <p>Loading contacts...</p>}
  
              {!loading && !filtered.length && (
                <p>No contacts found.</p>
              )}
  
              {filtered.map(item => (
                <button
                  key={item.id}
                  type="button"
                  disabled={sending}
                  onClick={() => {
                    setSelected(item.id);
                    setText("");
                    setError("");
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: 14,
                    marginBottom: 8,
                    border: "1px solid #e2e8e4",
                    borderRadius: 12,
                    background:
                      selected === item.id
                        ? "#e5f2e9"
                        : "#fff",
                    cursor: "pointer",
                    textAlign: "left"
                  }}
                >
  
                  <span style={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: "50%",
                    background: "#267453",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700
                  }}>
                    {item.fullName.charAt(0)}
                  </span>
  
                  <div style={{ flex: 1 }}>
                    <strong>{item.fullName}</strong>
  
                    <div style={{
                      fontSize: 12,
                      color: "#64748b"
                    }}>
                      {item.role === "admin"
                        ? "Administrator"
                        : "Student"}
                    </div>
                  </div>
  
                  {item.unread > 0 && (
                    <span style={{
                      background: "#267453",
                      color: "#fff",
                      borderRadius: 20,
                      padding: "4px 8px"
                    }}>
                      {item.unread}
                    </span>
                  )}
  
                </button>
              ))}
  
            </div>
  
          </section>
  
          <section
            className="workspace-card"
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: 550,
              minWidth: 0
            }}
          >
  
            {!contact ? (
              <div style={{
                margin: "auto",
                textAlign: "center",
                color: "#64748b"
              }}>
                <h2>Select a conversation</h2>
                <p>Choose a contact to start messaging.</p>
              </div>
            ) : (
              <>
                <div style={{
                  borderBottom: "1px solid #e2e8e4",
                  paddingBottom: 15
                }}>
                  <h2>{contact.fullName}</h2>
  
                  <p>
                    {contact.role === "admin"
                      ? "Dormitory Administration"
                      : "Student"}
                  </p>
                </div>
  
                <div style={{
                  flex: 1,
                  height: 400,
                  maxHeight: 450,
                  overflowY: "auto",
                  padding: "20px 0"
                }}>
  
                  {!messages.length && (
                    <p style={{
                      textAlign: "center",
                      color: "#64748b"
                    }}>
                      No messages yet.
                      Start the conversation.
                    </p>
                  )}
  
                  {messages.map(message => (
                    <div
                      key={message._id}
                      style={{
                        display: "flex",
                        justifyContent: message.mine
                          ? "flex-end"
                          : "flex-start",
                        marginBottom: 12
                      }}
                    >
  
                      <div style={{
                        maxWidth: "85%",
                        padding: "12px 16px",
                        borderRadius: 14,
                        background: message.mine
                          ? "#267453"
                          : "#edf2ef",
                        color: message.mine
                          ? "#fff"
                          : "#26382d",
                        overflowWrap: "anywhere",
                        whiteSpace: "pre-wrap"
                      }}>
  
                        {message.text}
  
                        <div style={{
                          fontSize: 10,
                          opacity: 0.8,
                          marginTop: 7
                        }}>
  
                          {new Date(message.createdAt)
                            .toLocaleString()}
  
                          {message.mine &&
                            (message.read ? " · ✓✓" : " · ✓")}
  
                        </div>
  
                      </div>
  
                    </div>
                  ))}
  
                  <div ref={bottomRef} />
  
                </div>
  
                <form
                  onSubmit={sendMessage}
                  style={{
                    display: "flex",
                    gap: 10,
                    borderTop: "1px solid #e2e8e4",
                    paddingTop: 15
                  }}
                >
  
                  <input
                    placeholder="Type a message..."
                    value={text}
                    maxLength={2000}
                    disabled={sending}
                    onChange={e => setText(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: 12,
                      border: "1px solid #dce4df",
                      borderRadius: 10
                    }}
                  />
  
                  <button
                    type="submit"
                    className="workspace-primary"
                    disabled={sending || !text.trim()}
                  >
                    {sending ? "Sending..." : "Send"}
                  </button>
  
                </form>
  
              </>
            )}
  
          </section>
  
        </div>
  
      </div>
    );
  }