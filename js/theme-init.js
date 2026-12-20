// theme-init.js: подключается в <head> без defer, чтобы тема применялась до отрисовки
// страницы и не было мигания (тёмная -> светлая) при переходе между страницами.
try {
  if (localStorage.getItem("theme") === "light") {
    document.documentElement.classList.add("light");
  }
} catch (error) {
  // localStorage недоступен: остаётся тёмная тема
}
