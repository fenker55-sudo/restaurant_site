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

const filterLinks = document.querySelectorAll('.filter-group a[data-filter]');
const categoryBlocks = document.querySelectorAll('.recipes-category-block[data-category]');
const noResultsMsg = document.getElementById('no-results-msg');

function showAllCategories() {
    categoryBlocks.forEach(block => block.style.display = '');
    noResultsMsg.style.display = 'none';
}

function goToGolovna() {
    tabContents.forEach(t => t.classList.remove('active-tab'));
    golovnaTab.classList.add('active-tab');
    navLinks.forEach(l => l.classList.remove('sub-nav-active'));
    document.querySelector('[data-tab="tab-golovna"]').classList.add('sub-nav-active');
}

function filterByCategory(category) {
    const matchedBlock = document.querySelector(`.recipes-category-block[data-category="${category}"]`);

    categoryBlocks.forEach(block => {
        block.style.display = (block === matchedBlock) ? '' : 'none';
    });

    noResultsMsg.style.display = matchedBlock ? 'none' : 'block';

    goToGolovna();
}

filterLinks.forEach(link => {
    link.addEventListener('click', function (event) {
        event.preventDefault();

        const isActive = this.classList.contains('active-filter');

        filterLinks.forEach(l => l.classList.remove('active-filter'));

        if (isActive) {
            showAllCategories();
        } else {
            this.classList.add('active-filter');
            filterByCategory(this.dataset.filter);
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
});