const mongoose = require('mongoose');

let cached = global.__culinaryMongooseCache;
if (!cached) {
  cached = global.__culinaryMongooseCache = { conn: null, promise: null };
}

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    const err = new Error('MONGO_URI is not defined in environment variables');
    console.error('[MongoDB]', err.message);
    if (!process.env.VERCEL && require.main === module) {
      process.exit(1);
    }
    throw err;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((conn) => {
        console.log(
          `[MongoDB] Connected successfully: ${conn.connection.host}/${conn.connection.name}`
        );
        return conn;
      })
      .catch((err) => {
        cached.promise = null;
        console.error('[MongoDB] Connection failed:', err.message);
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

const disconnectDB = async () => {
  if (cached) {
    cached.conn = null;
    cached.promise = null;
  }
  await mongoose.disconnect();
};

module.exports = {
  connectDB,
  disconnectDB,
};
