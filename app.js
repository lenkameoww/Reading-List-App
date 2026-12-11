// 1. ЭЛЕМЕНТЫ СТРАНИЦЫ
const form = document.getElementById("book-form");
const input = document.getElementById("book-input");
const list = document.getElementById("book-list");
const messageEl = document.getElementById("message");
const filterBtns = document.querySelectorAll(".filter-btn");

// 2. КЛЮЧИ ДЛЯ ХРАНИЛИЩ
const STORAGE_KEY_BOOKS = "reading_list_books";
const STORAGE_KEY_FILTER = "reading_list_filter";
const STORAGE_KEY_DRAFT = "reading_list_draft";

// 3. СОСТОЯНИЕ ПРИЛОЖЕНИЯ
let books = [];
let currentFilter = "all";

// Вспомогательные функции
const showMessage = (text, type) => {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
  messageEl.classList.remove("hidden");
};

const hideMessage = () => {
  messageEl.classList.add("hidden");
};

// ==========================================
// 4. ИНИЦИАЛИЗАЦИЯ И ЧТЕНИЕ ИЗ ХРАНИЛИЩА
// ==========================================
const initApp = () => {
  let isCorrupted = false; // Флаг для ошибки

  // Загружаем фильтр
  try {
    const savedFilter = localStorage.getItem(STORAGE_KEY_FILTER);
    if (savedFilter && ["all", "unread", "read"].includes(savedFilter)) {
      currentFilter = savedFilter;
    }
  } catch (e) {
    console.error("Ошибка чтения фильтра", e);
  }

  // Загружаем список книг
  try {
    const savedBooks = localStorage.getItem(STORAGE_KEY_BOOKS);
    if (savedBooks) {
      const parsed = JSON.parse(savedBooks);
      
      if (Array.isArray(parsed) && parsed.every(b => b.id && b.title && b.status)) {
        books = parsed;
      } else {
        throw new Error("Неверный формат данных");
      }
    }
  } catch (e) {
    console.error("Ошибка чтения списка:", e);
    isCorrupted = true; // Запоминаем, что была ошибка
    books = [];
    try { localStorage.removeItem(STORAGE_KEY_BOOKS); } catch (err) {}
  }

  // Восстанавливаем черновик
  try {
    const draft = sessionStorage.getItem(STORAGE_KEY_DRAFT);
    if (draft) {
      input.value = draft;
    }
  } catch (e) {
    console.error("Ошибка чтения черновика", e);
  }

  // Обновляем активную кнопку фильтра
  filterBtns.forEach(btn => {
    if (btn.getAttribute("data-filter") === currentFilter) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  renderBooks();

  // Показываем ошибку ТОЛЬКО ПОСЛЕ того, как отрисовался список
  if (isCorrupted) {
    showMessage("Внимание: сохраненный список поврежден. Загружен пустой список.", "error");
  }
};

// ==========================================
// 5. СОХРАНЕНИЕ В LOCALSTORAGE
// ==========================================
const saveBooksToStorage = () => {
  try {
    localStorage.setItem(STORAGE_KEY_BOOKS, JSON.stringify(books));
  } catch (e) {
    console.error("Ошибка записи в localStorage", e);
    showMessage("Ошибка сохранения! Работаем в памяти.", "error");
  }
};

const saveFilterToStorage = () => {
  try {
    localStorage.setItem(STORAGE_KEY_FILTER, currentFilter);
  } catch (e) {
    console.error("Ошибка записи фильтра", e);
  }
};

// ==========================================
// 6. ОТРИСОВКА СПИСКА (DOM)
// ==========================================
const renderBooks = () => {
  list.innerHTML = "";

  const filteredBooks = books.filter(book => {
    if (currentFilter === "read") return book.status === "read";
    if (currentFilter === "unread") return book.status === "unread";
    return true;
  });

  if (filteredBooks.length === 0) {
    showMessage("Список пуст. Добавьте книгу или смените фильтр.", "info");
    return;
  } else {
    hideMessage();
  }

  filteredBooks.reverse().forEach(book => {
    const li = document.createElement("li");
    li.className = `book-item ${book.status === "read" ? "read" : ""}`;
    li.dataset.id = book.id;

    const title = document.createElement("span");
    title.className = "book-title";
    title.textContent = book.title;

    const actions = document.createElement("div");
    actions.className = "actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "action-btn toggle";
    toggleBtn.textContent = book.status === "read" ? "✅" : "📖";
    toggleBtn.title = book.status === "read" ? "Вернуть в непрочитанные" : "Отметить прочитанной";
    toggleBtn.dataset.action = "toggle";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "action-btn delete";
    deleteBtn.textContent = "🗑️";
    deleteBtn.title = "Удалить";
    deleteBtn.dataset.action = "delete";

    actions.append(toggleBtn, deleteBtn);
    li.append(title, actions);
    list.append(li);
  });
};

// ==========================================
// 7. СОБЫТИЯ
// ==========================================
input.addEventListener("input", (e) => {
  try { sessionStorage.setItem(STORAGE_KEY_DRAFT, e.target.value); } catch (err) {}
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = input.value.trim();

  if (!title) {
    showMessage("Название не может быть пустым!", "error");
    return;
  }

  const newBook = { id: Date.now().toString(), title: title, status: "unread" };
  books.push(newBook);
  saveBooksToStorage();

  input.value = "";
  try { sessionStorage.removeItem(STORAGE_KEY_DRAFT); } catch (err) {}
  hideMessage();
  renderBooks();
});

filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.getAttribute("data-filter");
    saveFilterToStorage();
    renderBooks();
  });
});

list.addEventListener("click", (e) => {
  if (!e.target.classList.contains("action-btn")) return;
  const action = e.target.dataset.action;
  const li = e.target.closest("li");
  const id = li.dataset.id;

  if (action === "delete") {
    books = books.filter(b => b.id !== id);
  } else if (action === "toggle") {
    const book = books.find(b => b.id === id);
    if (book) book.status = book.status === "read" ? "unread" : "read";
  }

  saveBooksToStorage();
  renderBooks();
});

initApp();