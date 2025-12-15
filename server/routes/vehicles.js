const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all vehicles
router.get('/', (req, res) => {
  try {
    const { type, status, min_capacity } = req.query;

    let query = `
      SELECT v.*,
             d.id as driver_id, d.first_name as driver_first_name,
             d.last_name as driver_last_name, d.rating as driver_rating
      FROM vehicles v
      LEFT JOIN drivers d ON d.id = v.driver_id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      query += ` AND v.vehicle_type = ?`;
      params.push(type);
    }
    if (status) {
      query += ` AND v.status = ?`;
      params.push(status);
    }
    if (min_capacity) {
      query += ` AND v.capacity >= ?`;
      params.push(parseInt(min_capacity));
    }

    query += ` ORDER BY v.hourly_rate ASC`;

    const vehicles = db.prepare(query).all(...params);
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching vehicles', error: error.message });
  }
});

// Get vehicle types with pricing
router.get('/types', (req, res) => {
  try {
    const types = db.prepare(`
      SELECT vehicle_type,
             MIN(hourly_rate) as min_rate,
             MAX(hourly_rate) as max_rate,
             AVG(hourly_rate) as avg_rate,
             MAX(capacity) as max_capacity,
             COUNT(*) as available_count
      FROM vehicles
      WHERE status = 'available'
      GROUP BY vehicle_type
    `).all();

    res.json(types);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching vehicle types', error: error.message });
  }
});

// Get single vehicle
router.get('/:id', (req, res) => {
  try {
    const vehicle = db.prepare(`
      SELECT v.*,
             d.id as driver_id, d.first_name as driver_first_name,
             d.last_name as driver_last_name, d.phone as driver_phone,
             d.rating as driver_rating, d.total_trips as driver_trips
      FROM vehicles v
      LEFT JOIN drivers d ON d.id = v.driver_id
      WHERE v.id = ?
    `).get(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching vehicle', error: error.message });
  }
});

// Check vehicle availability for a time slot
router.post('/check-availability', authenticateToken, (req, res) => {
  try {
    const { vehicle_id, pickup_datetime, duration_hours } = req.body;

    // Check if vehicle exists and is available
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ? AND status = ?').get(vehicle_id, 'available');
    if (!vehicle) {
      return res.json({ available: false, reason: 'Vehicle not available' });
    }

    // Check for conflicting bookings
    const conflictingBooking = db.prepare(`
      SELECT id FROM bookings
      WHERE vehicle_id = ?
        AND status IN ('pending', 'confirmed', 'in_progress')
        AND datetime(pickup_datetime) <= datetime(?, '+' || ? || ' hours')
        AND datetime(pickup_datetime, '+' || COALESCE(estimated_duration, 2) || ' hours') >= datetime(?)
    `).get(vehicle_id, pickup_datetime, duration_hours || 2, pickup_datetime);

    if (conflictingBooking) {
      return res.json({ available: false, reason: 'Vehicle booked for this time slot' });
    }

    res.json({
      available: true,
      vehicle,
      estimated_cost: vehicle.hourly_rate * (duration_hours || 2)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error checking availability', error: error.message });
  }
});

module.exports = router;
