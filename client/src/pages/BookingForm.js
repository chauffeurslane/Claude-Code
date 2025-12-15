import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './BookingForm.css';

const BookingForm = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    pickup_address: '',
    dropoff_address: '',
    pickup_datetime: '',
    vehicle_id: '',
    passenger_count: 1,
    estimated_duration: 2,
    special_requests: ''
  });

  const [selectedVehicle, setSelectedVehicle] = useState(null);

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await api.get('/vehicles?status=available');
      setVehicles(response.data);
    } catch (err) {
      setError('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError('');
  };

  const selectVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    setFormData({ ...formData, vehicle_id: vehicle.id });
  };

  const calculateCost = () => {
    if (!selectedVehicle) return 0;
    return (selectedVehicle.hourly_rate * formData.estimated_duration).toFixed(2);
  };

  const validateStep1 = () => {
    if (!formData.pickup_address || !formData.dropoff_address) {
      setError('Please fill in pickup and dropoff addresses');
      return false;
    }
    if (!formData.pickup_datetime) {
      setError('Please select a pickup date and time');
      return false;
    }
    // Ensure pickup is in the future
    if (new Date(formData.pickup_datetime) <= new Date()) {
      setError('Pickup time must be in the future');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.vehicle_id) {
      setError('Please select a vehicle');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    setError('');
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const prevStep = () => {
    setError('');
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await api.post('/bookings', formData);
      setSuccess(`Booking created! Reference: ${response.data.booking.booking_reference}`);
      setTimeout(() => {
        navigate('/my-bookings');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const vehicleTypeIcons = {
    sedan: '🚗',
    suv: '🚙',
    luxury: '✨',
    van: '🚐',
    limousine: '🎩'
  };

  // Get minimum datetime (1 hour from now)
  const minDateTime = new Date(Date.now() + 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);

  if (loading) {
    return <div className="loading-screen">Loading vehicles...</div>;
  }

  return (
    <div className="booking-page">
      <div className="page-header">
        <h1>Book Your Ride</h1>
        <p>Complete the form below to reserve your chauffeur service</p>
      </div>

      {/* Progress Steps */}
      <div className="booking-progress">
        <div className={`progress-step ${step >= 1 ? 'active' : ''}`}>
          <div className="step-number">1</div>
          <span>Trip Details</span>
        </div>
        <div className="progress-line"></div>
        <div className={`progress-step ${step >= 2 ? 'active' : ''}`}>
          <div className="step-number">2</div>
          <span>Select Vehicle</span>
        </div>
        <div className="progress-line"></div>
        <div className={`progress-step ${step >= 3 ? 'active' : ''}`}>
          <div className="step-number">3</div>
          <span>Confirm</span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="booking-form-container">
        <form onSubmit={handleSubmit}>
          {/* Step 1: Trip Details */}
          {step === 1 && (
            <div className="form-step">
              <h2>Trip Details</h2>

              <div className="form-group">
                <label className="form-label">Pickup Address</label>
                <input
                  type="text"
                  name="pickup_address"
                  value={formData.pickup_address}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter pickup location"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Dropoff Address</label>
                <input
                  type="text"
                  name="dropoff_address"
                  value={formData.dropoff_address}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter destination"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Pickup Date & Time</label>
                  <input
                    type="datetime-local"
                    name="pickup_datetime"
                    value={formData.pickup_datetime}
                    onChange={handleChange}
                    className="form-input"
                    min={minDateTime}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Duration (hours)</label>
                  <select
                    name="estimated_duration"
                    value={formData.estimated_duration}
                    onChange={handleChange}
                    className="form-select"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((h) => (
                      <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Number of Passengers</label>
                <select
                  name="passenger_count"
                  value={formData.passenger_count}
                  onChange={handleChange}
                  className="form-select"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                    <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-primary" onClick={nextStep}>
                  Continue to Vehicle Selection
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Vehicle Selection */}
          {step === 2 && (
            <div className="form-step">
              <h2>Select Your Vehicle</h2>
              <p className="step-subtitle">
                Choose a vehicle that accommodates {formData.passenger_count} passenger{formData.passenger_count > 1 ? 's' : ''}
              </p>

              <div className="vehicles-grid">
                {vehicles
                  .filter((v) => v.capacity >= formData.passenger_count)
                  .map((vehicle) => (
                    <div
                      key={vehicle.id}
                      className={`vehicle-card ${selectedVehicle?.id === vehicle.id ? 'selected' : ''}`}
                      onClick={() => selectVehicle(vehicle)}
                    >
                      <div className="vehicle-icon">
                        {vehicleTypeIcons[vehicle.vehicle_type] || '🚗'}
                      </div>
                      <div className="vehicle-info">
                        <h3>{vehicle.make} {vehicle.model}</h3>
                        <p className="vehicle-type">{vehicle.vehicle_type}</p>
                        <p className="vehicle-details">
                          {vehicle.color} • {vehicle.year} • {vehicle.capacity} seats
                        </p>
                        {vehicle.driver_first_name && (
                          <p className="vehicle-driver">
                            Driver: {vehicle.driver_first_name} {vehicle.driver_last_name}
                            {vehicle.driver_rating && ` (${vehicle.driver_rating.toFixed(1)} ★)`}
                          </p>
                        )}
                      </div>
                      <div className="vehicle-price">
                        <span className="price">${vehicle.hourly_rate}</span>
                        <span className="per-hour">/hour</span>
                      </div>
                    </div>
                  ))}
              </div>

              {vehicles.filter((v) => v.capacity >= formData.passenger_count).length === 0 && (
                <div className="empty-state">
                  <p>No vehicles available for {formData.passenger_count} passengers</p>
                </div>
              )}

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={prevStep}>
                  Back
                </button>
                <button type="button" className="btn btn-primary" onClick={nextStep}>
                  Continue to Confirmation
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && (
            <div className="form-step">
              <h2>Confirm Your Booking</h2>

              <div className="booking-summary">
                <div className="summary-section">
                  <h3>Trip Details</h3>
                  <div className="summary-item">
                    <span className="label">From:</span>
                    <span className="value">{formData.pickup_address}</span>
                  </div>
                  <div className="summary-item">
                    <span className="label">To:</span>
                    <span className="value">{formData.dropoff_address}</span>
                  </div>
                  <div className="summary-item">
                    <span className="label">Date & Time:</span>
                    <span className="value">
                      {new Date(formData.pickup_datetime).toLocaleString()}
                    </span>
                  </div>
                  <div className="summary-item">
                    <span className="label">Duration:</span>
                    <span className="value">{formData.estimated_duration} hour{formData.estimated_duration > 1 ? 's' : ''}</span>
                  </div>
                  <div className="summary-item">
                    <span className="label">Passengers:</span>
                    <span className="value">{formData.passenger_count}</span>
                  </div>
                </div>

                {selectedVehicle && (
                  <div className="summary-section">
                    <h3>Vehicle</h3>
                    <div className="summary-vehicle">
                      <span className="vehicle-emoji">{vehicleTypeIcons[selectedVehicle.vehicle_type]}</span>
                      <div>
                        <p className="vehicle-name">{selectedVehicle.make} {selectedVehicle.model}</p>
                        <p className="vehicle-details">{selectedVehicle.color} • {selectedVehicle.license_plate}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="summary-section">
                  <h3>Special Requests</h3>
                  <textarea
                    name="special_requests"
                    value={formData.special_requests}
                    onChange={handleChange}
                    className="form-input form-textarea"
                    placeholder="Any special requirements? (e.g., child seat, wheelchair access, extra stops)"
                  />
                </div>

                <div className="summary-total">
                  <span>Estimated Total:</span>
                  <span className="total-amount">${calculateCost()}</span>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={prevStep}>
                  Back
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default BookingForm;
