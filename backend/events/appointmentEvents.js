const EventEmitter = require('events');

// Custom EventEmitter class for MediSlot appointment lifecycle events
class AppointmentEvents extends EventEmitter {}

// Export a single shared instance so emitters and listeners share the same bus
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
