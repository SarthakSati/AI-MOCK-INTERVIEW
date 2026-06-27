const mongoose = require('mongoose');

const connectDatabase = async () => {
  const dbUri = process.env.MONGODB_URI;
  console.log("Database URI loaded in server:", dbUri);
  if (!dbUri) {
    console.error('❌ MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(dbUri, { autoSelectFamily: false });
    console.log(`📡 MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Mongoose Connection Error: ${error.message}`);
    throw error;
  }
};

module.exports = connectDatabase;
