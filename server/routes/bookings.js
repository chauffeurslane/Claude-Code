const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate booking reference
const generateBookingRef = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CHF-${timestamp}-${random}`;
};

// Get user's bookings
router.get('/my-bookings', authenticateToken, (req, res) => {
  try {
    const { status } = req.query;

    let query = `
      SELECT b.*,
             d.first_name as driver_first_name, d.last_name as driver_last_name,
             d.phone as driver_phone, d.rating as driver_rating,
             v.make as vehicle_make, v.model as vehicle_model,
             v.color as vehicle_color, v.license_plate, v.vehicle_type
      FROM bookings b
      LEFT JOIN drivers d ON d.id = b.driver_id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      WHERE b.user_id = ?
    `;
    const params = [req.user.id];

    if (status) {
      query += ` AND b.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY b.pickup_datetime DESC`;

    const bookings = db.prepare(query).all(...params);
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
});

// Get single booking
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const booking = db.prepare(`
      SELECT b.*,
             d.first_name as driver_first_name, d.last_name as driver_last_name,
             d.phone as driver_phone, d.email as driver_email, d.rating as driver_rating,
             v.make as vehicle_make, v.model as vehicle_model,
             v.year as vehicle_year, v.color as vehicle_color,
             v.license_plate, v.vehicle_type, v.capacity,
             u.first_name as customer_first_name, u.last_name as customer_last_name,
             u.phone as customer_phone, u.email as customer_email
      FROM bookings b
      LEFT JOIN drivers d ON d.id = b.driver_id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      LEFT JOIN users u ON u.id = b.user_id
      WHERE b.id = ? AND (b.user_id = ? OR ? = 'admin')
    `).get(req.params.id, req.user.id, req.user.role);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booking', error: error.message });
  }
});

// Create new booking
router.post('/', authenticateToken, [
  body('pickup_address').trim().notEmpty(),
  body('dropoff_address').trim().notEmpty(),
  body('pickup_datetime').isISO8601(),
  body('vehicle_id').isInt()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      pickup_address,
      pickup_lat,
      pickup_lng,
      dropoff_address,
      dropoff_lat,
      dropoff_lng,
      pickup_datetime,
      vehicle_id,
      passenger_count,
      special_requests,
      estimated_duration
    } = req.body;

    // Check vehicle availability
    const vehicle = db.prepare(`
      SELECT v.*, d.id as assigned_driver_id
      FROM vehicles v
      LEFT JOIN drivers d ON d.id = v.driver_id AND d.status = 'available'
      WHERE v.id = ? AND v.status = 'available'
    `).get(vehicle_id);

    if (!vehicle) {
      return res.status(400).json({ message: 'Selected vehicle is not available' });
    }

    // Calculate estimated cost
    const hours = estimated_duration || 2;
    const totalAmount = vehicle.hourly_rate * hours;

    const bookingRef = generateBookingRef();

    const result = db.prepare(`
      INSERT INTO bookings (
        booking_reference, user_id, driver_id, vehicle_id,
        pickup_address, pickup_lat, pickup_lng,
        dropoff_address, dropoff_lat, dropoff_lng,
        pickup_datetime, estimated_duration, passenger_count,
        special_requests, total_amount, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      bookingRef,
      req.user.id,
      vehicle.assigned_driver_id,
      vehicle_id,
      pickup_address,
      pickup_lat || null,
      pickup_lng || null,
      dropoff_address,
      dropoff_lat || null,
      dropoff_lng || null,
      pickup_datetime,
      hours,
      passenger_count || 1,
      special_requests || null,
      totalAmount
    );

    const booking = db.prepare(`
      SELECT b.*, v.make, v.model, v.vehicle_type, v.hourly_rate,
             d.first_name as driver_first_name, d.last_name as driver_last_name
      FROM bookings b
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      LEFT JOIN drivers d ON d.id = b.driver_id
      WHERE b.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Booking created successfully',
      booking
    });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ message: 'Error creating booking', error: error.message });
  }
});

// Update booking status
router.patch('/:id/status', authenticateToken, [
  body('status').isIn(['confirmed', 'in_progress', 'completed', 'cancelled'])
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status } = req.body;
    const bookingId = req.params.id;

    // Check if booking exists and belongs to user (or user is admin)
    const booking = db.prepare(`
      SELECT * FROM bookings WHERE id = ? AND (user_id = ? OR ? = 'admin')
    `).get(bookingId, req.user.id, req.user.role);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Validate status transition
    const validTransitions = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['in_progress', 'cancelled'],
      'in_progress': ['completed', 'cancelled'],
      'completed': [],
      'cancelled': []
    };

    if (!validTransitions[booking.status].includes(status)) {
      return res.status(400).json({
        message: `Cannot transition from ${booking.status} to ${status}`
      });
    }

    db.prepare(`
      UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(status, bookingId);

    // If completed, update driver's trip count
    if (status === 'completed' && booking.driver_id) {
      db.prepare(`
        UPDATE drivers SET total_trips = total_trips + 1 WHERE id = ?
      `).run(booking.driver_id);
    }

    res.json({ message: 'Booking status updated', status });
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking', error: error.message });
  }
});

// Add rating and feedback
router.post('/:id/review', authenticateToken, [
  body('rating').isInt({ min: 1, max: 5 }),
  body('feedback').optional().trim()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rating, feedback } = req.body;
    const bookingId = req.params.id;

    // Check booking exists, is completed, and belongs to user
    const booking = db.prepare(`
      SELECT * FROM bookings
      WHERE id = ? AND user_id = ? AND status = 'completed'
    `).get(bookingId, req.user.id);

    if (!booking) {
      return res.status(404).json({ message: 'Completed booking not found' });
    }

    if (booking.rating) {
      return res.status(400).json({ message: 'Booking already reviewed' });
    }

    // Update booking with review
    db.prepare(`
      UPDATE bookings SET rating = ?, feedback = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(rating, feedback || null, bookingId);

    // Update driver's average rating
    if (booking.driver_id) {
      const avgRating = db.prepare(`
        SELECT AVG(rating) as avg_rating FROM bookings
        WHERE driver_id = ? AND rating IS NOT NULL
      `).get(booking.driver_id);

      db.prepare(`
        UPDATE drivers SET rating = ? WHERE id = ?
      `).run(avgRating.avg_rating, booking.driver_id);
    }

    res.json({ message: 'Review submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting review', error: error.message });
  }
});

// Cancel booking
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const booking = db.prepare(`
      SELECT * FROM bookings WHERE id = ? AND user_id = ?
    `).get(req.params.id, req.user.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ message: 'Cannot cancel this booking' });
    }

    db.prepare(`
      UPDATE bookings SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.params.id);

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling booking', error: error.message });
  }
});

module.exports = router;
