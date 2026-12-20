// scripts/setup-db.js: создаёт таблицы и заполняет их (schema.sql + seed.sql).
// Запуск: npm run db:setup   (база velocity_motors уже должна существовать)
const fs = require("fs");
const path = require("path");
const pool = require("../db");

async function runFile(name) {
  const sql = fs.readFileSync(path.join(__dirname, "..", "database", name), "utf8");
  await pool.query(sql); // pg умеет выполнять несколько команд из одного файла
  console.log("Готово: database/" + name);
}

async function main() {
  try {
    await runFile("schema.sql");
    await runFile("seed.sql");
    const result = await pool.query("SELECT COUNT(*) AS n FROM cars");
    console.log("Машин в базе: " + result.rows[0].n);
  } catch (error) {
    console.error("Не удалось подготовить базу. Проверьте файл .env и что база создана.");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
