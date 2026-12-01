import { obtenerCarrito } from "./storage.js";
import { actualizarContador } from "./ui.js";
import { cargarProductos } from "./utils.js";
import { crearTarjetaProducto } from "./tarjeta.js";

let todosLosProductos = [];
let categoriaActual = "todos";
let textoBusqueda = "";
let talleActual = "todos";
let temporadaActual = "todas";

const aplicarFiltros = () => {
  const q = textoBusqueda.toLowerCase().trim();

  const filtrados = todosLosProductos.filter((p) => {
    const coincideCategoria =
      categoriaActual === "todos" || p.categoria === categoriaActual;

    const coincideTexto =
      !q ||
      p.nombre.toLowerCase().includes(q) ||
      p.descripcion.toLowerCase().includes(q) ||
      p.colores.some((c) => c.toLowerCase().includes(q));

    const coincideTalle =
      talleActual === "todos" || p.talles.includes(talleActual);

    // Si un producto no tiene "temporada" cargada, aparece en todas
    const coincideTemporada =
      temporadaActual === "todas" ||
      !p.temporada?.length ||
      p.temporada.includes(temporadaActual);

    return coincideCategoria && coincideTexto && coincideTalle && coincideTemporada;
  });

  mostrarProductos(filtrados);
};

const mostrarProductos = (lista) => {
  const contenedor = document.getElementById("contenedor-tarjetas");
  contenedor.innerHTML = "";

  if (!lista.length) {
    contenedor.innerHTML = `<p class="sin-resultados">No encontramos prendas con ese filtro.</p>`;
    return;
  }

  lista.forEach((producto) => {
    contenedor.appendChild(
      crearTarjetaProducto(producto, {
        rutaImg: "./",
        urlProducto: "./pages/producto.html",
      })
    );
  });
};

const configurarControles = () => {
  const botones = document.querySelectorAll(".btn-filtro");
  botones.forEach((boton) => {
    boton.addEventListener("click", () => {
      botones.forEach((b) => b.classList.remove("activo"));
      boton.classList.add("activo");
      categoriaActual = boton.dataset.categoria;
      aplicarFiltros();
    });
  });

  document.getElementById("input-buscador").addEventListener("input", (e) => {
    textoBusqueda = e.target.value;
    aplicarFiltros();
  });

  document.getElementById("select-talle").addEventListener("change", (e) => {
    talleActual = e.target.value;
    aplicarFiltros();
  });

  document.getElementById("select-temporada").addEventListener("change", (e) => {
    temporadaActual = e.target.value;
    aplicarFiltros();
  });
};

const iniciarCatalogo = () => {
  actualizarContador(obtenerCarrito());

  cargarProductos("./data/productos.json")
    .then((data) => {
      todosLosProductos = data;
      aplicarFiltros();
      configurarControles();
    })
    .catch((error) => {
      console.error("Error al cargar los productos:", error);
      document.getElementById("contenedor-tarjetas").innerHTML =
        `<p class="sin-resultados">No pudimos cargar el catálogo. Probá recargar la página.</p>`;
    });
};

document.addEventListener("DOMContentLoaded", iniciarCatalogo);