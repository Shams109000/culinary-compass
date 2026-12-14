const jwt = require('jsonwebtoken');

const generateToken = (id, role = 'user', tokenVersion = 0) => {
  return jwt.sign(
    { id, role, tokenVersion },
    process.env.JWT_SECRET || 'culinary_compass_default_secret_key_2026',
    {
      expiresIn: '30d',
    }
  );
};

module.exports = generateToken;
