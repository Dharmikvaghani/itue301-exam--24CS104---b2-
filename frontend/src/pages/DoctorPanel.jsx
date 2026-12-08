import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

function DoctorPanel() {
  const { token, role } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [appointmentId, setAppointmentId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    const fetchDoctors = async () => {
      try {
        const res = await axiosClient.get('/doctors');
        setDoctors(res.data.doctors || []);
      } catch (err) {
        setError('Failed to load doctors list.');
      }
    };
    fetchDoctors();
  }, [role]);

  // Redirect non-doctor users to /my-appointments
  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (id) => {
    setError('');
    setMessage('');
    try {
      const res = await axiosClient.patch(
        `/doctors/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!appointmentId.trim()) {
      setError('Please enter an Appointment ID.');
      return;
    }
    try {
      const res = await axiosClient.patch(
        `/appointments/${appointmentId.trim()}/status`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(res.data.message);
      setAppointmentId('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to advance status.');
    }
  };

  return (
    <div className="page-container">
      <h2>Doctor Panel</h2>
      <p className="subtitle">
        Manage doctor availability and advance patient visit statuses.
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="doctor-section">
        <h3>Doctor Availability</h3>
        <div className="cards-grid">
          {doctors.map((doc) => (
            <div key={doc._id} className="appointment-card">
              <h4>{doc.name}</h4>
              <p>{doc.specialization}</p>
              <p>Fee: ₹{doc.consultationFee}</p>
              <p>
                Status:{' '}
                <strong>{doc.isAvailable ? 'Available' : 'Unavailable'}</strong>
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleToggleAvailability(doc._id)}
              >
                Toggle Availability
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="doctor-section">
        <h3>Advance Appointment Status</h3>
        <p className="subtitle">
          Transitions forward: booked → checked-in → in-consultation → completed
        </p>
        <form onSubmit={handleAdvanceStatus} className="inline-form">
          <input
            type="text"
            value={appointmentId}
            onChange={(e) => setAppointmentId(e.target.value)}
            placeholder="Enter Appointment ObjectId"
          />
          <button type="submit" className="btn-primary">
            Advance Status
          </button>
        </form>
      </div>
    </div>
  );
}

export default DoctorPanel;
