// admin.js
const API_BASE = "http://127.0.0.1:8000/api";

document.addEventListener("DOMContentLoaded", () => {
  // 1. Validar sesión y rol
  const token = localStorage.getItem("token");
  const rol = localStorage.getItem("rol");
  const email = localStorage.getItem("email") || "admin@perfumes.cl";

  if (!token || rol !== "admin") {
    // Si no es admin, lo mandamos al home
    window.location.href = "index.html";
    return;
  }

  // 2. Mostrar nombre del admin
  document.getElementById("admin-name").textContent = email;

  // 3. Eventos
  document
    .getElementById("btn-logout")
    .addEventListener("click", handleLogout);

  document
    .getElementById("product-form")
    .addEventListener("submit", handleSaveProduct);

  document
    .getElementById("btn-cancel-edit")
    .addEventListener("click", resetForm);

  // 4. Cargar productos
  loadProducts();
});

/* Helper: mostrar mensaje en el panel izquierdo */
function showAdminAlert(message, type = "success") {
  const alertEl = document.getElementById("admin-alert");
  alertEl.className = `alert alert-${type}`;
  alertEl.textContent = message;
  alertEl.classList.remove("d-none");

  setTimeout(() => {
    alertEl.classList.add("d-none");
  }, 3000);
}

/* Cerrar sesión */
function handleLogout() {
  localStorage.removeItem("token");
  localStorage.removeItem("rol");
  localStorage.removeItem("email");
  window.location.href = "index.html";
}

/* Cargar productos y pintar tabla */
/* Cargar productos y pintar tabla */
async function loadProducts() {
  const tbody = document.getElementById("products-table-body");
  tbody.innerHTML = `
    <tr>
      <td colspan="7" class="text-center py-3">Cargando productos...</td>
    </tr>
  `;

  try {
    const token = localStorage.getItem("token");

    const resp = await fetch(`${API_BASE}/productos`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`, // no estorba aunque el endpoint sea público
      },
    });

    if (!resp.ok) {
      throw new Error(`Error HTTP ${resp.status}`);
    }

    const productos = await resp.json();

    if (!Array.isArray(productos) || productos.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center py-3">
            No hay productos registrados.
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = "";

    productos.forEach((p) => {
      const tr = document.createElement("tr");

tr.innerHTML = `
  <td>${p.id}</td>
  <td>${p.nombre}</td>
  <td class="d-none d-md-table-cell">${p.descripcion}</td>
  <td>$${Number(p.precio).toLocaleString("es-CL")}</td>
  <td>${p.stock}</td>

  <!-- IMAGEN centrada -->
  <td class="text-center">
    ${
      p.imagen_url
        ? `<img src="${p.imagen_url}" alt="${p.nombre}" class="mini-img">`
        : `<span class="text-muted">Sin imagen</span>`
    }
  </td>

  <!-- ACCIONES centradas -->
  <td class="actions-cell">
    <div class="actions-wrapper">
      <button class="btn-action btn-action-edit"
              data-id="${p.id}" data-action="edit" title="Editar">
        <i class="bi bi-pencil"></i>
      </button>
      <button class="btn-action btn-action-delete"
              data-id="${p.id}" data-action="delete" title="Eliminar">
        <i class="bi bi-trash"></i>
      </button>
    </div>
  </td>
`;





      // Eventos de editar / eliminar
      tr.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", onActionClick);
      });

      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-danger py-3">
          Error al cargar productos.
        </td>
      </tr>`;
  }
}


/* Click en editar / eliminar */
function onActionClick(e) {
  const btn = e.currentTarget;
  const id = btn.getAttribute("data-id");
  const action = btn.getAttribute("data-action");

  if (action === "edit") {
    startEditProduct(id);
  } else if (action === "delete") {
    deleteProduct(id);
  }
}

/* Rellenar formulario para editar */
async function startEditProduct(id) {
  try {
    const token = localStorage.getItem("token");

    const resp = await fetch(`${API_BASE}/productos/${id}`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resp.ok) {
      showAdminAlert("No se pudo obtener el producto.", "danger");
      return;
    }

    const p = await resp.json();

    document.getElementById("product-id").value = p.id;
    document.getElementById("nombre").value = p.nombre;
    document.getElementById("descripcion").value = p.descripcion;
    document.getElementById("precio").value = p.precio;
    document.getElementById("stock").value = p.stock;

    document.getElementById("form-title").textContent = "Editar producto";
    document.getElementById("btn-save").textContent = "Guardar cambios";
    document.getElementById("btn-cancel-edit").classList.remove("d-none");
  } catch (err) {
    console.error(err);
    showAdminAlert("Error al cargar el producto para edición.", "danger");
  }
}

/* Cancelar edición y limpiar formulario */
function resetForm() {
  document.getElementById("product-id").value = "";
  document.getElementById("product-form").reset();
  document.getElementById("form-title").textContent = "Crear producto";
  document.getElementById("btn-save").textContent = "Crear";
  document.getElementById("btn-cancel-edit").classList.add("d-none");
}

/* Crear o actualizar producto (submit del form) con imagen */
async function handleSaveProduct(e) {
  e.preventDefault();

  const id = document.getElementById("product-id").value;
  const nombre = document.getElementById("nombre").value.trim();
  const descripcion = document.getElementById("descripcion").value.trim();
  const precio = document.getElementById("precio").value;
  const stock = document.getElementById("stock").value;
  const imagenInput = document.getElementById("imagen"); // <input type="file" id="imagen">

  if (!nombre || !descripcion || !precio || !stock) {
    showAdminAlert("Completa todos los campos correctamente.", "warning");
    return;
  }

  const token = localStorage.getItem("token");
  const formData = new FormData();

  formData.append("nombre", nombre);
  formData.append("descripcion", descripcion);
  formData.append("precio", precio);
  formData.append("stock", stock);

  // Solo si el usuario seleccionó una imagen
  if (imagenInput && imagenInput.files[0]) {
    formData.append("imagen", imagenInput.files[0]);
  }

  try {
    let url;
    let method;

    if (id) {
      // EDITAR
      url = `${API_BASE}/productos/${id}`;
      method = "PUT";
    } else {
      // CREAR
      url = `${API_BASE}/productos/admin`;
      method = "POST";
    }

    const resp = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        // ⚠️ NO poner "Content-Type": el navegador lo calcula con FormData
      },
      body: formData,
    });

    const data = await resp.json().catch(() => ({}));

    if (!resp.ok) {
      showAdminAlert(
        data.detail || "No se pudo guardar el producto.",
        "danger"
      );
      return;
    }

    showAdminAlert(
      id ? "Producto actualizado correctamente." : "Producto creado correctamente.",
      "success"
    );

    resetForm();
    loadProducts();
  } catch (err) {
    console.error(err);
    showAdminAlert("Error de conexión con el servidor.", "danger");
  }
}

/* Eliminar producto */
async function deleteProduct(id) {
  if (!confirm("¿Seguro que deseas eliminar este producto?")) {
    return;
  }

  try {
    const token = localStorage.getItem("token");

    const resp = await fetch(`${API_BASE}/productos/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await resp.json().catch(() => ({}));

    if (!resp.ok) {
      showAdminAlert(
        data.detail || "No se pudo eliminar el producto.",
        "danger"
      );
      return;
    }

    showAdminAlert("Producto eliminado correctamente.", "success");
    loadProducts();
  } catch (err) {
    console.error(err);
    showAdminAlert("Error de conexión con el servidor.", "danger");
  }
}
