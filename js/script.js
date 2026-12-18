const cart = [];
const cartCount = document.getElementById('cartCount');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const toast = bootstrap.Toast.getOrCreateInstance(document.getElementById('addedToast'));

function money(value){ return 'Bs ' + value.toLocaleString('es-BO'); }
function renderCart(){
  cartCount.textContent = cart.reduce((sum,item)=>sum+item.quantity,0);
  if(cart.length===0){ cartItems.innerHTML='<p class="empty-cart">Tu carrito está vacío. ¡Agrega un videojuego!</p>'; }
  else {
    cartItems.innerHTML = cart.map((item,index)=>`
      <div class="cart-item">
        <div><strong>${item.name}</strong><div class="text-secondary small">${item.quantity} × ${money(item.price)}</div></div>
        <div class="text-end"><strong>${money(item.price*item.quantity)}</strong><br><button type="button" data-remove="${index}" aria-label="Quitar producto"><i class="bi bi-trash"></i> Quitar</button></div>
      </div>`).join('');
  }
  const total=cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
  cartTotal.textContent=money(total);
}
document.querySelectorAll('.buy-btn').forEach(button=>{
  button.addEventListener('click',()=>{
    const name=button.dataset.name, price=Number(button.dataset.price);
    const existing=cart.find(item=>item.name===name);
    if(existing) existing.quantity++; else cart.push({name,price,quantity:1});
    renderCart();
    document.getElementById('toastMessage').textContent=name+' agregado al carrito.';
    toast.show();
    const original=button.innerHTML;
    button.innerHTML='<i class="bi bi-check2"></i> Agregado';
    button.classList.add('added');
    setTimeout(()=>{button.innerHTML=original;button.classList.remove('added');},1100);
  });
});
cartItems.addEventListener('click',event=>{
  const removeButton=event.target.closest('[data-remove]');
  if(removeButton){cart.splice(Number(removeButton.dataset.remove),1);renderCart();}
});
document.getElementById('checkoutBtn').addEventListener('click',()=>{
  if(cart.length===0){alert('Tu carrito está vacío. Agrega un videojuego antes de continuar.');return;}
  const total=cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
  alert('¡Gracias por visitar GameStore!\\n\\nResumen de tu pedido:\\n'+cart.map(item=>item.name+' x'+item.quantity).join('\\n')+'\\n\\nTotal: '+money(total)+'\\n\\nEsta es una demostración académica; no se procesa ningún pago real.');
});
document.querySelectorAll('.wish-btn').forEach(button=>button.addEventListener('click',()=>{
  button.classList.toggle('liked');
  button.innerHTML=button.classList.contains('liked')?'<i class="bi bi-heart-fill"></i>':'<i class="bi bi-heart"></i>';
}));
let activeFilter='ps5';
const searchInput=document.getElementById('gameSearch');
const productItems=Array.from(document.querySelectorAll('#productGrid .product-item'));
function filterProducts(){
  const term=searchInput.value.trim().toLocaleLowerCase('es');
  let visible=0;
  productItems.forEach(item=>{
    const matchesPlatform=item.dataset.category===activeFilter;
    const matchesSearch=(item.dataset.name || '').toLocaleLowerCase('es').includes(term);
    const show=matchesPlatform && matchesSearch;
    // Usar hidden evita que una regla de estilos o Bootstrap vuelva a mostrar otras plataformas.
    item.hidden=!show;
    item.setAttribute('aria-hidden', String(!show));
    if(show) visible++;
  });
  const noResults=document.getElementById('noResults');
  noResults.hidden=visible!==0;
  noResults.classList.toggle('d-none',visible!==0);
}
document.querySelectorAll('.filter-btn').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.filter-btn').forEach(btn=>{
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed','false');
  });
  button.classList.add('active');
  button.setAttribute('aria-pressed','true');
  activeFilter=button.dataset.filter;
  searchInput.value='';
  filterProducts();
  document.getElementById('productGrid').scrollIntoView({behavior:'smooth',block:'nearest'});
}));
searchInput.addEventListener('input',filterProducts);
filterProducts(); // Al abrir la página se muestra únicamente la colección PS5.
renderCart();


// CAMBIO ENTRE MODO OSCURO Y CLARO
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');
function applyTheme(theme){
  const light = theme === 'light';
  document.body.classList.toggle('light-theme', light);
  document.documentElement.dataset.theme = theme;
  if (themeIcon) themeIcon.className = light ? 'bi bi-moon-stars-fill' : 'bi bi-sun-fill';
  if (themeLabel) themeLabel.textContent = light ? 'Modo oscuro' : 'Modo claro';
  if (themeToggle) {
    themeToggle.setAttribute('aria-label', light ? 'Activar modo oscuro' : 'Activar modo claro');
    themeToggle.setAttribute('aria-pressed', String(light));
    themeToggle.title = light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro';
  }
  try { localStorage.setItem('gamestore-theme', theme); } catch(error) { /* La página sigue funcionando sin almacenamiento. */ }
}
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('gamestore-theme') || 'dark'; } catch(error) {}
applyTheme(savedTheme);
themeToggle?.addEventListener('click',()=>{
  const nextTheme = document.body.classList.contains('light-theme') ? 'dark' : 'light';
  applyTheme(nextTheme);
});
