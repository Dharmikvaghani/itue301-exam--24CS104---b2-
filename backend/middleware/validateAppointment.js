const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

// Validates POST /api/v1/appointments body BEFORE any database call
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // 1. Validate doctorId is a valid MongoDB ObjectId
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId.',
    });
  }

  // 2. Validate date is present, valid, and not in the past (compared at UTC midnight)
  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required.',
    });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date format.',
    });
  }

  // Normalize both input date and today's date to UTC midnight
  const bookingDateUTC = new Date(
    Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate())
  );
  const now = new Date();
  const todayUTC = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  if (bookingDateUTC < todayUTC) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  // 3. Validate timeSlot is one of the 8 allowed morning slots
  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  // 4. Validate visitType if provided (defaults to 'in-person' in schema)
  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid visitType. Allowed values: 'in-person' or 'video'.",
    });
  }

  next();
};

module.exports = validateAppointment;
