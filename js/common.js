/* common.js: подключается на каждой странице.
   Здесь: общие функции (запросы к серверу, цена, дата), избранное,
   бургер-меню, тёмная/светлая тема, запасная картинка. */

// ---------- Запросы к серверу ----------

// Обёртка над fetch: проверяет response.ok и возвращает данные или бросает Error
// с понятным текстом (сообщение сервера или «сервер не отвечает»).
async function apiRequest(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error("Сервер не отвечает. Проверьте соединение и попробуйте ещё раз.");
  }

  if (response.status === 204) {
    return null; // успешный ответ без тела (удаление)
  }

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data && data.error ? data.error : "Ошибка сервера (" + response.status + ")");
  }
  return data;
}

// Отправка JSON: нужный метод, заголовок Content-Type и JSON.stringify
function sendJson(url, method, payload) {
  return apiRequest(url, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// ---------- Форматирование ----------

function formatPrice(price) {
  return price.toLocaleString("ru-RU") + " ₸";
}

// "2026-12-25" -> "25.12.2026"
function formatDate(isoDate) {
  const parts = String(isoDate).slice(0, 10).split("-");
  return parts[2] + "." + parts[1] + "." + parts[0];
}

// ---------- Избранное ----------

function getFavourites() {
  try {
    const saved = JSON.parse(localStorage.getItem("favourites"));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function saveFavourites(list) {
  localStorage.setItem("favourites", JSON.stringify(list));
}

// Показывает количество избранных машин в шапке
function updateFavCount() {
  const counter = document.getElementById("fav-count");
  if (counter) {
    counter.textContent = getFavourites().length;
  }
}

// ---------- Бургер-меню ----------
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

function setMenuOpen(isOpen) {
  nav.classList.toggle("open", isOpen);
  burger.classList.toggle("open", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
  burger.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
}

if (burger && nav) {
  burger.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));

  // Клик по ссылке закрывает меню
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  // Клавиша Esc тоже закрывает меню
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
    }
  });
}

// ---------- Тёмная / светлая тема ----------
// Выбор хранится в localStorage под ключом "theme". Класс .light стоит на <html>.
const themeButton = document.getElementById("theme-toggle");

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.classList.toggle("light", isLight);
  if (themeButton) {
    themeButton.setAttribute("aria-label", isLight ? "Включить тёмную тему" : "Включить светлую тему");
  }
}

if (themeButton) {
  applyTheme(document.documentElement.classList.contains("light") ? "light" : "dark");

  themeButton.addEventListener("click", () => {
    const newTheme = document.documentElement.classList.contains("light") ? "dark" : "light";
    localStorage.setItem("theme", newTheme);
    applyTheme(newTheme);
  });
}

// ---------- Запасная картинка ----------
// Если файла картинки нет, показываем заглушку (событие error не всплывает, поэтому capture = true)
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && !img.src.endsWith("images/placeholder.svg")) {
      img.src = "images/placeholder.svg";
    }
  },
  true
);

// Картинки, которые не загрузились ещё до запуска скрипта, тоже заменяем заглушкой
document.querySelectorAll("img").forEach((img) => {
  if (img.complete && img.naturalWidth === 0) {
    img.src = "images/placeholder.svg";
  }
});

updateFavCount();
