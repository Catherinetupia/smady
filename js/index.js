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
  
  // 1. Lógica de los botones de categorías
  botones.forEach((boton) => {
    boton.addEventListener("click", () => {
      botones.forEach((b) => b.classList.remove("activo"));
      boton.classList.add("activo");
      categoriaActual = boton.dataset.categoria;
      aplicarFiltros();
    });
  }); // <-- Aquí se cierra el forEach correctamente

  // 2. Lógica del buscador
  document.getElementById("input-buscador").addEventListener("input", (e) => {
    textoBusqueda = e.target.value;
    aplicarFiltros();
  });

  // 3. Lógica del filtro por talle
  document.getElementById("select-talle").addEventListener("change", (e) => {
    talleActual = e.target.value;
    aplicarFiltros();
  });

  // 4. Lógica del filtro por temporada
  document.getElementById("select-temporada").addEventListener("change", (e) => {
    temporadaActual = e.target.value;
    aplicarFiltros();
  });

  // 5. Lógica para correr los filtros con la rueda del mouse
    // Lógica para arrastrar los filtros con clic izquierdo
  const filtrosContainer = document.getElementById("filtros-categorias");
  if (filtrosContainer) {
    let isDown = false;
    let startX;
    let scrollLeft;

    // 1. Cuando apretás el clic izquierdo
    filtrosContainer.addEventListener("mousedown", (e) => {
      isDown = true;
      // Calculamos desde dónde empezamos a arrastrar
      startX = e.pageX - filtrosContainer.offsetLeft;
      scrollLeft = filtrosContainer.scrollLeft;
    });

    // 2. Cuando soltás el clic o salís del contenedor
    filtrosContainer.addEventListener("mouseleave", () => {
      isDown = false;
    });
    filtrosContainer.addEventListener("mouseup", () => {
      isDown = false;
    });

    // 3. Cuando movés el mouse mientras está apretado
    filtrosContainer.addEventListener("mousemove", (e) => {
      if (!isDown) return; // Si no está apretado, no hacemos nada
      e.preventDefault(); // Evita que se seleccione el texto mientras arrastrás
      
      const x = e.pageX - filtrosContainer.offsetLeft;
      // Calculamos cuánto se movió y lo aplicamos al scroll
      const walk = (x - startX) * 1.25; // El *2 es la velocidad del arrastre
      filtrosContainer.scrollLeft = scrollLeft - walk;
    });
  }
};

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