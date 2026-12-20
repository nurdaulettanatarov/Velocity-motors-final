// db.js: подключение к PostgreSQL.
// Все настройки (в том числе пароль) берутся из файла .env, а не из кода.
require("dotenv").config({ quiet: true });
const { Pool, types } = require("pg");

// DATE (тип 1082) отдаём обычной строкой "2026-12-25", без сдвига часовых поясов
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

module.exports = pool;
