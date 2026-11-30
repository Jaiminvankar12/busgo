const express = require('express');
const { readDB } = require('../utils/db');

const router = express.Router();

// GET /api/buses/search?from=&to=&date=
router.get('/search', (req, res) => {
  const { from, to, date } = req.query;
  if (!from || !to) {
    return res.status(400).json({ message: 'Source and destination are required' });
  }

  const db = readDB();
  const fromL = from.trim().toLowerCase();
  const toL = to.trim().toLowerCase();

  const results = db.buses.filter(
    (b) => b.from.toLowerCase() === fromL && b.to.toLowerCase() === toL
  );

  // Count booked seats per bus for the requested date (or all dates if no date)
  const bookedMap = {};
  db.bookings
    .filter((bk) => bk.status === 'CONFIRMED' && (!date || bk.travelDate === date))
    .forEach((bk) => {
      if (!bookedMap[bk.busId]) bookedMap[bk.busId] = new Set();
      bk.seats.forEach((s) => bookedMap[bk.busId].add(s));
    });

  const enriched = results.map((b) => {
    const booked = bookedMap[b.id] ? bookedMap[b.id].size : 0;
    return {
      ...b,
      availableSeats: Math.max(0, b.totalSeats - booked),
      bookedSeats: booked
    };
  });

  res.json({ buses: enriched, count: enriched.length });
});

// GET /api/buses/:id
router.get('/:id', (req, res) => {
  const db = readDB();
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ message: 'Bus not found' });
  res.json({ bus });
});

// GET /api/buses/:id/seats?date=YYYY-MM-DD
router.get('/:id/seats', (req, res) => {
  const { date } = req.query;
  const db = readDB();
  const bus = db.buses.find((b) => b.id === req.params.id);
  if (!bus) return res.status(404).json({ message: 'Bus not found' });

  const booked = new Set();
  db.bookings
    .filter((bk) => bk.busId === bus.id && bk.status === 'CONFIRMED' && (!date || bk.travelDate === date))
    .forEach((bk) => bk.seats.forEach((s) => booked.add(s)));

  res.json({
    bus,
    totalSeats: bus.totalSeats,
    bookedSeats: Array.from(booked)
  });
});

// GET /api/buses (all, for homepage listing)
router.get('/', (req, res) => {
  const db = readDB();
  res.json({ buses: db.buses });
});

module.exports = router;