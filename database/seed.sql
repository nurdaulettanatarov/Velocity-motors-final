-- Velocity Motors: начальные данные (10 реальных автомобилей)
-- Запуск: psql -U postgres -d velocity_motors -f database/seed.sql

INSERT INTO cars (name, category, type, range_km, accel, power_hp, price, image) VALUES
  ('Zeekr 001 FR',           'Спорткар', 'Спортивный хэтчбек',      550, 2.07, 1265, 48500000, 'images/zeekr.webp'),
  ('Li Auto L9 Max',         'SUV',      'Семейный гибридный SUV', 1315, 5.30,  449, 32900000, 'images/liauto9_17.jpg'),
  ('Xiaomi SU7 Max',         'Седан',    'Бизнес-седан',            800, 2.78,  673, 24800000, 'images/xiaomi-su7-max-ev4d4c894a-6333-4107-895c-6ef44baa5134.webp'),
  ('Tesla Model S Plaid',    'Седан',    'Спортивный седан',        600, 2.10, 1020, 52000000, 'images/tesla.jpg'),
  ('BYD Yangwang U8',        'SUV',      'Внедорожник-амфибия',    1000, 3.60, 1197, 68000000, 'images/byd.jpg'),
  ('Porsche Taycan Turbo S', 'Спорткар', 'Премиальный спорткар',    450, 2.80,  761, 85000000, 'images/porche.jpg'),
  ('Mercedes-Benz EQS 580',  'Седан',    'Электрический флагман',   780, 4.30,  516, 62000000, 'images/mercedes.jpg'),
  ('BMW i7 M70',             'Седан',    'Роскошный седан',         560, 3.70,  659, 79000000, 'images/bmw.jpg'),
  ('Xiaomi SU7 Pro',         'Седан',    'Спортивный седан',        830, 5.70,  299, 21200000, 'images/xiaomi-su7-max-ev4d4c894a-6333-4107-895c-6ef44baa5134.webp'),
  ('Zeekr 001 You',          'Спорткар', 'Спортивный лифтбек',      656, 3.80,  544, 29900000, 'images/zeekr.webp');

-- Две тестовые заявки, чтобы админ-страница не была пустой на защите
INSERT INTO requests (name, phone, model, test_drive_date, message) VALUES
  ('Арман Сейтказин', '+77771234567', 'Xiaomi SU7 Max',       CURRENT_DATE + 3, 'Удобно после 18:00'),
  ('Айгерим Нурова',  '+77015556677', 'Tesla Model S Plaid',  CURRENT_DATE + 5, NULL);
