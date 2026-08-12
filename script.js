const navLinks = document.querySelectorAll('.content-sub-nav a');
const tabContents = document.querySelectorAll('.tab-content');

navLinks.forEach(link => {

    link.addEventListener('click', function (event) {

        event.preventDefault();

        navLinks.forEach(item => {
            item.classList.remove('sub-nav-active');
        });

        this.classList.add('sub-nav-active');

        tabContents.forEach(content => {
            content.classList.remove('active-tab');
        });

        const targetId = this.getAttribute('data-tab');
        const targetContent = document.getElementById(targetId);

        if (targetContent) {
            targetContent.classList.add('active-tab');
        }
    });
});

// =================================================================
// 🛒 ФІНАЛЬНИЙ ПРОЄКТ: ІНТЕРНЕТ-МАГАЗИН НА JAVASCRIPT
// =================================================================
// Цей скрипт керує всією логікою сайту:
// 1. Завантаження товарів з JSON-файлу
// 2. Динамічний рендеринг (відображення) карток товарів
// 3. Додавання, зміна кількості та видалення товарів у кошику
// 4. Збереження кошика в Cookie / LocalStorage
// 5. Пошук та фільтрація товарів за категоріями
// 6. Оформлення замовлення через модальне вікно
// =================================================================

// ========== ЕТАП 1: ГЛОБАЛЬНІ ЗМІННІ І СТАН САЙТУ ==========
let products = []; // Масив усіх товарів (завантажиться з JSON)
let cart = [];     // Масив товарів у кошику [{id, name, price, image, quantity}]

// ========== ЕТАП 2: ОДЕРЖАННЯ HTML-ЕЛЕМЕНТІВ (DOM) ==========
const productsGrid = document.getElementById('recipes-grid');
const cartBtn = document.getElementById('cart-btn');
const cartCount = document.getElementById('cart-count');
const cartModal = document.getElementById('cart-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const cartItemsContainer = document.getElementById('cart-items');
const totalPriceEl = document.getElementById('total-price');
const checkoutBtn = document.getElementById('checkout-btn');
const clearCartBtn = document.getElementById('clear-cart-btn');
const checkoutForm = document.getElementById('checkout-form');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const toastContainer = document.getElementById('toast-container');

// ========== ЕТАП 3: ДОПОМІЖНІ ФУНКЦІЇ ДЛЯ КУКІ (COOKIE) ==========
// Збереження JSON даних у Cookie
function saveJsonCookie(cookieName, data, seconds = 86400) {
    const jsonString = JSON.stringify(data);
    const safeString = encodeURIComponent(jsonString);
    document.cookie = `${cookieName}=${safeString}; max-age=${seconds}; path=/`;
}

// Зчитування JSON даних з Cookie
function getJsonCookie(cookieName) {
    const allCookies = document.cookie.split('; ');
    const targetCookie = allCookies.find(row => row.startsWith(cookieName + '='));
    if (targetCookie) {
        const encodedData = targetCookie.split('=')[1];
        return JSON.parse(decodeURIComponent(encodedData));
    }
    return null;
}

// ========== ЕТАП 4: ЗАВАНТАЖЕННЯ ДАНИХ ТА ІНІЦІАЛІЗАЦІЯ ==========
// Асинхронна функція для отримання товарів з JSON
async function fetchProducts() {
    try {
        const response = await fetch('products.json');
        if (!response.ok) throw new Error('Не вдалося завантажити товари');

        products = await response.json();
        displayProducts(products); // Відображаємо товари на сторінці
    } catch (error) {
        console.error('Помилка завантаження:', error);
        productsGrid.innerHTML = '<p class="error">⚠️ Не вдалося завантажити каталог товарів.</p>';
    }
}

// Ініціалізація кошика з Cookie при відкритті сайту
function initCart() {
    const savedCart = getJsonCookie('techstore_cart');
    if (savedCart && Array.isArray(savedCart)) {
        cart = savedCart;
    } else {
        cart = [];
    }
    updateCartUI();
}

// ========== ЕТАП 5: ВІДОБРАЖЕННЯ ТОВАРІВ ТА ГЕНЕРАЦІЯ HTML ==========
// Функція створення HTML-шаблону для 1 картки товару
function createProductCard(product) {
    return `

                            <div class="food-card">
                            <div class="card-image-box">
                                <img src="${product.image}" alt="${product.name}" class="product-image" loading="lazy">
                                <div class="card-overlay-title">${product.title}</div>
                            </div>
                            <div class="card-info">
                                <div class="card-header-row">
                                    <h4>${product.name}</h4>
                                    <span class="price-tag">${product.price} грн</span>
                                </div>
                                <p class="meta-text">${product.description}</p>
                                <p class="stats-text">
                                    ${product.stats["👥"] ? `👥 ${product.stats["👥"]}` : ''}
                                    ${product.stats["🔥"] ? ` • 🔥 ${product.stats["🔥"]}` : ''}
                                    ${product.stats["⭐"] ? ` • ⭐ ${product.stats["⭐"]}` : ''}
                                </p>
                            </div>
                        </div>

  `;
}

// Функція відображення списку товарів у сітці
function displayProducts(itemsToDisplay) {
    productsGrid.innerHTML = ''; // Очищаємо блок перед виводом

    if (itemsToDisplay.length === 0) {
        productsGrid.innerHTML = '<p class="no-results">🔍 За вашим запитом товарів не знайдено.</p>';
        return;
    }

    // Обходимо масив товарів і додаємо картки в DOM
    itemsToDisplay.forEach(product => {
        productsGrid.innerHTML += createProductCard(product);
    });
}

// ========== ЕТАП 6: ЛОГІКА КОШИКА (ДОДАВАННЯ, ЗМІНА, ВИДАЛЕННЯ) ==========
// Додавання товару в кошик за ID
function addToCart(productId) {
    // Шукаємо товар у загальному масиві products
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Перевіряємо чи є вже такий товар у кошику
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity += 1; // Якщо є - збільшуємо кількість
    } else {
        // Якщо немає - додаємо новий об'єкт
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    saveCart();
    updateCartUI();
    showToast(`✅ "${product.name}" додано у кошик!`);
}

// Видалення товару з кошика
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
    showToast('❌ Товар видалено з кошика');
}

// Зміна кількості товару в кошику (+ або -)
function changeQuantity(productId, delta) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    item.quantity += delta;

    // Якщо кількість впала до 0 чи менше — видаляємо товар
    if (item.quantity <= 0) {
        removeFromCart(productId);
    } else {
        saveCart();
        updateCartUI();
    }
}

// Збереження кошика у Cookie
function saveCart() {
    saveJsonCookie('techstore_cart', cart, 7 * 86400); // Зберігаємо на 7 днів
}

// Оновлення інтерфейсу кошика (лічильник + вміст модального вікна)
function updateCartUI() {
    // 1. Рахуємо загальну кількість товарів
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalCount;

    // 2. Рахуємо загальну суму
    const totalSum = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    totalPriceEl.textContent = `${totalSum} грн`;

    // 3. Відображаємо список елементів у модальному вікні
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Ваш кошик порожній 😔</p>';
        checkoutBtn.style.display = 'none';
        clearCartBtn.style.display = 'none';
    } else {
        checkoutBtn.style.display = 'block';
        clearCartBtn.style.display = 'block';

        cartItemsContainer.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-details">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-price">${item.price} грн × ${item.quantity} = ${item.price * item.quantity} грн</div>
        </div>
        <div class="cart-item-controls">
          <button class="btn-qty" onclick="changeQuantity(${item.id}, -1)">-</button>
          <span>${item.quantity}</span>
          <button class="btn-qty" onclick="changeQuantity(${item.id}, 1)">+</button>
          <button class="btn-remove" onclick="removeFromCart(${item.id})">🗑️</button>
        </div>
      </div>
    `).join('');
    }
}

// Очистити весь кошик
function clearCart() {
    cart = [];
    saveCart();
    updateCartUI();
    showToast('🧹 Кошик очищено');
}

// ========== ЕТАП 7: ПОШУК ТА ФІЛЬТРАЦІЯ ==========
function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;

    const filtered = products.filter(product => {
        // Перевірка назви
        const matchesSearch = product.name.toLowerCase().includes(searchTerm);
        // Перевірка категорії
        const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    displayProducts(filtered);
}

// ========== ЕТАП 8: ПОДІЇ ТА МОДАЛЬНЕ ВІКНО ==========
// Відкрити модальне вікно кошика
cartBtn.addEventListener('click', () => {
    cartModal.classList.remove('hidden');
});

// Закрити модальне вікно
closeModalBtn.addEventListener('click', () => {
    cartModal.classList.add('hidden');
    checkoutForm.classList.add('hidden');
});

// Очистити кошик кнопкою
clearCartBtn.addEventListener('click', clearCart);

// Показ форми оформлення замовлення
checkoutBtn.addEventListener('click', () => {
    checkoutForm.classList.toggle('hidden');
});

// Оформлення замовлення (відправка форми)
checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Запобігаємо перезавантаженню сторінки

    const name = document.getElementById('user-name').value;
    const phone = document.getElementById('user-phone').value;
    const city = document.getElementById('user-city').value;

    // Демонстраційне повідомлення про успіх
    alert(`🎉 Дякуємо за замовлення, ${name}!\nМи зателефонуємо вам на номер ${phone} для підтвердження доставки у ${city}.`);

    // Очищаємо кошик і закриваємо вікно
    cart = [];
    saveCart();
    updateCartUI();
    checkoutForm.reset();
    checkoutForm.classList.add('hidden');
    cartModal.classList.add('hidden');
    showToast('✨ Замовлення успішно оформлено!');
});

// Слухачі подій для пошуку та фільтрації
searchInput.addEventListener('input', filterProducts);
categoryFilter.addEventListener('change', filterProducts);

// ========== ДОПОМІЖНІ СПЛИВАЮЧІ ПОВІДОМЛЕННЯ (TOAST) ==========
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    toastContainer.appendChild(toast);

    // Видаляємо через 3 секунди
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ========== СТАРТ ДОДАТКА ==========
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts(); // 1. Завантажуємо товари з JSON
    initCart();      // 2. Ініціалізуємо кошик з Cookie
});
