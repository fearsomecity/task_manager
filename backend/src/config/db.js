const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    console.warn('WARNING: Running backend without a database connection. Database features will be unavailable. Please verify MONGODB_URI.');
  }
};

module.exports = connectDB;
