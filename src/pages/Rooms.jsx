import React, { useState } from 'react';
import { Chevron, HeartFill } from '../components/Icons.jsx';

const houses = [
  { id: 1, title: 'Student House No. 1 Detailed Overview', price: 120.0, rating: 4, reviews: 131, grad: ['#d9c9a0', '#6b5a3a'] },
  { id: 2, title: 'Student House No. 2  Detailed Overview', price: 45.3, rating: 4, reviews: 34, grad: ['#a8c9b5', '#7a5236'] },
  { id: 3, title: 'Student House No. 3 - Detailed Overview', price: 45.3, rating: 4, reviews: 34, grad: ['#d7dde3', '#5a4a40'] },
];

function Stars({ n, reviews }) {
  return (
    <div className="stars">
      {'★'.repeat(n)}<em>{'★'.repeat(5 - n)}</em><small>({reviews})</small>
    </div>
  );
}

export default function Rooms({ role = "student" }) {
  const [fav, setFav] = useState({});
  const [slide, setSlide] = useState(0);
  const banners = [
    { date: 'September 12-22', title: 'Empty room for today' },
    { date: 'October 1-15', title: 'New rooms available' },
    { date: 'November 3-10', title: 'Check-in for new students' },
  ];
  const b = banners[slide];
  const go = (d) => setSlide((slide + d + banners.length) % banners.length);

  return (
    <>
      <div className="hero" style={{ marginTop: 40 }}>
        <button className="arrow l" onClick={() => go(-1)}><Chevron dir="left" /></button>
        <small>{b.date}</small>
        <h2>{b.title}</h2>
        <button className="arrow r" onClick={() => go(1)}><Chevron dir="right" /></button>
      </div>

      <div className="rooms">
        {houses.map((h) => (
          <div className="room" key={h.id}>
            <div className="photo" style={{ background: `linear-gradient(160deg, ${h.grad[0]}, ${h.grad[1]})` }}>
              <button className="pa l"><Chevron dir="left" /></button>
              <button className="pa r"><Chevron dir="right" /></button>
            </div>
            <div className="body">
              <h3>{h.title}</h3>
              <button className={`heart ${fav[h.id] ? 'on' : ''}`} onClick={() => setFav({ ...fav, [h.id]: !fav[h.id] })} aria-label="favorite">
                <HeartFill />
              </button>
              <div className="price">${h.price.toFixed(2)}</div>
              <Stars n={h.rating} reviews={h.reviews} />
              {role === "admin" && <button className="btn-soft">Edit Product</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
