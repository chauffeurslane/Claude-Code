import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './MyBookings.css';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? `?status=${filter}` : '';
      const response = await api.get(`/bookings/my-bookings${params}`);
      setBookings(response.data);
    } catch (err) {
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      await api.delete(`/bookings/${id}`);
      fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const vehicleTypeIcons = {
    sedan: '🚗',
    suv: '🚙',
    luxury: '✨',
    van: '🚐',
    limousine: '🎩'
  };

  return (
    <div className="my-bookings-page">
      <div className="page-header">
        <h1>My Bookings</h1>
        <p>View and manage your chauffeur reservations</p>
      </div>

      {/* Filters */}
      <div className="bookings-filters">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          Pending
        </button>
        <button
          className={`filter-btn ${filter === 'confirmed' ? 'active' : ''}`}
          onClick={() => setFilter('confirmed')}
        >
          Confirmed
        </button>
        <button
          className={`filter-btn ${filter === 'in_progress' ? 'active' : ''}`}
          onClick={() => setFilter('in_progress')}
        >
          In Progress
        </button>
        <button
          className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
        <button
          className={`filter-btn ${filter === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <h3>No bookings found</h3>
          <p>You haven't made any bookings yet.</p>
          <Link to="/book" className="btn btn-primary">Book Your First Ride</Link>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => (
            <div key={booking.id} className="booking-card">
              <div className="booking-header">
                <div className="booking-ref">
                  <span className="ref-label">Booking</span>
                  <span className="ref-number">{booking.booking_reference}</span>
                </div>
                <span className={`badge badge-${booking.status}`}>
                  {booking.status.replace('_', ' ')}
                </span>
              </div>

              <div className="booking-body">
                <div className="booking-route">
                  <div className="route-point">
                    <span className="route-marker pickup"></span>
                    <div>
                      <span className="route-label">Pickup</span>
                      <span className="route-address">{booking.pickup_address}</span>
                    </div>
                  </div>
                  <div className="route-line"></div>
                  <div className="route-point">
                    <span className="route-marker dropoff"></span>
                    <div>
                      <span className="route-label">Dropoff</span>
                      <span className="route-address">{booking.dropoff_address}</span>
                    </div>
                  </div>
                </div>

                <div className="booking-details">
                  <div className="detail-item">
                    <span className="detail-icon">📅</span>
                    <span>{formatDate(booking.pickup_datetime)}</span>
                  </div>
                  {booking.vehicle_make && (
                    <div className="detail-item">
                      <span className="detail-icon">{vehicleTypeIcons[booking.vehicle_type] || '🚗'}</span>
                      <span>{booking.vehicle_make} {booking.vehicle_model}</span>
                    </div>
                  )}
                  {booking.driver_first_name && (
                    <div className="detail-item">
                      <span className="detail-icon">👤</span>
                      <span>{booking.driver_first_name} {booking.driver_last_name}</span>
                    </div>
                  )}
                  <div className="detail-item">
                    <span className="detail-icon">👥</span>
                    <span>{booking.passenger_count} passenger{booking.passenger_count > 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>

              <div className="booking-footer">
                <div className="booking-price">
                  <span className="price-label">Total</span>
                  <span className="price-value">${booking.total_amount?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="booking-actions">
                  <Link to={`/bookings/${booking.id}`} className="btn btn-secondary btn-sm">
                    View Details
                  </Link>
                  {['pending', 'confirmed'].includes(booking.status) && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => cancelBooking(booking.id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookings;
