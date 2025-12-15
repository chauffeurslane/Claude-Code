import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import './Admin.css';

const AdminDrivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    license_number: '',
    license_expiry: '',
    status: 'available'
  });

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      const response = await api.get('/admin/drivers');
      setDrivers(response.data);
    } catch (err) {
      setError('Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const openModal = (driver = null) => {
    if (driver) {
      setEditingDriver(driver);
      setFormData({
        first_name: driver.first_name,
        last_name: driver.last_name,
        email: driver.email,
        phone: driver.phone,
        license_number: driver.license_number,
        license_expiry: driver.license_expiry?.split('T')[0] || '',
        status: driver.status
      });
    } else {
      setEditingDriver(null);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        license_number: '',
        license_expiry: '',
        status: 'available'
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (editingDriver) {
        await api.put(`/admin/drivers/${editingDriver.id}`, formData);
      } else {
        await api.post('/admin/drivers', formData);
      }
      setShowModal(false);
      fetchDrivers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save driver');
    }
  };

  const deleteDriver = async (id) => {
    if (!window.confirm('Are you sure you want to delete this driver?')) return;

    try {
      await api.delete(`/admin/drivers/${id}`);
      fetchDrivers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete driver');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/admin/drivers/${id}`, { status });
      fetchDrivers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Manage Drivers</h1>
        <p>Add, edit, and manage your chauffeur team</p>
      </div>

      <div className="admin-actions">
        <div></div>
        <button className="btn btn-primary" onClick={() => openModal()}>
          + Add Driver
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading drivers...</div>
      ) : (
        <div className="admin-table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Contact</th>
                <th>License</th>
                <th>Vehicle</th>
                <th>Rating</th>
                <th>Trips</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.id}>
                  <td>
                    <div className="driver-cell">
                      <div className="driver-avatar">👤</div>
                      <div>
                        <div className="driver-name">{driver.first_name} {driver.last_name}</div>
                        <div className="text-muted">ID: {driver.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{driver.email}</div>
                    <div className="text-muted">{driver.phone}</div>
                  </td>
                  <td>
                    <div>{driver.license_number}</div>
                    <div className="text-muted">
                      Exp: {new Date(driver.license_expiry).toLocaleDateString()}
                    </div>
                  </td>
                  <td>
                    {driver.make ? (
                      <div>
                        {driver.make} {driver.model}
                        <div className="text-muted">{driver.license_plate}</div>
                      </div>
                    ) : (
                      <span className="text-muted">No vehicle</span>
                    )}
                  </td>
                  <td>
                    <span className="rating">
                      {'★'.repeat(Math.round(driver.rating || 0))}
                      {'☆'.repeat(5 - Math.round(driver.rating || 0))}
                      <span className="rating-value">{driver.rating?.toFixed(1) || 'N/A'}</span>
                    </span>
                  </td>
                  <td>{driver.total_trips || 0}</td>
                  <td>
                    <select
                      className="status-select"
                      value={driver.status}
                      onChange={(e) => updateStatus(driver.id, e.target.value)}
                    >
                      <option value="available">Available</option>
                      <option value="busy">Busy</option>
                      <option value="offline">Offline</option>
                    </select>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="action-btn"
                        title="Edit"
                        onClick={() => openModal(driver)}
                      >
                        ✏️
                      </button>
                      <button
                        className="action-btn"
                        title="Delete"
                        onClick={() => deleteDriver(driver.id)}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {drivers.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty-cell">No drivers found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Driver Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingDriver ? 'Edit Driver' : 'Add New Driver'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input
                    type="text"
                    name="license_number"
                    value={formData.license_number}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    name="license_expiry"
                    value={formData.license_expiry}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              {editingDriver && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDriver ? 'Update Driver' : 'Add Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDrivers;
