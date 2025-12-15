import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import './Admin.css';

const AdminVehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    license_plate: '',
    vehicle_type: 'sedan',
    capacity: 4,
    hourly_rate: 75,
    status: 'available',
    driver_id: ''
  });

  const vehicleTypes = ['sedan', 'suv', 'luxury', 'van', 'limousine'];
  const vehicleTypeIcons = {
    sedan: '🚗',
    suv: '🚙',
    luxury: '✨',
    van: '🚐',
    limousine: '🎩'
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [vehiclesRes, driversRes] = await Promise.all([
        api.get('/admin/vehicles'),
        api.get('/admin/drivers')
      ]);
      setVehicles(vehiclesRes.data);
      setDrivers(driversRes.data);
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'year' || name === 'capacity' || name === 'hourly_rate'
        ? parseFloat(value)
        : value
    });
  };

  const openModal = (vehicle = null) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setFormData({
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        color: vehicle.color,
        license_plate: vehicle.license_plate,
        vehicle_type: vehicle.vehicle_type,
        capacity: vehicle.capacity,
        hourly_rate: vehicle.hourly_rate,
        status: vehicle.status,
        driver_id: vehicle.driver_id || ''
      });
    } else {
      setEditingVehicle(null);
      setFormData({
        make: '',
        model: '',
        year: new Date().getFullYear(),
        color: '',
        license_plate: '',
        vehicle_type: 'sedan',
        capacity: 4,
        hourly_rate: 75,
        status: 'available',
        driver_id: ''
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const submitData = {
      ...formData,
      driver_id: formData.driver_id ? parseInt(formData.driver_id) : null
    };

    try {
      if (editingVehicle) {
        await api.put(`/admin/vehicles/${editingVehicle.id}`, submitData);
      } else {
        await api.post('/admin/vehicles', submitData);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save vehicle');
    }
  };

  const deleteVehicle = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      await api.delete(`/admin/vehicles/${id}`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete vehicle');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/admin/vehicles/${id}`, { status });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Manage Fleet</h1>
        <p>Add, edit, and manage your vehicle fleet</p>
      </div>

      <div className="admin-actions">
        <div></div>
        <button className="btn btn-primary" onClick={() => openModal()}>
          + Add Vehicle
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading vehicles...</div>
      ) : (
        <div className="admin-table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Type</th>
                <th>License Plate</th>
                <th>Capacity</th>
                <th>Rate</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>
                    <div className="vehicle-cell">
                      <span className="vehicle-icon">{vehicleTypeIcons[vehicle.vehicle_type]}</span>
                      <div>
                        <div className="vehicle-name">{vehicle.make} {vehicle.model}</div>
                        <div className="text-muted">{vehicle.year} • {vehicle.color}</div>
                      </div>
                    </div>
                  </td>
                  <td className="capitalize">{vehicle.vehicle_type}</td>
                  <td className="mono">{vehicle.license_plate}</td>
                  <td>{vehicle.capacity} seats</td>
                  <td className="amount">{formatCurrency(vehicle.hourly_rate)}/hr</td>
                  <td>
                    {vehicle.driver_first_name ? (
                      `${vehicle.driver_first_name} ${vehicle.driver_last_name}`
                    ) : (
                      <span className="text-muted">Unassigned</span>
                    )}
                  </td>
                  <td>
                    <select
                      className="status-select"
                      value={vehicle.status}
                      onChange={(e) => updateStatus(vehicle.id, e.target.value)}
                    >
                      <option value="available">Available</option>
                      <option value="in_use">In Use</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="action-btn"
                        title="Edit"
                        onClick={() => openModal(vehicle)}
                      >
                        ✏️
                      </button>
                      <button
                        className="action-btn"
                        title="Delete"
                        onClick={() => deleteVehicle(vehicle.id)}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {vehicles.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty-cell">No vehicles found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Vehicle Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Make</label>
                  <input
                    type="text"
                    name="make"
                    value={formData.make}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g., Mercedes-Benz"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model</label>
                  <input
                    type="text"
                    name="model"
                    value={formData.model}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g., S-Class"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input
                    type="number"
                    name="year"
                    value={formData.year}
                    onChange={handleChange}
                    className="form-input"
                    min="2000"
                    max="2030"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="text"
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g., Black"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">License Plate</label>
                  <input
                    type="text"
                    name="license_plate"
                    value={formData.license_plate}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g., LUX-001"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <select
                    name="vehicle_type"
                    value={formData.vehicle_type}
                    onChange={handleChange}
                    className="form-select"
                    required
                  >
                    {vehicleTypes.map((type) => (
                      <option key={type} value={type}>
                        {vehicleTypeIcons[type]} {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Capacity (seats)</label>
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleChange}
                    className="form-input"
                    min="1"
                    max="20"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hourly Rate ($)</label>
                  <input
                    type="number"
                    name="hourly_rate"
                    value={formData.hourly_rate}
                    onChange={handleChange}
                    className="form-input"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assign Driver</label>
                  <select
                    name="driver_id"
                    value={formData.driver_id}
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="">No driver assigned</option>
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.first_name} {driver.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                {editingVehicle && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="available">Available</option>
                      <option value="in_use">In Use</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVehicles;
