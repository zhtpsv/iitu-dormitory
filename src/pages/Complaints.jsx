import React, { useEffect, useState } from 'react';

const KEY = 'iitu_dormitory_complaints';
const read = () => { try { const value = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } };

export default function Complaints({ role = 'student' }) {
  const [items, setItems] = useState(read);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const sync = () => setItems(read());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const save = (next) => { localStorage.setItem(KEY, JSON.stringify(next)); setItems(next); };
  const submit = (event) => {
    event.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    const profile = (() => { try { return JSON.parse(localStorage.getItem('iitu_profile_student') || '{}'); } catch { return {}; } })();
    save([{ id: crypto.randomUUID?.() || String(Date.now()), subject: subject.trim(), description: description.trim(), author: profile.name || 'Student', createdAt: new Date().toISOString(), status: 'Pending' }, ...items]);
    setSubject(''); setDescription(''); setNotice('Complaint submitted successfully.');
  };
  const update = (id, status) => save(items.map(item => item.id === id ? { ...item, status } : item));
  return <main className="workspace-page">
    <div className="workspace-hero"><div><span className="workspace-kicker">DORMITORY SERVICES</span><h1>Complaints</h1><p>{role === 'student' ? 'Tell the dormitory team about an issue and track its status.' : 'Review and manage student complaints.'}</p></div></div>
    {role === 'student' && <section className="workspace-card complaint-form-card"><h2>Submit a complaint</h2><form onSubmit={submit} className="complaint-form"><label>Subject<input maxLength={100} required value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Room maintenance" /></label><label>Description<textarea rows={5} maxLength={2000} required value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue" /></label><button type="submit" className="feature-btn">Submit complaint</button>{notice && <p role="status">{notice}</p>}</form></section>}
    <section className="workspace-card workspace-wide"><h2>{role === 'admin' ? 'Student complaints' : 'Submitted complaints'}</h2>{items.length === 0 ? <p>No complaints yet.</p> : <div className="complaint-list">{items.map(item => <article className="complaint-item" key={item.id}><div className="complaint-item-head"><strong>{item.subject}</strong><span className="workspace-status">{item.status}</span></div><p>{item.description}</p><small>{role === 'admin' ? `${item.author} · ` : ''}{new Date(item.createdAt).toLocaleString()}</small>{role === 'admin' && <label className="complaint-status-label">Status <select value={item.status} onChange={e => update(item.id, e.target.value)}><option>Pending</option><option>In Progress</option><option>Resolved</option></select></label>}</article>)}</div>}</section>
  </main>;
}
