(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (m) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }

  /* =========================================================
     1) TEMA CLARO / OSCURO
     Cambia data-theme en <html>; todo el color sale de variables CSS.
     ========================================================= */
  var root = document.documentElement;
  var themeToggle = $('#themeToggle'), themeIcon = $('#themeIcon'), themeLabel = $('#themeLabel');

  function applyTheme(theme) {
    var light = theme === 'light';
    root.setAttribute('data-theme', light ? 'light' : 'dark');
    document.body.classList.toggle('light-theme', light);
    themeIcon.className = light ? 'bi bi-moon-stars-fill' : 'bi bi-sun-fill';
    themeLabel.textContent = light ? 'Modo oscuro' : 'Modo claro';
    themeToggle.setAttribute('aria-label', light ? 'Activar modo oscuro' : 'Activar modo claro');
    themeToggle.setAttribute('aria-pressed', String(light));
    themeToggle.title = light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro';
    try { localStorage.setItem('gamestore-theme', light ? 'light' : 'dark'); } catch (e) {}
  }
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  themeToggle.addEventListener('click', function () {
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  /* =========================================================
     2) FILTROS: plataforma + género + búsqueda
     ========================================================= */
  var state = { platform: 'ps5', genre: 'all', term: '' };
  var items = $$('#productGrid .product-item');
  var platformBtns = $$('#platformFilters .filter-btn');
  var genreBtns = $$('#genreFilters .filter-btn');
  var searchInput = $('#gameSearch');
  var noResults = $('#noResults');
  var resultCount = $('#resultCount');

  function norm(s) { return (s || '').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function applyFilters() {
    var term = norm(state.term.trim());
    var plats = state.platform === 'all' ? null : state.platform.split(',');
    var visible = 0;
    items.forEach(function (it) {
      var okP = !plats || plats.indexOf(it.dataset.category) !== -1;
      var okG = state.genre === 'all' || (it.dataset.genre || '').split(' ').indexOf(state.genre) !== -1;
      var okT = !term || norm(it.dataset.name).indexOf(term) !== -1;
      var show = okP && okG && okT;
      it.hidden = !show;
      it.setAttribute('aria-hidden', String(!show));
      if (show) visible++;
    });
    noResults.hidden = visible !== 0;
    resultCount.innerHTML = 'Mostrando <strong>' + visible + '</strong> ' + (visible === 1 ? 'juego' : 'juegos');
    platformBtns.forEach(function (b) {
      var on = b.dataset.platform === state.platform;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
    genreBtns.forEach(function (b) {
      var on = b.dataset.genre === state.genre;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
  }

  platformBtns.forEach(function (b) { b.addEventListener('click', function () { state.platform = b.dataset.platform; applyFilters(); }); });
  genreBtns.forEach(function (b) { b.addEventListener('click', function () { state.genre = b.dataset.genre; applyFilters(); }); });
  searchInput.addEventListener('input', function () { state.term = searchInput.value; applyFilters(); });

  function resetAll() { state = { platform: 'all', genre: 'all', term: '' }; searchInput.value = ''; applyFilters(); }
  $('#resetFilters').addEventListener('click', resetAll);
  $('#noResultsReset').addEventListener('click', resetAll);

  // Menú superior: Géneros y Plataformas también filtran el catálogo
  $$('[data-nav-platform]').forEach(function (a) {
    a.addEventListener('click', function () { state.platform = a.dataset.navPlatform; state.genre = 'all'; applyFilters(); });
  });
  $$('[data-nav-genre]').forEach(function (a) {
    a.addEventListener('click', function () { state.genre = a.dataset.navGenre; state.platform = 'all'; applyFilters(); });
  });

  applyFilters(); // al abrir: solo PS5

  // Si una imagen no carga, se muestra una portada de color con el nombre del juego
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.closest || !img.closest('.game-image')) return;
    // 1.º intento: imagen local de respaldo (carpeta img/)
    if (img.dataset.fallback && !img.dataset.triedFallback) { img.dataset.triedFallback = '1'; img.src = img.dataset.fallback; return; }
    var item = img.closest('.product-item');
    var tag = item && $('.game-tag', item);
    var div = document.createElement('div');
    div.className = 'cover';
    div.innerHTML = '<small>' + esc(tag ? tag.textContent : 'GAMESTORE') + '</small><b>' + esc(item ? item.dataset.name : img.alt) + '</b>';
    img.replaceWith(div);
  }, true);

  /* =========================================================
     3) FAVORITOS
     ========================================================= */
  $$('.wish-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      b.classList.toggle('liked');
      b.innerHTML = b.classList.contains('liked') ? '<i class="bi bi-heart-fill"></i>' : '<i class="bi bi-heart"></i>';
    });
  });

  /* =========================================================
     4) CARRITO
     ========================================================= */
  var cart = [];
  var cartCount = $('#cartCount'), cartItems = $('#cartItems'), cartTotal = $('#cartTotal');
  var toastEl = $('#addedToast');
  function money(v) { return 'Bs ' + v.toLocaleString('es-BO'); }
  function total() { return cart.reduce(function (s, i) { return s + i.price * i.quantity; }, 0); }

  function renderCart() {
    cartCount.textContent = cart.reduce(function (s, i) { return s + i.quantity; }, 0);
    if (!cart.length) {
      cartItems.innerHTML = '<p class="empty-cart">Tu carrito está vacío. ¡Agrega un videojuego!</p>';
    } else {
      cartItems.innerHTML = cart.map(function (item, index) {
        return '<div class="cart-item"><div><strong>' + esc(item.name) + '</strong><div class="cart-sub">' + item.quantity + ' × ' + money(item.price) + '</div></div>' +
               '<div class="text-end"><strong>' + money(item.price * item.quantity) + '</strong><br><button type="button" data-remove="' + index + '" aria-label="Quitar producto"><i class="bi bi-trash"></i> Quitar</button></div></div>';
      }).join('');
    }
    cartTotal.textContent = money(total());
  }

  function showToast(msg) {
    $('#toastMessage').textContent = msg;
    if (window.bootstrap && bootstrap.Toast) bootstrap.Toast.getOrCreateInstance(toastEl).show();
  }

  $$('.buy-btn').forEach(function (button) {
    button.addEventListener('click', function () {
      var name = button.dataset.name, price = Number(button.dataset.price);
      var existing = cart.filter(function (i) { return i.name === name; })[0];
      if (existing) existing.quantity++; else cart.push({ name: name, price: price, quantity: 1 });
      renderCart();
      showToast(name + ' agregado al carrito.');
      var original = button.innerHTML;
      button.innerHTML = '<i class="bi bi-check2"></i> Agregado';
      button.classList.add('added');
      setTimeout(function () { button.innerHTML = original; button.classList.remove('added'); }, 1100);
    });
  });

  cartItems.addEventListener('click', function (e) {
    var rb = e.target.closest('[data-remove]');
    if (rb) { cart.splice(Number(rb.dataset.remove), 1); renderCart(); }
  });

  $('#checkoutBtn').addEventListener('click', function () {
    if (!cart.length) { alert('Tu carrito está vacío. Agrega un videojuego antes de continuar.'); return; }
    alert('¡Gracias por visitar GameStore!\n\nResumen de tu pedido:\n' +
      cart.map(function (i) { return i.name + ' x' + i.quantity; }).join('\n') +
      '\n\nTotal: ' + money(total()) + '\n\nEsta es una demostración académica; no se procesa ningún pago real.');
  });

  renderCart();
})();

