const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply auth middleware to all admin routes
router.use(authenticateToken, requireAdmin);

// Dashboard stats
router.get('/dashboard', (req, res) => {
  try {
    const stats = {
      bookings: db.prepare(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
          COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed,
          COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
          COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
          SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END) as total_revenue
        FROM bookings
      `).get(),

      drivers: db.prepare(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
          COUNT(CASE WHEN status = 'busy' THEN 1 END) as busy,
          COUNT(CASE WHEN status = 'offline' THEN 1 END) as offline
        FROM drivers
      `).get(),

      vehicles: db.prepare(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
          COUNT(CASE WHEN status = 'in_use' THEN 1 END) as in_use,
          COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenance
        FROM vehicles
      `).get(),

      users: db.prepare(`
        SELECT COUNT(*) as total FROM users WHERE role = 'customer'
      `).get(),

      recentBookings: db.prepare(`
        SELECT b.*,
               u.first_name as customer_first_name, u.last_name as customer_last_name,
               d.first_name as driver_first_name, d.last_name as driver_last_name,
               v.make, v.model
        FROM bookings b
        LEFT JOIN users u ON u.id = b.user_id
        LEFT JOIN drivers d ON d.id = b.driver_id
        LEFT JOIN vehicles v ON v.id = b.vehicle_id
        ORDER BY b.created_at DESC
        LIMIT 10
      `).all()
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
  }
});

// Get all bookings (admin view)
router.get('/bookings', (req, res) => {
  try {
    const { status, from_date, to_date } = req.query;

    let query = `
      SELECT b.*,
             u.first_name as customer_first_name, u.last_name as customer_last_name,
             u.email as customer_email, u.phone as customer_phone,
             d.first_name as driver_first_name, d.last_name as driver_last_name,
             v.make, v.model, v.license_plate, v.vehicle_type
      FROM bookings b
      LEFT JOIN users u ON u.id = b.user_id
      LEFT JOIN drivers d ON d.id = b.driver_id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND b.status = ?`;
      params.push(status);
    }
    if (from_date) {
      query += ` AND b.pickup_datetime >= ?`;
      params.push(from_date);
    }
    if (to_date) {
      query += ` AND b.pickup_datetime <= ?`;
      params.push(to_date);
    }

    query += ` ORDER BY b.pickup_datetime DESC`;

    const bookings = db.prepare(query).all(...params);
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
});

// Assign driver to booking
router.patch('/bookings/:id/assign', [
  body('driver_id').isInt()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { driver_id } = req.body;
    const bookingId = req.params.id;

    // Check driver exists and is available
    const driver = db.prepare('SELECT * FROM drivers WHERE id = ? AND status = ?').get(driver_id, 'available');
    if (!driver) {
      return res.status(400).json({ message: 'Driver not available' });
    }

    // Get driver's vehicle
    const vehicle = db.prepare('SELECT id FROM vehicles WHERE driver_id = ?').get(driver_id);

    db.prepare(`
      UPDATE bookings
      SET driver_id = ?, vehicle_id = COALESCE(?, vehicle_id),
          status = 'confirmed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(driver_id, vehicle?.id, bookingId);

    res.json({ message: 'Driver assigned successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error assigning driver', error: error.message });
  }
});

// === Driver Management ===

// Get all drivers
router.get('/drivers', (req, res) => {
  try {
    const drivers = db.prepare(`
      SELECT d.*,
             v.id as vehicle_id, v.make, v.model, v.license_plate, v.vehicle_type
      FROM drivers d
      LEFT JOIN vehicles v ON v.driver_id = d.id
      ORDER BY d.created_at DESC
    `).all();

    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching drivers', error: error.message });
  }
});

// Create driver
router.post('/drivers', [
  body('first_name').trim().notEmpty(),
  body('last_name').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('phone').trim().notEmpty(),
  body('license_number').trim().notEmpty(),
  body('license_expiry').isISO8601()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { first_name, last_name, email, phone, license_number, license_expiry, photo_url } = req.body;

    // Check for duplicates
    const existing = db.prepare('SELECT id FROM drivers WHERE email = ? OR license_number = ?').get(email, license_number);
    if (existing) {
      return res.status(400).json({ message: 'Driver with this email or license already exists' });
    }

    const result = db.prepare(`
      INSERT INTO drivers (first_name, last_name, email, phone, license_number, license_expiry, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(first_name, last_name, email, phone, license_number, license_expiry, photo_url || null);

    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ message: 'Driver created', driver });
  } catch (error) {
    res.status(500).json({ message: 'Error creating driver', error: error.message });
  }
});

// Update driver
router.put('/drivers/:id', (req, res) => {
  try {
    const { first_name, last_name, email, phone, license_number, license_expiry, photo_url, status } = req.body;

    db.prepare(`
      UPDATE drivers
      SET first_name = COALESCE(?, first_name),
          last_name = COALESCE(?, last_name),
          email = COALESCE(?, email),
          phone = COALESCE(?, phone),
          license_number = COALESCE(?, license_number),
          license_expiry = COALESCE(?, license_expiry),
          photo_url = COALESCE(?, photo_url),
          status = COALESCE(?, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(first_name, last_name, email, phone, license_number, license_expiry, photo_url, status, req.params.id);

    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
    res.json({ message: 'Driver updated', driver });
  } catch (error) {
    res.status(500).json({ message: 'Error updating driver', error: error.message });
  }
});

// Delete driver
router.delete('/drivers/:id', (req, res) => {
  try {
    // Check for active bookings
    const activeBooking = db.prepare(`
      SELECT id FROM bookings WHERE driver_id = ? AND status IN ('pending', 'confirmed', 'in_progress')
    `).get(req.params.id);

    if (activeBooking) {
      return res.status(400).json({ message: 'Cannot delete driver with active bookings' });
    }

    db.prepare('DELETE FROM drivers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Driver deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting driver', error: error.message });
  }
});

// === Vehicle Management ===

// Get all vehicles
router.get('/vehicles', (req, res) => {
  try {
    const vehicles = db.prepare(`
      SELECT v.*,
             d.first_name as driver_first_name, d.last_name as driver_last_name
      FROM vehicles v
      LEFT JOIN drivers d ON d.id = v.driver_id
      ORDER BY v.created_at DESC
    `).all();

    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching vehicles', error: error.message });
  }
});

// Create vehicle
router.post('/vehicles', [
  body('make').trim().notEmpty(),
  body('model').trim().notEmpty(),
  body('year').isInt({ min: 2000, max: 2030 }),
  body('color').trim().notEmpty(),
  body('license_plate').trim().notEmpty(),
  body('vehicle_type').isIn(['sedan', 'suv', 'luxury', 'van', 'limousine']),
  body('capacity').isInt({ min: 1, max: 20 }),
  body('hourly_rate').isFloat({ min: 0 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, photo_url, driver_id } = req.body;

    // Check for duplicate license plate
    const existing = db.prepare('SELECT id FROM vehicles WHERE license_plate = ?').get(license_plate);
    if (existing) {
      return res.status(400).json({ message: 'Vehicle with this license plate already exists' });
    }

    const result = db.prepare(`
      INSERT INTO vehicles (make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, photo_url, driver_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, photo_url || null, driver_id || null);

    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ message: 'Vehicle created', vehicle });
  } catch (error) {
    res.status(500).json({ message: 'Error creating vehicle', error: error.message });
  }
});

// Update vehicle
router.put('/vehicles/:id', (req, res) => {
  try {
    const { make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, photo_url, status, driver_id } = req.body;

    db.prepare(`
      UPDATE vehicles
      SET make = COALESCE(?, make),
          model = COALESCE(?, model),
          year = COALESCE(?, year),
          color = COALESCE(?, color),
          license_plate = COALESCE(?, license_plate),
          vehicle_type = COALESCE(?, vehicle_type),
          capacity = COALESCE(?, capacity),
          hourly_rate = COALESCE(?, hourly_rate),
          photo_url = COALESCE(?, photo_url),
          status = COALESCE(?, status),
          driver_id = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, photo_url, status, driver_id, req.params.id);

    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
    res.json({ message: 'Vehicle updated', vehicle });
  } catch (error) {
    res.status(500).json({ message: 'Error updating vehicle', error: error.message });
  }
});

// Delete vehicle
router.delete('/vehicles/:id', (req, res) => {
  try {
    // Check for active bookings
    const activeBooking = db.prepare(`
      SELECT id FROM bookings WHERE vehicle_id = ? AND status IN ('pending', 'confirmed', 'in_progress')
    `).get(req.params.id);

    if (activeBooking) {
      return res.status(400).json({ message: 'Cannot delete vehicle with active bookings' });
    }

    db.prepare('DELETE FROM vehicles WHERE id = ?').run(req.params.id);
    res.json({ message: 'Vehicle deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting vehicle', error: error.message });
  }
});

// === User Management ===

// Get all users
router.get('/users', (req, res) => {
  try {
    const users = db.prepare(`
      SELECT id, email, first_name, last_name, phone, role, created_at,
             (SELECT COUNT(*) FROM bookings WHERE user_id = users.id) as total_bookings
      FROM users
      ORDER BY created_at DESC
    `).all();

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
});

module.exports = router;
