import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (uri && uri.trim() !== '') {
    try {
      console.log(`Connecting to MongoDB at: ${uri.replace(/\/\/.*@/, '//<credentials>@')}`);
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log('MongoDB connected successfully');
      return;
    } catch (err) {
      console.warn('Failed to connect to provided MONGODB_URI. Falling back to in-memory MongoDB...', err.message);
    }
  }

  // Fallback to in-memory database for local review / development without requiring a live Mongo server
  try {
    console.log('Starting in-memory MongoDB instance for zero-dependency local run...');
    mongoMemoryServer = await MongoMemoryServer.create();
    const memoryUri = mongoMemoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log(`In-memory MongoDB started and connected at: ${memoryUri}`);
  } catch (memErr) {
    console.error('Failed to initialize in-memory database:', memErr.message);
    throw memErr;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoMemoryServer) {
      await mongoMemoryServer.stop();
    }
  } catch (err) {
    console.error('Error disconnecting database:', err.message);
  }
};
