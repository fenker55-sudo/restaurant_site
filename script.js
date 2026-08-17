const CATEGORY_MAP = {
    'kuhni': 'kuhni',
    'dieta': 'dieta',
    'vypichka': 'vypichka',
    'bez moloka': 'bez-moloka',
    'bez yaets': 'bez-yaets',
    'bez cukru': 'bez-cukru',
    'bez glutenu': 'bez-glutenu',
    'aziyska': 'aziyska',
    'italiyska': 'italiyska',
    'kytayska': 'kytayska',
    'tayska': 'tayska'
};

let products = [];

async function fetchProducts() {
    try {
        const response = await fetch('products.json');
        if (!response.ok) throw new Error('Не вдалося завантажити товари');

        products = await response.json();
        renderAllProducts();
        performSearch();
    } catch (error) {
        console.error('Помилка завантаження:', error);
    }
}

function createCardHTML(product) {
    const stats = product.stats || {};
    const statParts = [];
    if (stats['👥']) statParts.push(`👥 ${stats['👥']}`);
    if (stats['🔥']) statParts.push(`🔥 ${stats['🔥']}`);
    if (stats['⭐']) statParts.push(`${stats['⭐']}`);
    const statsLine = statParts.join(' • ');

    return `
        <div class="food-card" data-id="${product.id}">
            <div class="card-image-box">
                <img src="${product.image}" alt="${product.name}" loading="lazy">
                ${product.title ? `<div class="card-overlay-title">${product.title}</div>` : ''}
            </div>
            <div class="card-info">
                <div class="card-header-row">
                    <h4>${product.name}</h4>
                    <span class="price-tag">${product.price} грн</span>
                </div>
                <p class="meta-text">${product.description}</p>
                <p class="stats-text">${statsLine}</p>
                <button class="btn-order" data-id="${product.id}">Замовити</button>
            </div>
        </div>`;
}

function renderAllProducts() {
    Object.entries(CATEGORY_MAP).forEach(([jsonCategory, dataCategory]) => {
        const block = document.querySelector(`.recipes-category-block[data-category="${dataCategory}"]`);
        if (!block) return;

        const grid = block.querySelector('.recipes-grid');
        if (!grid) return;

        const items = products.filter(p => p.category === jsonCategory);
        grid.innerHTML = items.map(createCardHTML).join('');
    });
}

const navLinks = document.querySelectorAll('.content-sub-nav a');
const tabContents = document.querySelectorAll('.tab-content');
const golovnaTab = document.getElementById('tab-golovna');

navLinks.forEach(link => {
    link.addEventListener('click', function (event) {
        event.preventDefault();

        navLinks.forEach(item => item.classList.remove('sub-nav-active'));
        this.classList.add('sub-nav-active');

        tabContents.forEach(content => content.classList.remove('active-tab'));

        const targetId = this.getAttribute('data-tab');
        const targetContent = document.getElementById(targetId);
        if (targetContent) {
            targetContent.classList.add('active-tab');
        }
    });
});

function goToGolovna() {
    tabContents.forEach(t => t.classList.remove('active-tab'));
    golovnaTab.classList.add('active-tab');
    navLinks.forEach(l => l.classList.remove('sub-nav-active'));
    const golovnaLink = document.querySelector('[data-tab="tab-golovna"]');
    if (golovnaLink) golovnaLink.classList.add('sub-nav-active');
}

const searchInput = document.querySelector('.search-bar input');
const categorySelect = document.querySelector('.search-bar select');
const searchBtn = document.querySelector('.search-bar .search-btn');
const filterLinks = document.querySelectorAll('.filter-group a[data-filter]');
const categoryBlocks = document.querySelectorAll('.recipes-category-block[data-category]');
const noResultsMsg = document.getElementById('no-results-msg');

function populateCategorySelect() {
    const defaultOption = categorySelect.querySelector('option');
    if (defaultOption) defaultOption.value = 'all';

    categoryBlocks.forEach(block => {
        const value = block.dataset.category;
        const heading = block.querySelector('.category-heading');
        if (!heading) return;

        const option = document.createElement('option');
        option.value = value;
        option.textContent = heading.textContent;
        categorySelect.appendChild(option);
    });
}

function setActiveFilterLink(category) {
    filterLinks.forEach(link => {
        link.classList.toggle('active-filter', link.dataset.filter === category);
    });
}

function performSearch() {
    const term = searchInput.value.trim().toLowerCase();
    const selectedCategory = categorySelect.value || 'all';
    let anyResults = false;

    categoryBlocks.forEach(block => {
        const blockCategory = block.dataset.category;
        const categoryMatches = selectedCategory === 'all' || selectedCategory === blockCategory;

        if (!categoryMatches) {
            block.style.display = 'none';
            return;
        }

        const cards = block.querySelectorAll('.food-card');
        let blockHasMatch = false;

        cards.forEach(card => {
            const titleEl = card.querySelector('h4');
            const title = titleEl ? titleEl.textContent.toLowerCase() : '';
            const matches = title.includes(term);
            card.style.display = matches ? '' : 'none';
            if (matches) blockHasMatch = true;
        });

        block.style.display = blockHasMatch ? '' : 'none';
        if (blockHasMatch) anyResults = true;
    });

    noResultsMsg.style.display = anyResults ? 'none' : 'block';
    goToGolovna();
}

filterLinks.forEach(link => {
    link.addEventListener('click', function (event) {
        event.preventDefault();

        const isActive = this.classList.contains('active-filter');
        const newCategory = isActive ? 'all' : this.dataset.filter;

        categorySelect.value = newCategory;
        setActiveFilterLink(isActive ? null : this.dataset.filter);
        performSearch();
    });
});

categorySelect.addEventListener('change', function () {
    setActiveFilterLink(this.value === 'all' ? null : this.value);
    performSearch();
});

searchInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        performSearch();
    }
});
if (searchBtn) {
    searchBtn.addEventListener('click', function (event) {
        event.preventDefault();
        performSearch();
    });
}

const CART_STORAGE_KEY = 'cookbook_cart';
let cart = [];

function loadCart() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        cart = raw ? JSON.parse(raw) : [];
    } catch (e) {
        cart = [];
    }
}

function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function updateCartBadge() {
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountEl) cartCountEl.textContent = totalQty;
}

function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }
    saveCart();
    updateCartBadge();
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== id);
    }
    saveCart();
    updateCartBadge();
    renderCartModal();
}

function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    updateCartBadge();
    renderCartModal();
}

function cartTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

const cartOverlay = document.getElementById('cart-modal-overlay');
const cartModalBody = document.getElementById('cart-modal-body');
const cartModalTitle = document.getElementById('cart-modal-title');
const cartCloseBtn = document.getElementById('cart-modal-close');
const cartTriggerBtn = document.querySelector('.cart');

let cartView = 'cart';

function openCartModal() {
    cartView = 'cart';
    renderCartModal();
    cartOverlay.classList.add('open');
}

function closeCartModal() {
    cartOverlay.classList.remove('open');
}

function renderCartModal() {
    if (!cartModalBody) return;

    if (cartView === 'cart') {
        cartModalTitle.textContent = 'Кошик';

        if (cart.length === 0) {
            cartModalBody.innerHTML = `<p class="cart-empty-msg">Кошик порожній 😔</p>`;
            return;
        }

        const itemsHTML = cart.map(item => `
            <div class="cart-item">
                <img src="${item.image}" class="cart-item-img" alt="${item.name}">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${item.price} грн / шт</div>
                </div>
                <div class="cart-item-qty">
                    <button class="qty-btn" data-action="minus" data-id="${item.id}">−</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" data-action="plus" data-id="${item.id}">+</button>
                </div>
                <div class="cart-item-subtotal">${item.price * item.quantity} грн</div>
                <button class="cart-item-remove" data-action="remove" data-id="${item.id}">🗑️</button>
            </div>
        `).join('');

        cartModalBody.innerHTML = `
            <div class="cart-items-list">${itemsHTML}</div>
            <div class="cart-modal-footer">
                <div class="cart-total">Разом: <strong>${cartTotal()} грн</strong></div>
                <button class="btn-checkout" data-action="checkout">Оформити замовлення</button>
            </div>
        `;
    } else if (cartView === 'summary') {
        cartModalTitle.textContent = 'Підсумок замовлення';

        const itemsHTML = cart.map(item => `
            <div class="summary-row">
                <span>${item.name} × ${item.quantity}</span>
                <span>${item.price * item.quantity} грн</span>
            </div>
        `).join('');

        cartModalBody.innerHTML = `
            <div class="cart-summary-list">${itemsHTML}</div>
            <div class="cart-modal-footer">
                <div class="cart-total">До сплати: <strong>${cartTotal()} грн</strong></div>
                <div class="cart-summary-actions">
                    <button class="btn-back" data-action="back">← Назад</button>
                    <button class="btn-pay" data-action="pay">Оплатити</button>
                </div>
            </div>
        `;
    } else if (cartView === 'success') {
        cartModalTitle.textContent = 'Замовлення оформлено';

        cartModalBody.innerHTML = `
            <div class="cart-success">
                <p class="cart-success-icon">🎉</p>
                <p class="cart-success-text">Дякуємо! Оплата пройшла успішно.</p>
                <button class="btn-close-success" data-action="close-success">Закрити</button>
            </div>
        `;
    }
}

if (cartModalBody) {
    cartModalBody.addEventListener('click', function (event) {
        const target = event.target.closest('[data-action]');
        if (!target) return;

        const action = target.dataset.action;
        const id = target.dataset.id ? parseInt(target.dataset.id, 10) : null;

        if (action === 'plus') changeQty(id, 1);
        else if (action === 'minus') changeQty(id, -1);
        else if (action === 'remove') removeFromCart(id);
        else if (action === 'checkout') { cartView = 'summary'; renderCartModal(); }
        else if (action === 'back') { cartView = 'cart'; renderCartModal(); }
        else if (action === 'pay') {
            cart = [];
            saveCart();
            updateCartBadge();
            cartView = 'success';
            renderCartModal();
        } else if (action === 'close-success') {
            cartView = 'cart';
            closeCartModal();
        }
    });
}

if (cartTriggerBtn) {
    cartTriggerBtn.addEventListener('click', openCartModal);
}
if (cartCloseBtn) {
    cartCloseBtn.addEventListener('click', closeCartModal);
}
if (cartOverlay) {
    cartOverlay.addEventListener('click', function (event) {
        if (event.target === cartOverlay) closeCartModal();
    });
}

const cartCountEl = document.querySelector('.cart-count');

document.addEventListener('click', function (event) {
    const btn = event.target.closest('.btn-order');
    if (!btn) return;

    const id = parseInt(btn.dataset.id, 10);
    const product = products.find(p => p.id === id);
    if (!product) return;

    addToCart(product);

    const originalText = btn.textContent;
    btn.textContent = 'Додано ✓';
    btn.classList.add('ordered');
    setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove('ordered');
    }, 1000);
});

const heroMoreBtn = document.querySelector('.btn-more');
if (heroMoreBtn) {
    heroMoreBtn.addEventListener('click', function (event) {
        event.preventDefault();
        const target = document.querySelector('.main-recipes-content');
        if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
}

const logo = document.querySelector('.logo');
if (logo) {
    logo.style.cursor = 'pointer';
    logo.addEventListener('click', function () {
        searchInput.value = '';
        categorySelect.value = 'all';
        setActiveFilterLink(null);
        performSearch();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadCart();
    updateCartBadge();
    populateCategorySelect();
    fetchProducts();
});