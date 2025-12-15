import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import './Admin.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setStats(response.data);
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="loading-screen">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Overview of your chauffeur service operations</p>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-content">
            <span className="stat-value">{stats?.bookings?.total || 0}</span>
            <span className="stat-label">Total Bookings</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <span className="stat-value">{formatCurrency(stats?.bookings?.total_revenue)}</span>
            <span className="stat-label">Total Revenue</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <span className="stat-value">{stats?.drivers?.total || 0}</span>
            <span className="stat-label">Total Drivers</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🚗</div>
          <div className="stat-content">
            <span className="stat-value">{stats?.vehicles?.total || 0}</span>
            <span className="stat-label">Total Vehicles</span>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="status-grid">
        {/* Booking Status */}
        <div className="status-card">
          <h3>Booking Status</h3>
          <div className="status-items">
            <div className="status-item">
              <span className="status-dot pending"></span>
              <span className="status-name">Pending</span>
              <span className="status-count">{stats?.bookings?.pending || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot confirmed"></span>
              <span className="status-name">Confirmed</span>
              <span className="status-count">{stats?.bookings?.confirmed || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot in_progress"></span>
              <span className="status-name">In Progress</span>
              <span className="status-count">{stats?.bookings?.in_progress || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot completed"></span>
              <span className="status-name">Completed</span>
              <span className="status-count">{stats?.bookings?.completed || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot cancelled"></span>
              <span className="status-name">Cancelled</span>
              <span className="status-count">{stats?.bookings?.cancelled || 0}</span>
            </div>
          </div>
          <Link to="/admin/bookings" className="card-link">View All Bookings →</Link>
        </div>

        {/* Driver Status */}
        <div className="status-card">
          <h3>Driver Status</h3>
          <div className="status-items">
            <div className="status-item">
              <span className="status-dot available"></span>
              <span className="status-name">Available</span>
              <span className="status-count">{stats?.drivers?.available || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot busy"></span>
              <span className="status-name">Busy</span>
              <span className="status-count">{stats?.drivers?.busy || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot offline"></span>
              <span className="status-name">Offline</span>
              <span className="status-count">{stats?.drivers?.offline || 0}</span>
            </div>
          </div>
          <Link to="/admin/drivers" className="card-link">Manage Drivers →</Link>
        </div>

        {/* Vehicle Status */}
        <div className="status-card">
          <h3>Vehicle Status</h3>
          <div className="status-items">
            <div className="status-item">
              <span className="status-dot available"></span>
              <span className="status-name">Available</span>
              <span className="status-count">{stats?.vehicles?.available || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot in_use"></span>
              <span className="status-name">In Use</span>
              <span className="status-count">{stats?.vehicles?.in_use || 0}</span>
            </div>
            <div className="status-item">
              <span className="status-dot maintenance"></span>
              <span className="status-name">Maintenance</span>
              <span className="status-count">{stats?.vehicles?.maintenance || 0}</span>
            </div>
          </div>
          <Link to="/admin/vehicles" className="card-link">Manage Fleet →</Link>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="recent-bookings">
        <div className="section-header">
          <h2>Recent Bookings</h2>
          <Link to="/admin/bookings" className="btn btn-secondary btn-sm">View All</Link>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Pickup</th>
                <th>Date</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {stats?.recentBookings?.map((booking) => (
                <tr key={booking.id}>
                  <td className="mono">{booking.booking_reference}</td>
                  <td>{booking.customer_first_name} {booking.customer_last_name}</td>
                  <td className="truncate">{booking.pickup_address}</td>
                  <td>{formatDate(booking.pickup_datetime)}</td>
                  <td>
                    <span className={`badge badge-${booking.status}`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="amount">{formatCurrency(booking.total_amount)}</td>
                </tr>
              ))}
              {(!stats?.recentBookings || stats.recentBookings.length === 0) && (
                <tr>
                  <td colSpan="6" className="empty-cell">No recent bookings</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
