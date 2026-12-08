const express = require('express');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors - Public list of doctors (cached for 60s via node-cache)
router.get('/', async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/doctors/:id - Toggle doctor isAvailable and invalidate cache (Doctor only)
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate cached doctors list so next GET returns fresh availability
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable}.`,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
