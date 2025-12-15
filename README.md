# Elite Chauffeur Booking Software

A professional chauffeur booking platform built with Node.js/Express backend and React frontend.

## Features

### Customer Features
- User registration and authentication
- Browse available vehicles by type (sedan, SUV, luxury, van, limousine)
- Book chauffeur services with date/time selection
- View booking history and details
- Cancel pending/confirmed bookings
- Rate and review completed trips

### Admin Features
- Dashboard with real-time statistics
- Manage bookings (view, assign drivers, update status)
- Driver management (add, edit, delete drivers)
- Fleet management (add, edit, delete vehicles)
- Assign drivers to vehicles
- Track revenue and booking metrics

## Tech Stack

### Backend
- **Node.js** with Express.js
- **SQLite** database with better-sqlite3
- **JWT** authentication
- **bcryptjs** for password hashing
- **express-validator** for input validation

### Frontend
- **React 18** with React Router v6
- **Axios** for API calls
- **CSS3** with custom properties (CSS variables)
- Modern, responsive design

## Getting Started

### Prerequisites
- Node.js 16 or higher
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd chauffeur-booking-app
```

2. Install dependencies:
```bash
npm run install-all
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Start the development server:
```bash
npm run dev
```

This will start both the backend server (port 5000) and React frontend (port 3000).

### Production Build

```bash
npm run build
npm start
```

## Default Credentials

### Admin Account
- Email: `admin@chauffeur.com`
- Password: `admin123`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### Vehicles
- `GET /api/vehicles` - List all vehicles
- `GET /api/vehicles/types` - Get vehicle types with pricing
- `GET /api/vehicles/:id` - Get vehicle details
- `POST /api/vehicles/check-availability` - Check vehicle availability

### Bookings
- `GET /api/bookings/my-bookings` - Get user's bookings
- `GET /api/bookings/:id` - Get booking details
- `POST /api/bookings` - Create new booking
- `PATCH /api/bookings/:id/status` - Update booking status
- `POST /api/bookings/:id/review` - Add review
- `DELETE /api/bookings/:id` - Cancel booking

### Admin
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/bookings` - All bookings
- `PATCH /api/admin/bookings/:id/assign` - Assign driver
- `GET /api/admin/drivers` - All drivers
- `POST /api/admin/drivers` - Add driver
- `PUT /api/admin/drivers/:id` - Update driver
- `DELETE /api/admin/drivers/:id` - Delete driver
- `GET /api/admin/vehicles` - All vehicles
- `POST /api/admin/vehicles` - Add vehicle
- `PUT /api/admin/vehicles/:id` - Update vehicle
- `DELETE /api/admin/vehicles/:id` - Delete vehicle

## Project Structure

```
chauffeur-booking-app/
├── server/
│   ├── config/
│   │   └── database.js      # SQLite setup & seeding
│   ├── middleware/
│   │   └── auth.js          # JWT authentication
│   ├── routes/
│   │   ├── admin.js         # Admin routes
│   │   ├── auth.js          # Auth routes
│   │   ├── bookings.js      # Booking routes
│   │   ├── drivers.js       # Driver routes
│   │   └── vehicles.js      # Vehicle routes
│   └── index.js             # Express server
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       │   └── Navbar.js
│       ├── context/
│       │   └── AuthContext.js
│       ├── pages/
│       │   ├── admin/
│       │   │   ├── Dashboard.js
│       │   │   ├── Bookings.js
│       │   │   ├── Drivers.js
│       │   │   └── Vehicles.js
│       │   ├── Home.js
│       │   ├── Login.js
│       │   ├── Register.js
│       │   ├── BookingForm.js
│       │   ├── MyBookings.js
│       │   └── BookingDetails.js
│       ├── services/
│       │   └── api.js
│       ├── App.js
│       └── index.js
├── package.json
└── README.md
```

## Sample Data

The application comes pre-seeded with:
- 5 professional drivers
- 8 vehicles across different categories
- 1 admin account

## License

MIT
