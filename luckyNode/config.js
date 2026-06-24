const crypto = require('crypto');

const JWT_SECRET =
  process.env.JWT_SECRET || 'lw_chat_app_jwt_secret_key_2024_secure';

const defaultCorsOrigins = [
  'http://8.140.58.52:3000',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

module.exports = {
  Keys: JWT_SECRET,
  times: '100h',
  mainUrl: process.env.MAIN_URL || 'http://8.140.58.52:3000',
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
    : defaultCorsOrigins,
  dbSync: process.env.DB_SYNC !== 'false',
  db: {
    database: process.env.DB_NAME || 'mychatapp',
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'adminLw12345',
    host: process.env.DB_HOST || 'luckymysql',
    port: process.env.DB_PORT || '3306',
  },
};
