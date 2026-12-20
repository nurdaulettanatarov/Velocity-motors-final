-- Velocity Motors: схема базы данных (PostgreSQL)
-- Запуск: psql -U postgres -d velocity_motors -f database/schema.sql
-- Файл можно запускать повторно: старые таблицы удаляются и создаются заново.

DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS cars;

-- Таблица 1: карточки автомобилей (каталог)
CREATE TABLE cars (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100)  NOT NULL,
  category   VARCHAR(30)   NOT NULL CHECK (category IN ('Седан', 'SUV', 'Спорткар')),
  type       VARCHAR(100)  NOT NULL,
  range_km   INTEGER       NOT NULL CHECK (range_km > 0),
  accel      NUMERIC(4, 2) NOT NULL CHECK (accel > 0),
  power_hp   INTEGER       NOT NULL CHECK (power_hp > 0),
  price      INTEGER       NOT NULL CHECK (price > 0),
  image      VARCHAR(255)  NOT NULL DEFAULT 'images/placeholder.svg'
);

-- Таблица 2: заявки на тест-драйв, которые отправляют посетители через форму
CREATE TABLE requests (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(100) NOT NULL,
  phone           VARCHAR(20)  NOT NULL,
  model           VARCHAR(100) NOT NULL,
  test_drive_date DATE         NOT NULL,
  message         TEXT,
  created_at      TIMESTAMP    NOT NULL DEFAULT NOW()
);
