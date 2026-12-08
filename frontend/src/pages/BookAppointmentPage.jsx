import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  // Fetch doctor list with consultation fees on mount
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axiosClient.get('/doctors');
        const list = res.data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
      } catch (err) {
        setError('Failed to load doctors. Please refresh the page.');
      } finally {
        setLoadingDoctors(false);
      }
    };
    fetchDoctors();
  }, []);

  // Derive payable fee during render from selected doctor and visitType (no separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);

    if (!doctorId || !date || !timeSlot) {
      setError('Please select a doctor, date, and time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosClient.post(
        '/appointments',
        { doctorId, date, timeSlot, visitType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBookedInfo(res.data.appointment);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        err.response?.data?.message || 'Unable to book appointment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Book an Appointment</h2>
        <p className="subtitle">
          Select a doctor, date, morning time slot, and visit type.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {bookedInfo && (
          <div className="alert alert-success">
            Appointment booked! Your Appointment No:{' '}
            <strong>{bookedInfo.appointmentNo}</strong> (Fee: ₹{bookedInfo.fee})
          </div>
        )}

        {loadingDoctors ? (
          <div className="loading-box">Loading doctors...</div>
        ) : (
          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label htmlFor="doctor">Doctor</label>
              <select
                id="doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Select Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">Time Slot</label>
              <select
                id="timeSlot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">In-Person (100% fee)</option>
                <option value="video">Video Consultation (80% fee)</option>
              </select>
            </div>

            <div className="fee-preview">
              Payable fee: <strong>₹{payableFee !== null ? payableFee : '__'}</strong>
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default BookAppointmentPage;
