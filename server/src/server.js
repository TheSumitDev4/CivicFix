import './config/env.js';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.trim().length < 16) {
    console.error('Fatal: JWT_SECRET environment variable must be set (minimum 16 characters; 32+ recommended).');
    process.exit(1);
  }

  if (
    process.env.NODE_ENV === 'production' &&
    (jwtSecret.length < 32 || jwtSecret.includes('replace_with'))
  ) {
    console.error('Fatal: Production JWT_SECRET must be a strong random string of at least 32 characters.');
    process.exit(1);
  }

  await connectDB(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const cloudinaryReady = configureCloudinary();
  if (!cloudinaryReady) {
    console.warn(
      'Warning: Cloudinary credentials not set. Photo uploads will return 503 until CLOUDINARY_* variables are configured.'
    );
  }

  const server = app.listen(PORT, () => {
    console.log(
      `CivicFix API running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start CivicFix server:', err.message);
  process.exit(1);
});
