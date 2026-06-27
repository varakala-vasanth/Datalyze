/**
 * Seed script to create a librarian account directly in the database.
 * Usage: npm run seed
 *
 * This script bypasses the /api/auth/register endpoint (which only allows 'member' role).
 * Run this once to create your initial librarian account.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const connectDB = require('../src/config/db');

const LIBRARIAN = {
  name: 'Head Librarian',
  email: 'librarian@library.com',
  password: 'librarian123',
  role: 'librarian',
};

const seedLibrarian = async () => {
  try {
    await connectDB();

    // Check if a librarian with this email already exists
    const existing = await User.findOne({ email: LIBRARIAN.email });
    if (existing) {
      console.log(`Librarian already exists: ${LIBRARIAN.email}`);
      process.exit(0);
    }

    const librarian = await User.create(LIBRARIAN);
    console.log('✅ Librarian created successfully!');
    console.log(`   Email   : ${librarian.email}`);
    console.log(`   Password: ${LIBRARIAN.password}`);
    console.log(`   Role    : ${librarian.role}`);
    console.log('\nYou can now login at POST /api/auth/login with these credentials.');
  } catch (error) {
    console.error('Seed error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seedLibrarian();
