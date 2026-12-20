/* about.js: страница «О компании».
   1) Список моделей в форме приходит с сервера (/api/cars).
   2) Форма сначала проверяется в браузере, затем уходит на сервер: fetch + POST + JSON.
   3) Показываем сообщение об успехе или текст ошибки, который вернул сервер. */

const requestForm = document.getElementById("request-form");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const modelSelect = document.getElementById("model");
const dateInput = document.getElementById("date");
const messageInput = document.getElementById("msg");
const successMessage = document.getElementById("form-success");
const failureMessage = document.getElementById("form-failure");
const submitButton = document.getElementById("submit-btn");

// Сегодняшняя дата в формате YYYY-MM-DD (по местному времени)
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}
dateInput.min = todayString();

// Заполняет выпадающий список моделей данными с сервера
async function loadModels() {
  try {
    const cars = await apiRequest("/api/cars");
    const options = cars.map((car) => {
      const option = document.createElement("option");
      option.value = car.name;
      option.textContent = car.name;
      return option;
    });
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Выберите модель";
    modelSelect.replaceChildren(placeholder, ...options);

    // Ссылка «Заказать» из каталога передаёт модель в адресе: about.html?model=...
    const wanted = new URLSearchParams(window.location.search).get("model");
    if (wanted && cars.some((car) => car.name === wanted)) {
      modelSelect.value = wanted;
    }
  } catch (error) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Не удалось загрузить список";
    modelSelect.replaceChildren(option);
  }
}

// Показывает сообщение об ошибке рядом с полем
function showError(input, message) {
  document.getElementById(input.id + "-error").textContent = message;
  input.classList.add("invalid");
}

// Убирает все старые сообщения об ошибках
function clearErrors() {
  requestForm.querySelectorAll(".error").forEach((el) => { el.textContent = ""; });
  requestForm.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
}

// Проверяет все поля, возвращает true, если всё верно
function validateForm() {
  clearErrors();
  let isValid = true;

  // Имя: не пустое (пробелы считаются пустым)
  if (nameInput.value.trim() === "") {
    showError(nameInput, "Пожалуйста, введите имя.");
    isValid = false;
  }

  // Телефон: не пустой и формат +7XXXXXXXXXX или 8XXXXXXXXXX
  const phone = phoneInput.value.replace(/[\s()-]/g, "");
  if (phone === "") {
    showError(phoneInput, "Пожалуйста, введите номер телефона.");
    isValid = false;
  } else if (!/^(\+7|8)\d{10}$/.test(phone)) {
    showError(phoneInput, "Введите номер в формате +7 (777) 000-00-00.");
    isValid = false;
  }

  // Модель должна быть выбрана
  if (modelSelect.value === "") {
    showError(modelSelect, "Выберите модель.");
    isValid = false;
  }

  // Дата тест-драйва не в прошлом
  if (dateInput.value === "") {
    showError(dateInput, "Выберите дату тест-драйва.");
    isValid = false;
  } else {
    const chosen = new Date(dateInput.value + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen < today) {
      showError(dateInput, "Выберите дату с сегодняшнего дня.");
      isValid = false;
    }
  }

  return isValid;
}

requestForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // страница не перезагружается
  successMessage.classList.add("hidden");
  failureMessage.classList.add("hidden");

  if (!validateForm()) {
    return;
  }

  // Данные заявки уходят на сервер в формате JSON
  const payload = {
    name: nameInput.value.trim(),
    phone: phoneInput.value.trim(),
    model: modelSelect.value,
    date: dateInput.value,
    message: messageInput.value.trim(),
  };

  submitButton.disabled = true;
  submitButton.textContent = "Отправляем…";
  try {
    await sendJson("/api/requests", "POST", payload);
    requestForm.reset();
    successMessage.classList.remove("hidden");
  } catch (error) {
    failureMessage.textContent = "Заявка не отправлена: " + error.message;
    failureMessage.classList.remove("hidden");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Отправить заявку";
  }
});

loadModels();
