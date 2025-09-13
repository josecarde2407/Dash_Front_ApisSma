// frontend/js/apiTable.js
import { apis } from "./api.js";

const params = new URLSearchParams(window.location.search);
const apiId = params.get("id"); // Usamos "id" como query param
const api = apis.find(a => a.id === apiId);

const titleEl = document.getElementById("api-title");
const sidebarLinks = document.getElementById("sidebar-links");
const toggleBtn = document.getElementById("toggle-btn");
const sidebar = document.getElementById("sidebar");
const content = document.querySelector(".content");

titleEl.textContent = api ? `Datos de ${api.title}` : "API no encontrada";

// Renderizamos todas las APIs en el sidebar
function renderSidebar() {
  let count = 0;
  apis.forEach(a => {
    if (a.id !== apiId) {
      const li = document.createElement("li");
      li.innerHTML = `
        <a href="api.html?id=${a.id}">
          <span class="icon">${a.icon}</span>
          <span class="text">${a.title}</span>
        </a>
      `;
      sidebarLinks.appendChild(li);
      count++;
    }
  });

  if (count === 0) {
    const li = document.createElement("li");
    li.innerHTML = `<span style="color:gray; font-size:0.9rem; padding:0.5rem 1rem; display:block;">
      No hay más APIs disponibles
    </span>`;
    sidebarLinks.appendChild(li);
  }
}

// Toggle sidebar
toggleBtn.addEventListener("click", () => {
  sidebar.classList.toggle("active");
  content.classList.toggle("content-shift");
});

// Cerrar sidebar al hacer click fuera
document.body.addEventListener("click", (e) => {
  if (!sidebar.contains(e.target) && sidebar.classList.contains("active") && !toggleBtn.contains(e.target)) {
    sidebar.classList.remove("active");
    content.classList.remove("content-shift");
  }
});

// Cargar datos de la API
async function loadData() {
  if (!api) return [];
  try {
    const res = await fetch(api.endpoint);
    const data = await res.json();

    let rows = [];
    if (Array.isArray(data)) {
      rows = data;
    } else {
      const arrayKey = Object.keys(data).find(k => Array.isArray(data[k]));
      rows = arrayKey ? data[arrayKey] : [data];
    }

    renderDataTable(rows);
    return rows;
  } catch (err) {
    console.error("❌ Error cargando datos:", err);
    return [];
  }
}

// Render tabla dinámica con filas expandibles
function renderDataTable(rows) {
  if (!rows.length) return;

  // Columnas principales (sin objetos grandes)
  const sample = rows[0];
  const mainColumns = Object.keys(sample).filter(k => k !== "UserFields" && k !== "DocumentLines");

  const columns = mainColumns.map(key => ({
    title: key,
    data: key
  }));

  // Agregamos columna para expandir
  columns.unshift({
    className: "details-control",
    orderable: false,
    data: null,
    defaultContent: '<button class="btn-toggle">+</button>'
  });

  const table = $("#api-table").DataTable({
    data: rows,
    columns,
    destroy: true,
    paging: true,
    searching: true,
    ordering: true,
    responsive: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/1.13.6/i18n/es-ES.json"
    }
  });

  // Evento de expandir/cerrar detalles
  $("#api-table tbody").on("click", "td.details-control .btn-toggle", function () {
    const tr = $(this).closest("tr");
    const row = table.row(tr);

    if (row.child.isShown()) {
      row.child.hide();
      $(this).text("+");
    } else {
      const data = row.data();
      const detailHtml = `
        <div style="padding:10px;">
          <h4>UserFields</h4>
          <pre style="white-space:pre-wrap;">${JSON.stringify(data.UserFields, null, 2)}</pre>
          <h4>DocumentLines</h4>
          <pre style="white-space:pre-wrap;">${JSON.stringify(data.DocumentLines, null, 2)}</pre>
        </div>`;
      row.child(detailHtml).show();
      $(this).text("-");
    }
  });
}

// Export JSON
document.getElementById("btn-export-json").addEventListener("click", async () => {
  const rows = await loadData();
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${api.title}.json`;
  link.click();
});

// Export Excel (CSV)
document.getElementById("btn-export-excel").addEventListener("click", async () => {
  const rows = await loadData();
  if (!rows.length) return;
  const headers = Object.keys(rows[0]).join(",");
  const csv = rows.map(r => Object.values(r).join(",")).join("\n");
  const blob = new Blob([headers + "\n" + csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${api.title}.csv`;
  link.click();
});

// Ejecutar
renderSidebar();
loadData();
