import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import './BookingDetails.css';

const BookingDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [review, setReview] = useState({ rating: 5, feedback: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const fetchBooking = async () => {
    try {
      const response = await api.get(`/bookings/${id}`);
      setBooking(response.data);
    } catch (err) {
      setError('Booking not found');
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async () => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      await api.delete(`/bookings/${id}`);
      navigate('/my-bookings');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await api.post(`/bookings/${id}/review`, review);
      setShowReviewModal(false);
      fetchBooking();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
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

  if (loading) {
    return <div className="loading-screen">Loading booking details...</div>;
  }

  if (error || !booking) {
    return (
      <div className="error-state">
        <h2>Booking Not Found</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={() => navigate('/my-bookings')}>
          Back to Bookings
        </button>
      </div>
    );
  }

  return (
    <div className="booking-details-page">
      <button className="back-btn" onClick={() => navigate('/my-bookings')}>
        ← Back to My Bookings
      </button>

      <div className="booking-details-header">
        <div>
          <span className="booking-ref">{booking.booking_reference}</span>
          <h1>Booking Details</h1>
        </div>
        <span className={`badge badge-${booking.status} badge-lg`}>
          {booking.status.replace('_', ' ')}
        </span>
      </div>

      <div className="details-grid">
        {/* Trip Information */}
        <div className="details-card">
          <h2>Trip Information</h2>
          <div className="trip-route">
            <div className="route-item">
              <div className="route-icon pickup">📍</div>
              <div>
                <span className="route-label">Pickup Location</span>
                <span className="route-value">{booking.pickup_address}</span>
              </div>
            </div>
            <div className="route-connector"></div>
            <div className="route-item">
              <div className="route-icon dropoff">🏁</div>
              <div>
                <span className="route-label">Dropoff Location</span>
                <span className="route-value">{booking.dropoff_address}</span>
              </div>
            </div>
          </div>

          <div className="trip-info-grid">
            <div className="info-item">
              <span className="info-label">Date & Time</span>
              <span className="info-value">{formatDate(booking.pickup_datetime)}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Duration</span>
              <span className="info-value">{booking.estimated_duration} hour{booking.estimated_duration > 1 ? 's' : ''}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Passengers</span>
              <span className="info-value">{booking.passenger_count}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Created</span>
              <span className="info-value">{new Date(booking.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          {booking.special_requests && (
            <div className="special-requests">
              <span className="info-label">Special Requests</span>
              <p>{booking.special_requests}</p>
            </div>
          )}
        </div>

        {/* Vehicle & Driver */}
        <div className="details-card">
          <h2>Vehicle & Driver</h2>

          {booking.vehicle_make ? (
            <div className="vehicle-section">
              <div className="vehicle-display">
                <span className="vehicle-icon">{vehicleTypeIcons[booking.vehicle_type] || '🚗'}</span>
                <div>
                  <h3>{booking.vehicle_make} {booking.vehicle_model}</h3>
                  <p className="vehicle-type">{booking.vehicle_type}</p>
                  <p className="vehicle-plate">{booking.license_plate} • {booking.vehicle_color}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="no-assignment">Vehicle will be assigned</p>
          )}

          {booking.driver_first_name ? (
            <div className="driver-section">
              <div className="driver-display">
                <div className="driver-avatar">👤</div>
                <div>
                  <h3>{booking.driver_first_name} {booking.driver_last_name}</h3>
                  {booking.driver_rating && (
                    <p className="driver-rating">
                      {'★'.repeat(Math.round(booking.driver_rating))}
                      {'☆'.repeat(5 - Math.round(booking.driver_rating))}
                      <span>{booking.driver_rating.toFixed(1)}</span>
                    </p>
                  )}
                  {booking.driver_phone && (
                    <p className="driver-contact">📞 {booking.driver_phone}</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="no-assignment">Driver will be assigned</p>
          )}
        </div>

        {/* Payment */}
        <div className="details-card payment-card">
          <h2>Payment Summary</h2>
          <div className="payment-details">
            <div className="payment-row">
              <span>Estimated Cost</span>
              <span>${booking.total_amount?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="payment-row">
              <span>Payment Status</span>
              <span className={`badge badge-${booking.payment_status}`}>
                {booking.payment_status}
              </span>
            </div>
            <div className="payment-total">
              <span>Total</span>
              <span className="total-amount">${booking.total_amount?.toFixed(2) || '0.00'}</span>
            </div>
          </div>
        </div>

        {/* Review */}
        {booking.status === 'completed' && (
          <div className="details-card">
            <h2>Your Review</h2>
            {booking.rating ? (
              <div className="review-display">
                <div className="review-rating">
                  {'★'.repeat(booking.rating)}{'☆'.repeat(5 - booking.rating)}
                </div>
                {booking.feedback && <p className="review-feedback">{booking.feedback}</p>}
              </div>
            ) : (
              <div className="no-review">
                <p>Share your experience with this ride</p>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowReviewModal(true)}
                >
                  Write a Review
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      {['pending', 'confirmed'].includes(booking.status) && (
        <div className="booking-actions-bar">
          <button className="btn btn-danger" onClick={cancelBooking}>
            Cancel Booking
          </button>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rate Your Experience</h2>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <form onSubmit={submitReview}>
              <div className="form-group">
                <label className="form-label">Rating</label>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${star <= review.rating ? 'active' : ''}`}
                      onClick={() => setReview({ ...review, rating: star })}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Feedback (optional)</label>
                <textarea
                  className="form-input form-textarea"
                  value={review.feedback}
                  onChange={(e) => setReview({ ...review, feedback: e.target.value })}
                  placeholder="Tell us about your experience..."
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowReviewModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingDetails;
