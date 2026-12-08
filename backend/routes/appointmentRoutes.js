const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

// Forward-only status transition map
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// Normalize any date string/object to UTC midnight so same-day bookings compare equal
const toUTCMidnight = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// POST /api/v1/appointments - Book an appointment (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;
      const normalizedDate = toUTCMidnight(date);

      // (a) Check doctor exists and is available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable.',
        });
      }

      // (b) Check for slot clash (non-cancelled appointment for same doctor, date, timeSlot)
      const existingClash = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existingClash) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor.',
        });
      }

      // (c) Compute fee on the server (80% rounded to nearest rupee for video visits)
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      // (d) Generate unique appointment number
      const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

      // (e) Save appointment
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      // Emit background event without awaiting the 2-second SMS reminder
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: normalizedDate.toISOString().split('T')[0],
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        message: 'Appointment booked successfully.',
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my - List logged-in patient's appointments (newest date first)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel - Cancel own appointment (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    // Only the patient who owns this appointment can cancel it
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status - Move appointment to next forward status (Doctor only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const allowedNext = NEXT_STATUS[appointment.status];
    if (!allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status '${appointment.status}' cannot be advanced further.`,
      });
    }

    // If client explicitly sends a target status, verify it matches the next forward step
    if (req.body && req.body.status && req.body.status !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition. Allowed next status from '${appointment.status}' is '${allowedNext}'.`,
      });
    }

    appointment.status = allowedNext;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${appointment.status}'.`,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
