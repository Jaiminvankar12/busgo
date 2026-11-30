const express = require('express');
const { readDB, writeDB } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// POST /api/payments/pay  — DEMO ONLY. No real payment is processed.
// Card numbers are NOT stored. Only a masked last4 is saved for the receipt.
router.post('/pay', authRequired, (req, res) => {
  try {
    const { busId, travelDate, seats, passengers, paymentMode } = req.body || {};

    if (!busId || !travelDate || !Array.isArray(seats) || !Array.isArray(passengers)) {
      return res.status(400).json({ message: 'Missing booking data' });
    }
    if (seats.length !== passengers.length || seats.length === 0) {
      return res.status(400).json({ message: 'Seat and passenger mismatch' });
    }
    if (!paymentMode || !['UPI', 'CARD', 'NETBANKING'].includes(paymentMode)) {
      return res.status(400).json({ message: 'Select a payment mode (UPI / CARD / NETBANKING)' });
    }

    const db = readDB();
    const bus = db.buses.find((b) => b.id === busId);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    // Re-check seat availability
    const alreadyBooked = new Set();
    db.bookings
      .filter((bk) => bk.busId === busId && bk.status === 'CONFIRMED' && bk.travelDate === travelDate)
      .forEach((bk) => bk.seats.forEach((s) => alreadyBooked.add(s)));

    const overlap = seats.filter((s) => alreadyBooked.has(s));
    if (overlap.length > 0) {
      return res.status(409).json({ message: `Seat(s) already booked: ${overlap.join(', ')}` });
    }

    const amount = seats.length * bus.price;

    const payment = {
      id: 'PAY' + Date.now(),
      userId: req.user.id,
      busId,
      amount,
      mode: paymentMode,
      status: 'SUCCESS',
      createdAt: new Date().toISOString()
    };
    db.payments.push(payment);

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
      totalAmount: amount,
      paymentId: payment.id,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString()
    };
    db.bookings.push(booking);
    writeDB(db);

    res.status(201).json({
      message: 'Payment successful (demo). Booking confirmed.',
      payment,
      booking
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Payment simulation failed' });
  }
});

module.exports = router;