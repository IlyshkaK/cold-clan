const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxGjFsARnfdS2iwkkoYmhbU1ts_1aUYFM4GDeD-cnkR4Xd8fHKMur4qxHyHqxdFcHMz/exec';
async function sendForm(event) {
  event.preventDefault();

  const form = event.target;
  const status =
    document.getElementById('formStatus') ||
    form.querySelector('.form-status') ||
    form.querySelector('[data-form-status]');

  const name = (form.querySelector('[name="name"]') || form.querySelector('input[type="text"]'))?.value?.trim() || '';
  const phone = (form.querySelector('[name="phone"]') || form.querySelector('input[type="tel"]'))?.value?.trim() || '';
  const comment = (form.querySelector('[name="comment"]') || form.querySelector('textarea'))?.value?.trim() || '';

  if (status) status.textContent = 'Отправляем заявку...';

  try {
    await fetch(WEB_APP_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: name,
        phone: phone,
        comment: comment
      })
    });

    if (status) status.textContent = 'Заявка отправлена! Мы скоро свяжемся с вами.';
    form.reset();

    setTimeout(() => {
      if (status) status.textContent = '';
    }, 3500);
  } catch (error) {
    console.error(error);
    if (status) status.textContent = 'Ошибка отправки. Позвоните нам или попробуйте позже.';
  }
}


// Маска телефона: +7 (999) 999-99-99
(function () {
  const input = document.getElementById('phoneInput');
  if (!input) return;

  function formatPhone(value) {
    let digits = value.replace(/\D/g, '');

    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    const part1 = digits.slice(1, 4);
    const part2 = digits.slice(4, 7);
    const part3 = digits.slice(7, 9);
    const part4 = digits.slice(9, 11);

    let result = '+7';
    if (part1) result += ' (' + part1;
    if (part1.length === 3) result += ')';
    if (part2) result += ' ' + part2;
    if (part3) result += '-' + part3;
    if (part4) result += '-' + part4;

    return result;
  }

  input.addEventListener('input', function () {
    this.value = formatPhone(this.value);
  });

  input.addEventListener('focus', function () {
    if (!this.value) this.value = '+7 ';
  });

  input.addEventListener('blur', function () {
    if (this.value.replace(/\D/g, '') === '7') this.value = '';
  });
})();


// Mobile menu
(function () {
  const button = document.querySelector('.mobile-menu-btn');
  const nav = document.querySelector('.nav');
  if (!button || !nav) return;

  button.addEventListener('click', function () {
    nav.classList.toggle('is-open');
    button.textContent = nav.classList.contains('is-open') ? '×' : '☰';
  });

  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      nav.classList.remove('is-open');
      button.textContent = '☰';
    });
  });
})();

















// Back to top button
document.addEventListener('DOMContentLoaded', function () {
  const button = document.getElementById('backToTop');
  if (!button) return;

  function toggleBackToTop() {
    if (window.scrollY > 500) {
      button.classList.add('is-visible');
    } else {
      button.classList.remove('is-visible');
    }
  }

  window.addEventListener('scroll', toggleBackToTop, { passive: true });
  toggleBackToTop();

  button.addEventListener('click', function () {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
});




// Catalog dropdown filters, search and sorting
document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('catalogGrid');
  const cards = Array.from(document.querySelectorAll('.catalog-card'));
  if (!grid || !cards.length) return;

  const originalOrder = cards.slice();
  const search = document.getElementById('catalogSearch');
  const typeButtons = document.querySelectorAll('.catalog-filter');
  const areaFilter = document.getElementById('areaFilter');
  const sortFilter = document.getElementById('sortFilter');
  const minInput = document.getElementById('minPriceInput');
  const maxInput = document.getElementById('maxPriceInput');
  const minLabel = document.getElementById('minPriceLabel');
  const maxLabel = document.getElementById('maxPriceLabel');
  const resetButton = document.getElementById('filterReset');
  const filterButton = document.getElementById('filterMenuBtn');
  const filterDropdown = document.getElementById('filterDropdown');

  let currentType = 'all';

  function getPrice(card) {
    const strong = card.querySelector('.catalog-bottom strong');
    if (!strong) return 0;

    const value = Number(strong.textContent.replace(/\D/g, ''));
    return Number.isFinite(value) ? value : 0;
  }

  function formatPrice(value) {
    return new Intl.NumberFormat('ru-RU').format(value || 0) + ' ₽';
  }

  const prices = cards.map(getPrice).filter(value => value > 0);
  const minCatalogPrice = prices.length ? Math.min(...prices) : 0;
  const maxCatalogPrice = prices.length ? Math.max(...prices) : 0;

  function setDefaultPrices() {
    if (!minInput || !maxInput) return;

    minInput.min = minCatalogPrice;
    minInput.max = maxCatalogPrice;
    maxInput.min = minCatalogPrice;
    maxInput.max = maxCatalogPrice;

    minInput.value = minCatalogPrice;
    maxInput.value = maxCatalogPrice;
  }

  function readPriceInput(input, fallback) {
    if (!input) return fallback;
    const raw = String(input.value || '').replace(/\s/g, '');
    const value = Number(raw);
    return Number.isFinite(value) && raw !== '' ? value : fallback;
  }

  function updatePriceLabels() {
    if (minLabel) minLabel.textContent = formatPrice(readPriceInput(minInput, minCatalogPrice));
    if (maxLabel) maxLabel.textContent = formatPrice(readPriceInput(maxInput, maxCatalogPrice));
  }

  function normalizePriceInputs() {
    if (!minInput || !maxInput) return;

    let min = readPriceInput(minInput, minCatalogPrice);
    let max = readPriceInput(maxInput, maxCatalogPrice);

    // Нормализуем только после завершения ввода, чтобы поле "От" не сбрасывалось
    // обратно к старому значению при наборе первой цифры.
    if (min < 0) min = 0;
    if (max < 0) max = 0;
    if (max < min) max = min;

    minInput.value = min;
    maxInput.value = max;
    updatePriceLabels();
  }

  function sortCards(list) {
    const sort = sortFilter?.value || 'default';

    if (sort === 'price-desc') {
      return list.slice().sort((a, b) => getPrice(b) - getPrice(a));
    }

    if (sort === 'price-asc') {
      return list.slice().sort((a, b) => getPrice(a) - getPrice(b));
    }

    return originalOrder.filter(card => list.includes(card));
  }

  function applyCatalogFilters() {
    const q = (search?.value || '').trim().toLowerCase();
    const area = areaFilter?.value || 'all';
    const minPrice = readPriceInput(minInput, minCatalogPrice);
    const maxPrice = readPriceInput(maxInput, maxCatalogPrice);

    const visibleCards = cards.filter(card => {
      const name = card.dataset.name || '';
      const type = card.dataset.type || '';
      const cardArea = card.dataset.area || '';
      const price = getPrice(card);

      const matchSearch = !q || name.includes(q);
      const matchType = currentType === 'all' || type === currentType;
      const matchArea = area === 'all' || cardArea === area;
      const matchPrice = price >= minPrice && price <= maxPrice;

      return matchSearch && matchType && matchArea && matchPrice;
    });

    const sortedCards = sortCards(visibleCards);
    const visibleSet = new Set(visibleCards);

    sortedCards.forEach(card => grid.appendChild(card));
    originalOrder.forEach(card => {
      if (!visibleSet.has(card)) grid.appendChild(card);
      card.hidden = !visibleSet.has(card);
    });

    updatePriceLabels();
  }

  if (filterButton && filterDropdown) {
    filterButton.addEventListener('click', function (event) {
      event.stopPropagation();
      const isOpen = filterDropdown.classList.toggle('is-open');
      filterButton.classList.toggle('is-open', isOpen);
      filterButton.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.addEventListener('click', function (event) {
      if (!filterDropdown.contains(event.target) && !filterButton.contains(event.target)) {
        filterDropdown.classList.remove('is-open');
        filterButton.classList.remove('is-open');
        filterButton.setAttribute('aria-expanded', 'false');
      }
    });
  }

  typeButtons.forEach(button => {
    button.addEventListener('click', () => {
      typeButtons.forEach(item => item.classList.remove('active'));
      button.classList.add('active');
      currentType = button.dataset.filter || 'all';
      applyCatalogFilters();
    });
  });

  [search, areaFilter, sortFilter].forEach(element => {
    if (!element) return;
    element.addEventListener('input', applyCatalogFilters);
    element.addEventListener('change', applyCatalogFilters);
  });

  [minInput, maxInput].forEach(element => {
    if (!element) return;

    element.addEventListener('input', function () {
      updatePriceLabels();
      applyCatalogFilters();
    });

    element.addEventListener('change', function () {
      normalizePriceInputs();
      applyCatalogFilters();
    });

    element.addEventListener('blur', function () {
      normalizePriceInputs();
      applyCatalogFilters();
    });
  });

  if (resetButton) {
    resetButton.addEventListener('click', () => {
      currentType = 'all';

      typeButtons.forEach(item => item.classList.remove('active'));
      const allButton = document.querySelector('.catalog-filter[data-filter="all"]');
      if (allButton) allButton.classList.add('active');

      if (search) search.value = '';
      if (areaFilter) areaFilter.value = 'all';
      if (sortFilter) sortFilter.value = 'default';

      setDefaultPrices();
      applyCatalogFilters();
    });
  }

  setDefaultPrices();
  updatePriceLabels();
  applyCatalogFilters();
});



// Catalog request modal + Google Sheets/Telegram submit
document.addEventListener('DOMContentLoaded', function () {
  const modal = document.getElementById('requestModal');
  if (!modal) return;

  const form = document.getElementById('catalogRequestForm');
  const status = document.getElementById('catalogRequestStatus');
  const productInput = document.getElementById('requestProduct');
  const commentField = modal.querySelector('textarea[name="comment"]');
  const phoneInput = modal.querySelector('input[name="phone"]');

  function formatPhone(value) {
    let digits = value.replace(/\D/g, '');

    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    const code = digits.slice(1, 4);
    const part1 = digits.slice(4, 7);
    const part2 = digits.slice(7, 9);
    const part3 = digits.slice(9, 11);

    let result = '+7';
    if (code) result += ' (' + code;
    if (code.length === 3) result += ')';
    if (part1) result += ' ' + part1;
    if (part2) result += '-' + part2;
    if (part3) result += '-' + part3;

    return result;
  }

  if (phoneInput) {
    phoneInput.setAttribute('maxlength', '18');
    phoneInput.setAttribute('autocomplete', 'tel');

    phoneInput.addEventListener('focus', function () {
      if (!phoneInput.value) phoneInput.value = '+7 ';
    });

    phoneInput.addEventListener('input', function () {
      phoneInput.value = formatPhone(phoneInput.value);
    });

    phoneInput.addEventListener('keydown', function (event) {
      const allowed = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
      if (allowed.includes(event.key) || event.ctrlKey || event.metaKey) return;

      const digits = phoneInput.value.replace(/\D/g, '');
      if (!/\d/.test(event.key) || digits.length >= 11) {
        event.preventDefault();
      }
    });

    phoneInput.addEventListener('blur', function () {
      if (phoneInput.value.replace(/\D/g, '') === '7') phoneInput.value = '';
    });
  }

  function openRequestModal(productName) {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    if (productInput) productInput.value = productName || '';
    if (commentField) {
      commentField.value = productName ? 'Интересует кондиционер: ' + productName : '';
    }

    setTimeout(function () {
      const firstInput = modal.querySelector('input[name="name"]');
      if (firstInput) firstInput.focus();
    }, 80);
  }

  function closeRequestModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  document.addEventListener('click', function (event) {
    const openButton = event.target.closest('.catalog-request-open');
    if (openButton) {
      event.preventDefault();
      event.stopPropagation();

      const card = openButton.closest('.catalog-card');
      const title = card ? (card.querySelector('h3')?.textContent || '').trim() : '';
      openRequestModal(title);
      return;
    }

    if (event.target.closest('[data-request-close]')) {
      closeRequestModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) {
      closeRequestModal();
    }
  });

  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      const name = form.querySelector('[name="name"]')?.value.trim() || '';
      const phone = form.querySelector('[name="phone"]')?.value.trim() || '';
      const comment = form.querySelector('[name="comment"]')?.value.trim() || '';
      const product = productInput ? productInput.value.trim() : '';

      const finalComment = product && !comment.includes(product)
        ? (comment ? comment + '\n\n' : '') + 'Выбранная модель: ' + product
        : comment;

      if (status) status.textContent = 'Отправляем заявку...';

      try {
        await fetch(WEB_APP_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: name,
            phone: phone,
            comment: finalComment,
            product: product
          })
        });

        if (status) status.textContent = 'Заявка отправлена! Мы скоро свяжемся с вами.';
        form.reset();

        setTimeout(function () {
          closeRequestModal();
          if (status) status.textContent = '';
        }, 1200);
      } catch (error) {
        console.error(error);
        if (status) status.textContent = 'Ошибка отправки. Позвоните нам или попробуйте позже.';
      }
    });
  }
});
