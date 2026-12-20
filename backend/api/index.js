const app = require('../app');
const { connectDB } = require('../config/db');

module.exports = async (req, res) => {
  try {
    if (
      req.url &&
      req.url.startsWith('/api/') &&
      !req.url.startsWith('/api/health') &&
      !req.url.startsWith('/api/runtime-config.js')
    ) {
      await connectDB();
    }
    return app(req, res);
  } catch (err) {
    console.error('[Vercel Serverless] Request initialization failed:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Service temporarily unavailable. Please try again shortly.',
    });
  }
};
