const express = require('express');
const { readDB, writeDB } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// POST /api/bookings  (create booking after payment - called by payment flow)
router.post('/', authRequired, (req, res) => {
  try {
    const { busId, travelDate, seats, passengers } = req.body || {};

    if (!busId || !travelDate || !Array.isArray(seats) || !Array.isArray(passengers)) {
      return res.status(400).json({ message: 'Invalid booking data' });
    }
    if (seats.length === 0 || seats.length !== passengers.length) {
      return res.status(400).json({ message: 'Seat and passenger count mismatch' });
    }

    const db = readDB();
    const bus = db.buses.find((b) => b.id === busId);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    // Check overlap with confirmed bookings on same date
    const alreadyBooked = new Set();
    db.bookings
      .filter((bk) => bk.busId === busId && bk.status === 'CONFIRMED' && bk.travelDate === travelDate)
      .forEach((bk) => bk.seats.forEach((s) => alreadyBooked.add(s)));

    const overlap = seats.filter((s) => alreadyBooked.has(s));
    if (overlap.length > 0) {
      return res.status(409).json({ message: `Seat(s) already booked: ${overlap.join(', ')}` });
    }

    const totalAmount = seats.length * bus.price;
    const booking = {
      id: 'BK' + Date.now(),
      userId: req.user.id,
      busId,
      operator: bus.operator,
      busType: bus.busType,
      from: bus.from,
      to: bus.to,
      departure: bus.departure,
      arrival: bus.arrival,
      boardingPoint: bus.boardingPoint,
      droppingPoint: bus.droppingPoint,
      travelDate,
      seats,
      passengers,
      totalAmount,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString()
    };

    db.bookings.push(booking);
    writeDB(db);

    res.status(201).json({ message: 'Booking confirmed', booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not create booking' });
  }
});

// GET /api/bookings/my  (current user's bookings)
router.get('/my', authRequired, (req, res) => {
  const db = readDB();
  const mine = db.bookings
    .filter((b) => b.userId === req.user.id)
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));
  res.json({ bookings: mine });
});

// GET /api/bookings/:id
router.get('/:id', authRequired, (req, res) => {
  const db = readDB();
  const bk = db.bookings.find((b) => b.id === req.params.id);
  if (!bk) return res.status(404).json({ message: 'Booking not found' });
  if (bk.userId !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
  res.json({ booking: bk });
});

// POST /api/bookings/:id/cancel
router.post('/:id/cancel', authRequired, (req, res) => {
  const db = readDB();
  const bk = db.bookings.find((b) => b.id === req.params.id);
  if (!bk) return res.status(404).json({ message: 'Booking not found' });
  if (bk.userId !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
  if (bk.status === 'CANCELLED') {
    return res.status(400).json({ message: 'Booking already cancelled' });
  }
  bk.status = 'CANCELLED';
  bk.cancelledAt = new Date().toISOString();
  writeDB(db);
  res.json({ message: 'Booking cancelled successfully', booking: bk });
});

module.exports = router;