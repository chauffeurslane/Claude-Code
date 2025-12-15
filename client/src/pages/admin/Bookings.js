import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import './Admin.css';

const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState('');

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? `?status=${filter}` : '';
      const [bookingsRes, driversRes] = await Promise.all([
        api.get(`/admin/bookings${params}`),
        api.get('/admin/drivers')
      ]);
      setBookings(bookingsRes.data);
      setDrivers(driversRes.data.filter(d => d.status === 'available'));
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const handleAssignDriver = async () => {
    if (!selectedDriver) {
      setError('Please select a driver');
      return;
    }

    try {
      await api.patch(`/admin/bookings/${selectedBooking.id}/assign`, {
        driver_id: parseInt(selectedDriver)
      });
      setShowAssignModal(false);
      setSelectedBooking(null);
      setSelectedDriver('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign driver');
    }
  };

  const updateStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Manage Bookings</h1>
        <p>View and manage all chauffeur bookings</p>
      </div>

      {/* Filters */}
      <div className="admin-actions">
        <div className="bookings-filters">
          {['all', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              className={`filter-btn ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status === 'all' ? 'All' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading bookings...</div>
      ) : (
        <div className="admin-table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Route</th>
                <th>Date/Time</th>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="mono">{booking.booking_reference}</td>
                  <td>
                    <div>{booking.customer_first_name} {booking.customer_last_name}</div>
                    <div className="text-muted">{booking.customer_email}</div>
                  </td>
                  <td>
                    <div className="route-cell">
                      <span className="from">{booking.pickup_address.substring(0, 25)}...</span>
                      <span className="arrow">→</span>
                      <span className="to">{booking.dropoff_address.substring(0, 25)}...</span>
                    </div>
                  </td>
                  <td>{formatDate(booking.pickup_datetime)}</td>
                  <td>
                    {booking.driver_first_name ? (
                      `${booking.driver_first_name} ${booking.driver_last_name}`
                    ) : (
                      <span className="text-muted">Not assigned</span>
                    )}
                  </td>
                  <td>
                    {booking.make ? (
                      `${booking.make} ${booking.model}`
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-${booking.status}`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="amount">{formatCurrency(booking.total_amount)}</td>
                  <td>
                    <div className="action-buttons">
                      <Link to={`/bookings/${booking.id}`} className="action-btn" title="View">
                        👁️
                      </Link>
                      {booking.status === 'pending' && !booking.driver_id && (
                        <button
                          className="action-btn"
                          title="Assign Driver"
                          onClick={() => {
                            setSelectedBooking(booking);
                            setShowAssignModal(true);
                          }}
                        >
                          👤
                        </button>
                      )}
                      {booking.status === 'confirmed' && (
                        <button
                          className="action-btn"
                          title="Start Trip"
                          onClick={() => updateStatus(booking.id, 'in_progress')}
                        >
                          ▶️
                        </button>
                      )}
                      {booking.status === 'in_progress' && (
                        <button
                          className="action-btn"
                          title="Complete"
                          onClick={() => updateStatus(booking.id, 'completed')}
                        >
                          ✅
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan="9" className="empty-cell">No bookings found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Driver Modal */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Driver</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="mb-1">
                <strong>Booking:</strong> {selectedBooking?.booking_reference}
              </p>
              <p className="mb-2 text-muted">
                {selectedBooking?.pickup_address} → {selectedBooking?.dropoff_address}
              </p>
              <div className="form-group">
                <label className="form-label">Select Driver</label>
                <select
                  className="form-select"
                  value={selectedDriver}
                  onChange={(e) => setSelectedDriver(e.target.value)}
                >
                  <option value="">Choose a driver...</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.first_name} {driver.last_name} - {driver.vehicle_make} {driver.vehicle_model} ({driver.rating?.toFixed(1)} ★)
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleAssignDriver}>
                Assign Driver
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookings;
