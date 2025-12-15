const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all available drivers
router.get('/', (req, res) => {
  try {
    const { status } = req.query;

    let query = `
      SELECT d.*,
             v.id as vehicle_id, v.make, v.model, v.vehicle_type, v.license_plate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
    `;

    if (status) {
      query += ` WHERE d.status = ?`;
      const drivers = db.prepare(query).all(status);
      return res.json(drivers);
    }

    const drivers = db.prepare(query).all();
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching drivers', error: error.message });
  }
});

// Get single driver
router.get('/:id', (req, res) => {
  try {
    const driver = db.prepare(`
      SELECT d.*,
             v.id as vehicle_id, v.make, v.model, v.year, v.color,
             v.vehicle_type, v.license_plate, v.capacity, v.hourly_rate
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.id = ?
    `).get(req.params.id);

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Get recent reviews
    const reviews = db.prepare(`
      SELECT b.rating, b.feedback, b.created_at,
             u.first_name, u.last_name
      FROM bookings b
      JOIN users u ON u.id = b.user_id
      WHERE b.driver_id = ? AND b.rating IS NOT NULL
      ORDER BY b.created_at DESC
      LIMIT 5
    `).all(req.params.id);

    res.json({ ...driver, reviews });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching driver', error: error.message });
  }
});

// Get driver stats
router.get('/:id/stats', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_trips,
        AVG(rating) as avg_rating,
        SUM(total_amount) as total_earnings,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_trips,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_trips
      FROM bookings
      WHERE driver_id = ?
    `).get(req.params.id);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching driver stats', error: error.message });
  }
});

module.exports = router;
