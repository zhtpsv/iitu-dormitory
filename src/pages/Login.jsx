import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye } from '../components/Icons.jsx';

export default function Login({ onDone }) {
  const nav = useNavigate();
  const [iin, setIin] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [role, setRole] = useState('student');
  const valid = iin.length === 12 && pw.length > 0;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    onDone(role);
    nav('/');
  };

  return (
    <div className="login-page">
      <span className="logo-dot" />
      <form className="login-card" onSubmit={submit}>
        <h2>Sign in</h2>
        <div className="field">
          <label>Enter IIN</label>
          <input value={iin} onChange={(e) => setIin(e.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" />
        </div>
        <div className="field">
          <label>
            <span>Your password</span>
            <button type="button" className="hide-btn" onClick={() => setShow(!show)}>
              <Eye off={!show} /> {show ? 'Hide' : 'Show'}
            </button>
          </label>
          <input value={pw} onChange={(e) => setPw(e.target.value)} type={show ? 'text' : 'password'} />
        </div>
        <div className="role-picker"><span>Demo workspace</span><div className="role-options"><button type="button" className={role === 'student' ? 'selected' : ''} onClick={() => setRole('student')}>Student</button><button type="button" className={role === 'admin' ? 'selected' : ''} onClick={() => setRole('admin')}>Administrator</button></div></div>
        <button className={`btn-pill ${valid ? 'active' : ''}`} disabled={!valid}>Log in</button>
        <a href="#" className="forgot link-u">Forget your password</a>
      </form>
      <div className="or-line">New to our community</div>
      <Link to="/register" className="btn-outline">Create an account</Link>
    </div>
  );
}
