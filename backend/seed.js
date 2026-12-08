require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Seed at least 3 doctors (with one having isAvailable: false)
    const existingDoctors = await Doctor.countDocuments();
    if (existingDoctors === 0) {
      await Doctor.insertMany([
        {
          name: 'Dr. Ananya Sharma',
          specialization: 'Cardiology',
          consultationFee: 500,
          isAvailable: true,
        },
        {
          name: 'Dr. Rajesh Patel',
          specialization: 'Orthopedics',
          consultationFee: 600,
          isAvailable: true,
        },
        {
          name: 'Dr. Meera Nair',
          specialization: 'Dermatology',
          consultationFee: 450,
          isAvailable: true,
        },
        {
          name: 'Dr. Vikram Desai',
          specialization: 'Neurology',
          consultationFee: 800,
          isAvailable: false,
        },
      ]);
      console.log('Seeded 4 doctors (1 unavailable).');
    } else {
      console.log(`Doctors collection already has ${existingDoctors} records.`);
    }

    // Seed a doctor login account (since /register only creates 'patient' accounts)
    const doctorEmail = 'doctor@medislot.com';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Ananya Sharma',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Seeded doctor user account: doctor@medislot.com / Doctor@123');
    }

    await mongoose.disconnect();
    console.log('Seeding completed.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedData();
