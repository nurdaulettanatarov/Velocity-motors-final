// server.js: сервер Velocity Motors (Node.js + Express + PostgreSQL).
// Отдаёт сайт из папки public и 5 JSON-маршрутов под /api.
require("dotenv").config({ quiet: true });
const path = require("path");
const express = require("express");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const CATEGORIES = ["Седан", "SUV", "Спорткар"];

app.use(express.json({ limit: "20kb" })); // превращает тело запроса в объект req.body
app.use(express.static(path.join(__dirname, "public"))); // сайт открывается на http://localhost:3000

// ---------- Вспомогательные функции ----------

// Строка из таблицы cars -> объект, который ждёт сайт
function toCar(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    type: row.type,
    rangeKm: row.range_km,
    accel: Number(row.accel), // NUMERIC приходит из pg строкой, превращаем в число
    powerHp: row.power_hp,
    price: row.price,
    image: row.image,
  };
}

// Строка из таблицы requests -> объект для админ-страницы
function toRequest(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    model: row.model,
    date: row.test_drive_date, // db.js отдаёт DATE строкой YYYY-MM-DD
    message: row.message,
    createdAt: row.created_at,
  };
}

// Ошибка ответа: всегда JSON вида { "error": "..." }
function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

function isPositiveInt(value, max) {
  return Number.isInteger(value) && value > 0 && value <= max;
}

// Проверка данных новой машины. Возвращает текст ошибки или null.
function validateCar(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const type = typeof body.type === "string" ? body.type.trim() : "";
  if (name === "") return "Name is required";
  if (name.length > 100) return "Name must be at most 100 characters";
  if (!CATEGORIES.includes(body.category)) return "Category must be one of: " + CATEGORIES.join(", ");
  if (type === "") return "Type is required";
  if (type.length > 100) return "Type must be at most 100 characters";
  if (!isPositiveInt(body.rangeKm, 5000)) return "Range must be a whole number from 1 to 5000 km";
  if (typeof body.accel !== "number" || !(body.accel > 0) || body.accel > 60) return "Acceleration must be a number from 0.1 to 60 seconds";
  if (!isPositiveInt(body.powerHp, 5000)) return "Power must be a whole number from 1 to 5000 hp";
  if (!isPositiveInt(body.price, 2000000000)) return "Price must be a positive whole number";
  if (body.image !== undefined && body.image !== "" && !/^images\/[\w.\-]{1,150}$/.test(body.image)) {
    return "Image must look like images/file.jpg";
  }
  return null;
}

// Проверка заявки на тест-драйв. Возвращает текст ошибки или null.
function validateRequest(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const model = typeof body.model === "string" ? body.model.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.replace(/[\s()-]/g, "") : "";

  if (name === "") return "Name is required";
  if (name.length > 100) return "Name must be at most 100 characters";
  if (phone === "") return "Phone is required";
  if (!/^(\+7|8)\d{10}$/.test(phone)) return "Phone must look like +7 (777) 000-00-00";
  if (model === "") return "Model is required";
  if (model.length > 100) return "Model must be at most 100 characters";

  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return "Date is required (YYYY-MM-DD)";
  const parsed = new Date(body.date + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== body.date) return "Date is not a real date";
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  if (parsed < today) return "Date must not be in the past";

  if (body.message !== undefined && body.message !== null && typeof body.message !== "string") return "Message must be text";
  if (typeof body.message === "string" && body.message.length > 1000) return "Message must be at most 1000 characters";
  return null;
}

// ---------- Маршруты: машины ----------

// GET /api/cars: все карточки -> 200 + массив
app.get("/api/cars", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM cars ORDER BY id");
    res.status(200).json(result.rows.map(toCar));
  } catch (error) {
    next(error);
  }
});

// POST /api/cars: добавить карточку (админ-страница) -> 201 / 400
app.post("/api/cars", async (req, res, next) => {
  try {
    const body = req.body || {};
    const problem = validateCar(body);
    if (problem) return sendError(res, 400, problem);

    const image = body.image ? body.image : "images/placeholder.svg";
    const result = await pool.query(
      `INSERT INTO cars (name, category, type, range_km, accel, power_hp, price, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [body.name.trim(), body.category, body.type.trim(), body.rangeKm, body.accel, body.powerHp, body.price, image]
    );
    res.status(201).json(toCar(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

// DELETE /api/cars/:id: удалить карточку (админ-страница) -> 204 / 404
app.delete("/api/cars/:id", async (req, res, next) => {
  try {
    if (!/^\d{1,9}$/.test(req.params.id)) return sendError(res, 404, "Car not found");
    const result = await pool.query("DELETE FROM cars WHERE id = $1", [Number(req.params.id)]);
    if (result.rowCount === 0) return sendError(res, 404, "Car not found");
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// ---------- Маршруты: заявки ----------

// POST /api/requests: сохранить заявку из формы -> 201 / 400
app.post("/api/requests", async (req, res, next) => {
  try {
    const body = req.body || {};
    const problem = validateRequest(body);
    if (problem) return sendError(res, 400, problem);

    const phone = body.phone.replace(/[\s()-]/g, "");
    const message = typeof body.message === "string" && body.message.trim() !== "" ? body.message.trim() : null;
    const result = await pool.query(
      `INSERT INTO requests (name, phone, model, test_drive_date, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [body.name.trim(), phone, body.model.trim(), body.date, message]
    );
    res.status(201).json(toRequest(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

// GET /api/requests: все заявки (админ-страница) -> 200 + массив
app.get("/api/requests", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM requests ORDER BY created_at DESC, id DESC");
    res.status(200).json(result.rows.map(toRequest));
  } catch (error) {
    next(error);
  }
});

// ---------- Ошибки ----------

// Неизвестный адрес под /api -> 404 в формате JSON
app.use("/api", (req, res) => sendError(res, 404, "Route not found"));

// Общий обработчик: сломанный JSON -> 400, всё остальное -> 500
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") return sendError(res, 400, "Request body must be valid JSON");
  console.error(error); // подробности только в терминал
  sendError(res, 500, "Server error. Please try again later");
});

app.listen(PORT, () => {
  console.log("Velocity Motors: http://localhost:" + PORT);
});
