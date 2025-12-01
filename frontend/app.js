/*****************************************
 * CONFIG
 *****************************************/
const API_BASE = "http://127.0.0.1:8000/api";

let authModal;
let lastProductToBuy = null;
let cartModal;


/*****************************************
 * CARRITO (localStorage)
 *****************************************/
function getCart() {
  return JSON.parse(localStorage.getItem("cart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function updateCartCount() {
  const cart = getCart();
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const countEl = document.getElementById("cart-count");
  if (countEl) countEl.textContent = totalItems;
}

function addToCart(id, nombre, precio) {
  let cart = getCart();
  const numericPrice = Number(precio);

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id,
      nombre,
      price: numericPrice,
      quantity: 1,
    });
  }

  saveCart(cart);
  updateCartCount();
  showToast("Producto añadido al carrito", "success");
}

function removeFromCart(id) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== id);
  saveCart(cart);
  renderCart();
  updateCartCount();
}

function clearCart() {
  saveCart([]);
  renderCart();
  updateCartCount();
}

function renderCart() {
  const cart = getCart();
  const tbody = document.getElementById("cart-table-body");
  const emptyMsg = document.getElementById("cart-empty");
  const content = document.getElementById("cart-content");
  const totalEl = document.getElementById("cart-total");

  if (!tbody || !emptyMsg || !content || !totalEl) return;

  tbody.innerHTML = "";

  if (cart.length === 0) {
    emptyMsg.classList.remove("d-none");
    content.classList.add("d-none");
    totalEl.textContent = "$0";
    return;
  }

  emptyMsg.classList.add("d-none");
  content.classList.remove("d-none");

  let total = 0;

  cart.forEach(item => {
    const subtotal = item.price * item.quantity;
    total += subtotal;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.nombre}</td>
      <td class="text-end">$${item.price.toLocaleString("es-CL")}</td>
      <td class="text-center">${item.quantity}</td>
      <td class="text-end">$${subtotal.toLocaleString("es-CL")}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-danger"
                onclick="removeFromCart(${item.id})">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  totalEl.textContent = "$" + total.toLocaleString("es-CL");
}

/*****************************************
 * ACTUALIZAR UI SEGÚN SESIÓN
 *****************************************/
function updateAuthUI() {
  const rol = localStorage.getItem("rol");
  const nombre = localStorage.getItem("nombre") || "Cliente";

  const authButtons = document.getElementById("auth-buttons");
  const userInfoArea = document.getElementById("user-info-area");
  const userGreeting = document.getElementById("user-greeting");
  const cartArea = document.getElementById("cart-area");

  if (rol === "cliente") {
    // Ocultamos login/registro
    if (authButtons) authButtons.classList.add("d-none");

    // Mostramos info de usuario
    if (userInfoArea) userInfoArea.classList.remove("d-none");
    if (userGreeting) userGreeting.textContent = `Hola, ${nombre}`;

    // Mostramos carrito
    if (cartArea) cartArea.classList.remove("d-none");
  } else {
    // No logeado o admin (en index rediriges admin igual)
    if (authButtons) authButtons.classList.remove("d-none");
    if (userInfoArea) userInfoArea.classList.add("d-none");
    if (cartArea) cartArea.classList.add("d-none");
  }

  // Actualizar contador del carrito siempre
  updateCartCount();
}





/*****************************************
 * INICIALIZACIÓN
 *****************************************/


document.addEventListener("DOMContentLoaded", () => {
  authModal = new bootstrap.Modal(document.getElementById("authModal"));

  // Modal carrito
  const cartModalEl = document.getElementById("cartModal");
  if (cartModalEl) {
    cartModal = new bootstrap.Modal(cartModalEl);
  }

  // Abrir modal login
  document.getElementById("btn-open-login").addEventListener("click", () => {
    switchToTab("login");
    authModal.show();
  });

  // Abrir modal registro
  document.getElementById("btn-open-register").addEventListener("click", () => {
    switchToTab("register");
    authModal.show();
  });

  // Abrir modal carrito
  const cartBtn = document.getElementById("btn-open-cart");
  if (cartBtn && cartModal) {
    cartBtn.addEventListener("click", () => {
      renderCart();
      cartModal.show();
    });
  }

  // Botón vaciar carrito
  const btnClear = document.getElementById("btn-cart-clear");
  if (btnClear) {
    btnClear.addEventListener("click", () => {
      clearCart();
      showToast("Carrito vaciado", "info");
    });
  }

  // Botón finalizar compra
  const btnCheckout = document.getElementById("btn-cart-checkout");
  if (btnCheckout) {
    btnCheckout.addEventListener("click", () => {
      const cart = getCart();
      if (!cart.length) {
        showToast("Tu carrito está vacío", "warning");
        return;
      }
      showToast("Función de compra múltiple aún no implementada 😄", "info");
    });
  }

  // Scroll
  const scrollBtn = document.getElementById("btn-scroll-products");
  if (scrollBtn) {
    scrollBtn.addEventListener("click", () => {
      document.getElementById("productos-section").scrollIntoView({ behavior: "smooth" });
    });
  }



  
  // Formularios
  document.getElementById("login-form").addEventListener("submit", onLoginSubmit);
  document.getElementById("register-form").addEventListener("submit", onRegisterSubmit);

  // Logout
  const logoutBtn = document.getElementById("btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("token");
      localStorage.removeItem("rol");
      localStorage.removeItem("email");
      localStorage.removeItem("nombre");
      clearCart();          // opcional: limpiar carrito al salir
      showToast("Sesión cerrada", "info");
      updateAuthUI();
    });
  }

  // Inicializar UI según sesión guardada (si había)
  updateAuthUI();

  // Cargar productos
  cargarProductosPublicos();
});



/*****************************************
 * CAMBIAR ENTRE PESTAÑAS LOGIN/REGISTRO
 *****************************************/
function switchToTab(tab) {
  if (tab === "login") {
    new bootstrap.Tab(document.getElementById("login-tab")).show();
  } else {
    new bootstrap.Tab(document.getElementById("register-tab")).show();
  }
}


/*****************************************
 * MOSTRAR TOAST
 *****************************************/
function showToast(message, type = "primary") {
  const toastEl = document.getElementById("mainToast");
  const bodyEl = document.getElementById("toast-message");

  toastEl.className = `toast align-items-center text-bg-${type} border-0`;
  bodyEl.textContent = message;

  const toast = new bootstrap.Toast(toastEl);
  toast.show();
}


/*****************************************
 * CARGAR PRODUCTOS PÚBLICOS
 *****************************************/
async function cargarProductosPublicos() {
  const container = document.getElementById("products-container");
  const countEl = document.getElementById("productos-count");

  container.innerHTML = "<p>Cargando productos...</p>";

  try {
    const resp = await fetch(`${API_BASE}/productos`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

    const productos = await resp.json();
    countEl.textContent = `${productos.length} producto(s) disponibles`;

    if (productos.length === 0) {
      container.innerHTML = "<p>No hay productos disponibles.</p>";
      return;
    }

    container.innerHTML = "";
    productos.forEach((p) => {
      const col = document.createElement("div");
      col.className = "col-12 col-md-4 col-lg-3";

      col.innerHTML = `
  <div class="card h-100 shadow-sm product-card">
    <div class="card-body d-flex flex-column">
      ${
        p.imagen_url
          ? `<div class="product-card-img-wrapper mb-3">
               <img src="${p.imagen_url}" alt="${p.nombre}" class="product-card-img">
             </div>`
          : ""
      }
      <h5 class="card-title">${p.nombre}</h5>
      <p class="card-text text-muted" style="min-height: 60px;">
        ${p.descripcion}
      </p>
      <p class="price-tag mb-1">
        $${Number(p.precio).toLocaleString("es-CL")}
      </p>
      <p class="text-secondary mb-2">Stock: ${p.stock}</p>
            <button class="btn btn-primary mt-auto btn-add-cart"
              data-id="${p.id}"
              data-name="${p.nombre.replace(/'/g, "\\'")}"
              data-price="${p.precio}">
        Añadir al carrito
      </button>

    </div>
  </div>
`;


      container.appendChild(col);
    });

    // Listeners comprar
   // Listeners "Añadir al carrito"
container.querySelectorAll(".btn-add-cart").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const id = Number(e.currentTarget.getAttribute("data-id"));
    const nombre = e.currentTarget.getAttribute("data-name");
    const precio = Number(e.currentTarget.getAttribute("data-price"));
    addToCart(id, nombre, precio);
  });
});


  } catch (err) {
    console.error(err);
    container.innerHTML = "<p>Error al cargar productos.</p>";
    countEl.textContent = "";
  }
}


/*****************************************
 * CLICK EN BOTÓN COMPRAR
 *****************************************/
function onBuyClick(productId) {
  const token = localStorage.getItem("token");
  const rol = localStorage.getItem("rol");

  lastProductToBuy = productId;

  if (!token) {
    switchToTab("login");
    authModal.show();
  } else if (rol !== "cliente") {
    showToast("Debes iniciar sesión como cliente para comprar.", "warning");
  } else {
    comprarProducto(productId);
  }
}


/*****************************************
 * LOGIN
 *****************************************/
async function onLoginSubmit(e) {
  e.preventDefault();

  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");

  errorEl.classList.add("d-none");

  try {
    const resp = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await resp.json();

    if (!resp.ok) {
      errorEl.textContent = data.detail || "Error al iniciar sesión";
      errorEl.classList.remove("d-none");
      return;
    }

    // Guardamos token y datos
    localStorage.setItem("token", data.token);
    localStorage.setItem("rol", data.user.rol);
    localStorage.setItem("email", data.user.email);
    localStorage.setItem("nombre", data.user.nombre);

    // 🔥 REDIRECCIÓN AUTOMÁTICA SEGÚN ROL
    if (data.user.rol === "admin") {
      showToast("Sesión iniciada como ADMIN", "success");
      setTimeout(() => {
        window.location.href = "admin.html";
      }, 800);
      return;
    }

    // CLIENTE
    showToast("Sesión iniciada correctamente", "success");
    authModal.hide();

    // Actualizar navbar y carrito
    updateAuthUI();

    if (lastProductToBuy) {
      comprarProducto(lastProductToBuy);
      lastProductToBuy = null;
    }

  } catch (err) {
    console.error(err);
    errorEl.textContent = "Error de conexión con el servidor";
    errorEl.classList.remove("d-none");
  }
}


/*****************************************
 * REGISTRO
 *****************************************/
async function onRegisterSubmit(e) {
  e.preventDefault();

  const nombre = document.getElementById("register-name").value;
  const email = document.getElementById("register-email").value;
  const password = document.getElementById("register-password").value;

  const errorEl = document.getElementById("register-error");
  const successEl = document.getElementById("register-success");

  errorEl.classList.add("d-none");
  successEl.classList.add("d-none");

  try {
   const resp = await fetch(`${API_BASE}/registro/`, {  // 👈 SLASH FINAL
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, email, password }),
    });

    // Intentamos leer JSON, pero sin rompernos si viene HTML (por ejemplo un 500)
    let data = {};
    try {
      data = await resp.json();
    } catch (_) {
      // no es JSON, lo dejamos vacío
    }

    if (!resp.ok) {
      errorEl.textContent = data.detail || "Error al registrarse";
      errorEl.classList.remove("d-none");
      return;
    }

    successEl.textContent = "Cuenta creada correctamente. Ahora inicia sesión.";
    successEl.classList.remove("d-none");
    showToast("Cuenta creada. Inicia sesión.", "success");

    setTimeout(() => {
      switchToTab("login");
    }, 1200);

  } catch (err) {
    console.error(err);
    errorEl.textContent = "Error de conexión con el servidor";
    errorEl.classList.remove("d-none");
  }
}


/*****************************************
 * PROCESAR COMPRA (cliente autenticado)
 *****************************************/
async function comprarProducto(productId) {
  const token = localStorage.getItem("token");
  const rol = localStorage.getItem("rol");

  if (!token || rol !== "cliente") {
    showToast("Debes iniciar sesión como cliente.", "warning");
    return;
  }

  try {
    const resp = await fetch(`${API_BASE}/comprar/${productId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ cantidad: 1 })
    });

    const data = await resp.json();

    if (resp.status === 201) {
      showToast("Compra realizada con éxito 🎉", "success");
      cargarProductosPublicos(); // actualizar stock
    } else {
      showToast(data.detail || "No se pudo realizar la compra", "danger");
    }

  } catch (err) {
    console.error(err);
    showToast("Error de conexión con el servidor", "danger");
  }
}



