// const mongoose = require('mongoose');
// const { MongoMemoryServer } = require('mongodb-memory-server');

// let mongodInstance = null;

// const connectDB = async () => {
//   const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/culinary_compass';

//   try {
//     // Attempt standard connection with 2 second timeout
//     const conn = await mongoose.connect(uri, {
//       serverSelectionTimeoutMS: 2500,
//     });
//     console.log(`[MongoDB] Connected successfully: ${conn.connection.host}/${conn.connection.name}`);
//     return conn;
//   } catch (err) {
//     console.warn(`[MongoDB] Standard connection to ${uri} failed (${err.message}).`);
//     console.log('[MongoDB] Initializing Embedded MongoDB Server for zero-friction local development...');
    
//     try {
//       mongodInstance = await MongoMemoryServer.create();
//       const memoryUri = mongodInstance.getUri();
//       const conn = await mongoose.connect(memoryUri);
//       console.log(`[MongoDB] Embedded Mongo instance started and connected at: ${memoryUri}`);
//       return conn;
//     } catch (memErr) {
//       console.error('[MongoDB] Fatal error initializing embedded database:', memErr.message);
//       process.exit(1);
//     }
//   }
// };

// const disconnectDB = async () => {
//   await mongoose.disconnect();
//   if (mongodInstance) {
//     await mongodInstance.stop();
//   }
// };

// module.exports = { connectDB, disconnectDB };
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('[MongoDB] MONGO_URI is not defined in .env');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `[MongoDB] Connected successfully: ${conn.connection.host}/${conn.connection.name}`
    );

    return conn;
  } catch (err) {
    console.error('[MongoDB] Connection failed:', err.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
};

module.exports = {
  connectDB,
  disconnectDB,
};