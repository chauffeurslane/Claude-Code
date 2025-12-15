const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../chauffeur.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  -- Users table (customers and admins)
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT,
    role TEXT DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Drivers table
  CREATE TABLE IF NOT EXISTS drivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    license_number TEXT UNIQUE NOT NULL,
    license_expiry DATE NOT NULL,
    photo_url TEXT,
    rating REAL DEFAULT 5.0,
    total_trips INTEGER DEFAULT 0,
    status TEXT DEFAULT 'available' CHECK(status IN ('available', 'busy', 'offline')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Vehicles table
  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    color TEXT NOT NULL,
    license_plate TEXT UNIQUE NOT NULL,
    vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('sedan', 'suv', 'luxury', 'van', 'limousine')),
    capacity INTEGER NOT NULL,
    photo_url TEXT,
    hourly_rate REAL NOT NULL,
    status TEXT DEFAULT 'available' CHECK(status IN ('available', 'in_use', 'maintenance')),
    driver_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL
  );

  -- Bookings table
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_reference TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    driver_id INTEGER,
    vehicle_id INTEGER,
    pickup_address TEXT NOT NULL,
    pickup_lat REAL,
    pickup_lng REAL,
    dropoff_address TEXT NOT NULL,
    dropoff_lat REAL,
    dropoff_lng REAL,
    pickup_datetime DATETIME NOT NULL,
    estimated_duration INTEGER,
    estimated_distance REAL,
    passenger_count INTEGER DEFAULT 1,
    special_requests TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
    total_amount REAL,
    payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'refunded')),
    rating INTEGER CHECK(rating >= 1 AND rating <= 5),
    feedback TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
  );

  -- Create indexes for better query performance
  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_driver ON bookings(driver_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
  CREATE INDEX IF NOT EXISTS idx_bookings_pickup_datetime ON bookings(pickup_datetime);
  CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
  CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
`);

// Insert sample data if tables are empty
const driverCount = db.prepare('SELECT COUNT(*) as count FROM drivers').get();
if (driverCount.count === 0) {
  // Insert sample drivers
  const insertDriver = db.prepare(`
    INSERT INTO drivers (first_name, last_name, email, phone, license_number, license_expiry, rating, total_trips, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const drivers = [
    ['James', 'Wilson', 'james.wilson@chauffeur.com', '+1-555-0101', 'DL-2024-001', '2026-12-31', 4.9, 1250, 'available'],
    ['Sarah', 'Johnson', 'sarah.johnson@chauffeur.com', '+1-555-0102', 'DL-2024-002', '2025-08-15', 4.8, 890, 'available'],
    ['Michael', 'Brown', 'michael.brown@chauffeur.com', '+1-555-0103', 'DL-2024-003', '2026-03-20', 4.7, 650, 'available'],
    ['Emily', 'Davis', 'emily.davis@chauffeur.com', '+1-555-0104', 'DL-2024-004', '2025-11-10', 5.0, 2100, 'available'],
    ['Robert', 'Martinez', 'robert.martinez@chauffeur.com', '+1-555-0105', 'DL-2024-005', '2026-06-25', 4.6, 430, 'offline']
  ];

  drivers.forEach(driver => insertDriver.run(...driver));

  // Insert sample vehicles
  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (make, model, year, color, license_plate, vehicle_type, capacity, hourly_rate, status, driver_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const vehicles = [
    ['Mercedes-Benz', 'S-Class', 2024, 'Black', 'LUX-001', 'luxury', 4, 150.00, 'available', 1],
    ['BMW', '7 Series', 2023, 'White', 'LUX-002', 'luxury', 4, 140.00, 'available', 2],
    ['Cadillac', 'Escalade', 2024, 'Black', 'SUV-001', 'suv', 7, 120.00, 'available', 3],
    ['Lincoln', 'Navigator', 2023, 'Silver', 'SUV-002', 'suv', 7, 115.00, 'available', 4],
    ['Mercedes-Benz', 'Sprinter', 2024, 'Black', 'VAN-001', 'van', 12, 180.00, 'available', null],
    ['Rolls-Royce', 'Phantom', 2024, 'Black', 'LIM-001', 'limousine', 4, 350.00, 'available', null],
    ['Toyota', 'Camry', 2024, 'Black', 'SED-001', 'sedan', 4, 75.00, 'available', null],
    ['Honda', 'Accord', 2023, 'Silver', 'SED-002', 'sedan', 4, 70.00, 'available', null]
  ];

  vehicles.forEach(vehicle => insertVehicle.run(...vehicle));

  // Insert admin user (password: admin123)
  const bcrypt = require('bcryptjs');
  const hashedPassword = bcrypt.hashSync('admin123', 10);

  db.prepare(`
    INSERT INTO users (email, password, first_name, last_name, phone, role)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('admin@chauffeur.com', hashedPassword, 'Admin', 'User', '+1-555-0000', 'admin');

  console.log('Sample data inserted successfully');
}

module.exports = db;
