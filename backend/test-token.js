const jwt = require('jsonwebtoken');
require('dotenv').config();

// Generate a test token for the demo patient
const payload = {
  userId: '507f1f77bcf86cd799439011' // Demo patient ID from mockData.json
};

const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

console.log('Demo Patient Token:');
console.log(token);
console.log('\nUse this token in the Authorization header as: Bearer ' + token);