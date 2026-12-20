/* catalog.js: страница каталога.
   Карточки приходят с сервера: fetch("/api/cars") + async/await.
   Пока идёт запрос, показываем «Загрузка…», если сервер не ответил, показываем ошибку с кнопкой «Повторить».
   Поиск, фильтр по категории и сортировка работают по уже загруженным данным.
   Избранное хранится в localStorage. */

const carsGrid = document.getElementById("cars-grid");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const filtersBox = document.getElementById("filters");
const emptyMessage = document.getElementById("empty-message");
const resultCount = document.getElementById("result-count");

let allCars = []; // машины, загруженные с сервера
let maxRange = 1; // самый большой запас хода: от него считается шкала заряда
let currentCategory = "all";
let searchText = "";
let sortMode = "default";

const SVG_NS = "http://www.w3.org/2000/svg";

// Иконка-сердце для кнопки избранного (создаём через DOM, без innerHTML)
function createHeartIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z");
  svg.append(path);
  return svg;
}

// Одна строка характеристики: <div><dt>Мощность</dt><dd>673 л.с.</dd></div>
function createSpec(label, value) {
  const row = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  row.append(dt, dd);
  return row;
}

// Кнопка «Избранное»: состояние хранится в aria-pressed
function setFavButtonState(button, name, isFav) {
  button.setAttribute("aria-pressed", String(isFav));
  button.setAttribute("aria-label", (isFav ? "Убрать из избранного: " : "Добавить в избранное: ") + name);
}

function toggleFavourite(id, name, button) {
  let favourites = getFavourites();
  if (favourites.includes(id)) {
    favourites = favourites.filter((favId) => favId !== id);
  } else {
    favourites.push(id);
  }
  saveFavourites(favourites);
  setFavButtonState(button, name, favourites.includes(id));
  updateFavCount();
}

// Создаёт DOM-элемент карточки из объекта, который пришёл с сервера
function createCard(car) {
  const card = document.createElement("article");
  card.className = "car-card";

  const photo = document.createElement("div");
  photo.className = "car-photo";
  const img = document.createElement("img");
  img.src = car.image;
  img.alt = car.name;
  img.loading = "lazy";
  const tag = document.createElement("span");
  tag.className = "car-tag";
  tag.textContent = car.category;
  photo.append(img, tag);

  const body = document.createElement("div");
  body.className = "car-body";

  const title = document.createElement("h3");
  title.textContent = car.name;
  const type = document.createElement("p");
  type.className = "car-type";
  type.textContent = car.type;

  // Шкала заряда: сколько из 10 сегментов горит, зависит от запаса хода
  const rangeHead = document.createElement("div");
  rangeHead.className = "range-head";
  const rangeLabel = document.createElement("span");
  rangeLabel.textContent = "Запас хода";
  const rangeValue = document.createElement("b");
  rangeValue.textContent = car.rangeKm.toLocaleString("ru-RU") + " км";
  rangeHead.append(rangeLabel, rangeValue);
  const meter = document.createElement("div");
  meter.className = "meter";
  meter.setAttribute("aria-hidden", "true");
  const segments = Math.max(1, Math.round((car.rangeKm / maxRange) * 10));
  meter.style.setProperty("--to", segments * 10 + "%");

  const specs = document.createElement("dl");
  specs.className = "specs";
  specs.append(
    createSpec("Разгон 0-100 км/ч", String(car.accel).replace(".", ",") + " с"),
    createSpec("Мощность", car.powerHp.toLocaleString("ru-RU") + " л.с.")
  );

  const foot = document.createElement("div");
  foot.className = "car-foot";
  const price = document.createElement("div");
  price.className = "price";
  price.textContent = formatPrice(car.price);

  const actions = document.createElement("div");
  actions.className = "car-actions";
  const orderLink = document.createElement("a");
  orderLink.className = "btn";
  orderLink.href = "about.html?model=" + encodeURIComponent(car.name) + "#request";
  orderLink.textContent = "Заказать";
  const favButton = document.createElement("button");
  favButton.type = "button";
  favButton.className = "icon-btn fav-btn";
  favButton.append(createHeartIcon());
  setFavButtonState(favButton, car.name, getFavourites().includes(car.id));
  favButton.addEventListener("click", () => toggleFavourite(car.id, car.name, favButton));
  actions.append(orderLink, favButton);

  foot.append(price, actions);
  body.append(title, type, rangeHead, meter, specs, foot);
  card.append(photo, body);
  return card;
}

// Берёт загруженные машины, фильтрует по категории и поиску, затем сортирует
function getVisibleCars() {
  const visible = allCars.filter((car) => {
    const matchCategory = currentCategory === "all" || car.category === currentCategory;
    const matchSearch = car.name.toLowerCase().includes(searchText);
    return matchCategory && matchSearch;
  });

  if (sortMode === "price-asc") {
    visible.sort((a, b) => a.price - b.price);
  } else if (sortMode === "price-desc") {
    visible.sort((a, b) => b.price - a.price);
  } else if (sortMode === "name-asc") {
    visible.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortMode === "name-desc") {
    visible.sort((a, b) => b.name.localeCompare(a.name));
  }
  return visible;
}

// Склонение: 1 автомобиль, 2 автомобиля, 5 автомобилей
function carsWord(n) {
  const last = n % 10;
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return "автомобилей";
  if (last === 1) return "автомобиль";
  if (last >= 2 && last <= 4) return "автомобиля";
  return "автомобилей";
}

// Перерисовывает карточки; если ничего нет, показывает сообщение
function renderCards() {
  const visible = getVisibleCars();
  carsGrid.replaceChildren(...visible.map(createCard));
  emptyMessage.classList.toggle("hidden", visible.length > 0);
  resultCount.textContent = "Найдено: " + visible.length + " " + carsWord(visible.length);
}

// ---------- Состояния: загрузка и ошибка ----------

function showLoading() {
  carsGrid.setAttribute("aria-busy", "true");
  emptyMessage.classList.add("hidden");
  resultCount.textContent = "Загрузка…";
  const skeletons = [];
  for (let i = 0; i < 3; i++) {
    const block = document.createElement("div");
    block.className = "skeleton";
    skeletons.push(block);
  }
  carsGrid.replaceChildren(...skeletons);
}

function showError(message) {
  carsGrid.setAttribute("aria-busy", "false");
  resultCount.textContent = "";

  const box = document.createElement("div");
  box.className = "state-box is-error";
  box.setAttribute("role", "alert");
  const title = document.createElement("h3");
  title.textContent = "Не удалось загрузить каталог";
  const text = document.createElement("p");
  text.textContent = message;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "btn";
  retry.textContent = "Повторить";
  retry.addEventListener("click", loadCars);
  box.append(title, text, retry);
  carsGrid.replaceChildren(box);
}

// Загружает машины с сервера
async function loadCars() {
  showLoading();
  try {
    allCars = await apiRequest("/api/cars");
    maxRange = Math.max(1, ...allCars.map((car) => car.rangeKm));
    carsGrid.setAttribute("aria-busy", "false");
    renderCards();
  } catch (error) {
    showError(error.message);
  }
}

// ---------- События ----------

// Поиск: срабатывает при каждом вводе символа
searchInput.addEventListener("input", () => {
  searchText = searchInput.value.trim().toLowerCase();
  renderCards();
});

// Сортировка: выбор в выпадающем списке
sortSelect.addEventListener("change", () => {
  sortMode = sortSelect.value;
  renderCards();
});

// Фильтр: клик по кнопке категории
filtersBox.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  currentCategory = button.dataset.category;
  filtersBox.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("active", chip === button);
  });
  renderCards();
});

loadCars();
