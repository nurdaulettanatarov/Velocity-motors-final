/* admin.js: админ-страница (admin.html, нет в меню сайта).
   Три блока: заявки посетителей, форма добавления машины, список машин с кнопкой «Удалить». */

const requestsStatus = document.getElementById("requests-status");
const requestsWrap = document.getElementById("requests-wrap");
const requestsBody = document.getElementById("requests-body");
const refreshButton = document.getElementById("refresh-requests");

const carForm = document.getElementById("car-form");
const carSuccess = document.getElementById("car-success");
const carFailure = document.getElementById("car-failure");
const carSubmit = document.getElementById("car-submit");
const carList = document.getElementById("car-list");
const carsStatus = document.getElementById("cars-status");

const carFields = {
  name: document.getElementById("car-name"),
  category: document.getElementById("car-category"),
  type: document.getElementById("car-type"),
  range: document.getElementById("car-range"),
  accel: document.getElementById("car-accel"),
  power: document.getElementById("car-power"),
  price: document.getElementById("car-price"),
  image: document.getElementById("car-image"),
};

// ---------- Блок 1: заявки ----------

function createCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function createRequestRow(request) {
  const tr = document.createElement("tr");
  const created = new Date(request.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
  const note = createCell(request.message ? request.message : "-");
  note.className = "cell-note";
  tr.append(createCell(created), createCell(request.name), createCell(request.phone), createCell(request.model), createCell(formatDate(request.date)), note);
  return tr;
}

async function loadRequests() {
  requestsStatus.textContent = "Загрузка…";
  requestsStatus.classList.remove("hidden");
  try {
    const requests = await apiRequest("/api/requests");
    requestsBody.replaceChildren(...requests.map(createRequestRow));
    requestsWrap.classList.toggle("hidden", requests.length === 0);
    requestsStatus.textContent = requests.length === 0 ? "Заявок пока нет. Они появятся здесь после отправки формы на сайте." : "Всего заявок: " + requests.length;
  } catch (error) {
    requestsWrap.classList.add("hidden");
    requestsStatus.textContent = "Не удалось загрузить заявки: " + error.message;
  }
}

refreshButton.addEventListener("click", loadRequests);

// ---------- Блок 3: список машин и удаление ----------

function createCarItem(car) {
  const li = document.createElement("li");

  const info = document.createElement("div");
  const title = document.createElement("b");
  title.textContent = car.name;
  const details = document.createElement("span");
  details.textContent = car.category + " · " + formatPrice(car.price);
  info.append(title, details);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "btn btn-danger";
  deleteButton.textContent = "Удалить";
  deleteButton.setAttribute("aria-label", "Удалить: " + car.name);
  deleteButton.addEventListener("click", () => deleteCar(car));

  li.append(info, deleteButton);
  return li;
}

async function loadCars() {
  try {
    const cars = await apiRequest("/api/cars");
    carList.replaceChildren(...cars.map(createCarItem));
    carsStatus.textContent = cars.length === 0 ? "В каталоге пока нет машин." : "Всего в каталоге: " + cars.length;
  } catch (error) {
    carsStatus.textContent = "Не удалось загрузить список: " + error.message;
  }
}

async function deleteCar(car) {
  if (!window.confirm("Удалить «" + car.name + "» из каталога?")) {
    return;
  }
  try {
    await apiRequest("/api/cars/" + car.id, { method: "DELETE" });
    await loadCars();
  } catch (error) {
    carsStatus.textContent = "Не удалось удалить: " + error.message;
  }
}

// ---------- Блок 2: добавление машины ----------

function showFieldError(key, message) {
  document.getElementById("car-" + key + "-error").textContent = message;
  carFields[key].classList.add("invalid");
}

function clearCarErrors() {
  carForm.querySelectorAll(".error").forEach((el) => { el.textContent = ""; });
  carForm.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
}

// Возвращает объект для отправки или null, если есть ошибки
function readCarForm() {
  clearCarErrors();
  let isValid = true;

  const name = carFields.name.value.trim();
  const type = carFields.type.value.trim();
  const rangeKm = Number(carFields.range.value);
  const accel = Number(carFields.accel.value);
  const powerHp = Number(carFields.power.value);
  const price = Number(carFields.price.value);
  const image = carFields.image.value.trim();

  if (name === "") { showFieldError("name", "Введите название."); isValid = false; }
  if (type === "") { showFieldError("type", "Укажите тип кузова или класс."); isValid = false; }
  if (!Number.isInteger(rangeKm) || rangeKm <= 0) { showFieldError("range", "Целое число больше нуля."); isValid = false; }
  if (!(accel > 0)) { showFieldError("accel", "Число больше нуля, например 3.8."); isValid = false; }
  if (!Number.isInteger(powerHp) || powerHp <= 0) { showFieldError("power", "Целое число больше нуля."); isValid = false; }
  if (!Number.isInteger(price) || price <= 0) { showFieldError("price", "Целое число больше нуля."); isValid = false; }
  if (image !== "" && !/^images\/[\w.\-]+$/.test(image)) { showFieldError("image", "Формат: images/файл.jpg"); isValid = false; }

  if (!isValid) return null;
  return { name: name, category: carFields.category.value, type: type, rangeKm: rangeKm, accel: accel, powerHp: powerHp, price: price, image: image };
}

carForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  carSuccess.classList.add("hidden");
  carFailure.classList.add("hidden");

  const payload = readCarForm();
  if (!payload) return;

  carSubmit.disabled = true;
  try {
    const created = await sendJson("/api/cars", "POST", payload);
    carForm.reset();
    carSuccess.textContent = "Готово: «" + created.name + "» добавлен в каталог.";
    carSuccess.classList.remove("hidden");
    await loadCars();
  } catch (error) {
    carFailure.textContent = "Не удалось добавить: " + error.message;
    carFailure.classList.remove("hidden");
  } finally {
    carSubmit.disabled = false;
  }
});

loadRequests();
loadCars();
