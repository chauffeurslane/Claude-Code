import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Home.css';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVehicleTypes = async () => {
      try {
        const response = await api.get('/vehicles/types');
        setVehicleTypes(response.data);
      } catch (error) {
        console.error('Error fetching vehicle types:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicleTypes();
  }, []);

  const vehicleTypeInfo = {
    sedan: { icon: '🚗', name: 'Sedan', desc: 'Comfortable and economical' },
    suv: { icon: '🚙', name: 'SUV', desc: 'Spacious and versatile' },
    luxury: { icon: '✨', name: 'Luxury', desc: 'Premium experience' },
    van: { icon: '🚐', name: 'Van', desc: 'Group travel solution' },
    limousine: { icon: '🎩', name: 'Limousine', desc: 'Ultimate elegance' }
  };

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Experience <span className="highlight">Luxury</span> Travel
          </h1>
          <p className="hero-subtitle">
            Professional chauffeur services for executives, events, and special occasions.
            Travel in style with our premium fleet.
          </p>
          <div className="hero-actions">
            {isAuthenticated ? (
              <Link to="/book" className="btn btn-primary btn-lg">
                Book Your Ride
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Get Started
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="hero-decoration">
          <div className="hero-car">🚘</div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="section-header">
          <h2>Why Choose Elite Chauffeur?</h2>
          <p>Premium service, professional drivers, luxury vehicles</p>
        </div>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">👔</div>
            <h3>Professional Drivers</h3>
            <p>Experienced, licensed chauffeurs with excellent service records</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🚗</div>
            <h3>Premium Fleet</h3>
            <p>Well-maintained luxury vehicles for every occasion</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⏰</div>
            <h3>24/7 Availability</h3>
            <p>Book anytime, anywhere - we're always ready to serve</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h3>Safe & Reliable</h3>
            <p>Your safety is our priority with fully insured vehicles</p>
          </div>
        </div>
      </section>

      {/* Fleet Section */}
      <section className="fleet">
        <div className="section-header">
          <h2>Our Fleet</h2>
          <p>Choose from our diverse range of premium vehicles</p>
        </div>
        {loading ? (
          <p className="loading-text">Loading fleet...</p>
        ) : (
          <div className="fleet-grid">
            {vehicleTypes.map((type) => {
              const info = vehicleTypeInfo[type.vehicle_type] || {};
              return (
                <div key={type.vehicle_type} className="fleet-card">
                  <div className="fleet-icon">{info.icon}</div>
                  <h3>{info.name}</h3>
                  <p className="fleet-desc">{info.desc}</p>
                  <div className="fleet-details">
                    <span className="fleet-price">
                      From ${type.min_rate}/hr
                    </span>
                    <span className="fleet-capacity">
                      Up to {type.max_capacity} passengers
                    </span>
                  </div>
                  <span className="fleet-available">
                    {type.available_count} available
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="cta-content">
          <h2>Ready to Experience Luxury?</h2>
          <p>Book your chauffeur service today and travel in style</p>
          {isAuthenticated ? (
            <Link to="/book" className="btn btn-primary btn-lg">
              Book Now
            </Link>
          ) : (
            <Link to="/register" className="btn btn-primary btn-lg">
              Create Account
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;
