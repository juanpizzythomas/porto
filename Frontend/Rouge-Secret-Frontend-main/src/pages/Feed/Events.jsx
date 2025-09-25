import React, { useState, useEffect } from 'react';
import { socialAPI } from '../../utils/api';
import { Loading } from '../../layouts/common';
import './Events.css';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await socialAPI.getEvents();
        if (response && response.data) {
          setEvents(response.data.events || []);
        }
      } catch (error) {
        setError('Failed to load events');
        console.error('Error fetching events:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="events-container">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="events-container">
        <div className="error-message">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="events-container">
      <div className="events-header">
        <h1>Events</h1>
        <p>Discover and join exciting events</p>
      </div>
      
      <div className="events-content">
        {events.length === 0 ? (
          <div className="no-events">
            <p>No events found. Check back later for new events!</p>
          </div>
        ) : (
          <div className="events-grid">
            {events.map((event) => (
              <div key={event.id} className="event-card">
                <div className="event-image">
                  <img
                    src={event.image || 'https://via.placeholder.com/300x200?text=Event'}
                    alt={event.title}
                  />
                </div>
                <div className="event-info">
                  <h3>{event.title}</h3>
                  <p className="event-description">{event.description}</p>
                  <div className="event-meta">
                    <span className="event-date">
                      📅 {new Date(event.date).toLocaleDateString()}
                    </span>
                    <span className="event-location">
                      📍 {event.location || 'Location TBD'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Events; 