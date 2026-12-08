const appointmentEvents = require('../events/appointmentEvents');

// Helper returning a promise that resolves after ms milliseconds
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Register listener for 'appointment-booked' event
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    const startTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] start ${startTimestamp} | Appointment: ${appointmentNo} | Doctor: ${doctorName} | Date: ${date} | Slot: ${timeSlot}`
    );

    // Simulate an asynchronous SMS reminder taking 2 seconds
    await delay(2000);

    const doneTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] done ${doneTimestamp} | SMS reminder sent for Appointment ${appointmentNo}`
    );
  } catch (err) {
    // Catch and log errors so background listener never crashes the server
    console.error('[REMINDER] error sending SMS reminder:', err.message);
  }
});
