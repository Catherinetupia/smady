import { obtenerCarrito } from "./storage.js";
import { actualizarContador } from "./ui.js";
import { obtenerColorHex, formatearPesos, cargarProductos } from "./utils.js";

let todosLosProductos = [];
let categoriaActual = "todos";
let textoBusqueda = "";
let talleActual = "todos";

// El cambio automático de fotos solo tiene sentido con mouse (en el celu no hay hover)
const soportaHover = window.matchMedia("(hover: hover)").matches;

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

    return coincideCategoria && coincideTexto && coincideTalle;
  });

  mostrarProductos(filtrados);
};

const activarRotacionDeFotos = (imgWrapper, producto, imagenesDom) => {
  const indicadores = document.createElement("div");
  indicadores.classList.add("card-foto-dots");

  const dotsDom = producto.img.map((_, idx) => {
    const dot = document.createElement("span");
    dot.classList.add("card-foto-dot");
    if (idx === 0) dot.classList.add("activo");
    indicadores.appendChild(dot);
    return dot;
  });
  imgWrapper.appendChild(indicadores);

  if (!soportaHover) return;

  let indiceFoto = 0;
  let intervaloFotos = null;

  const mostrarSlide = (nuevoIndice) => {
    indiceFoto = nuevoIndice;
    imagenesDom.forEach((imgEl, i) => imgEl.classList.toggle("activa", i === indiceFoto));
    dotsDom.forEach((dotEl, i) => dotEl.classList.toggle("activo", i === indiceFoto));
  };

  imgWrapper.addEventListener("mouseenter", () => {
    mostrarSlide(1);
    intervaloFotos = setInterval(() => {
      mostrarSlide((indiceFoto + 1) % producto.img.length);
    }, 1400);
  });

  imgWrapper.addEventListener("mouseleave", () => {
    clearInterval(intervaloFotos);
    intervaloFotos = null;
    mostrarSlide(0);
  });
};

const mostrarProductos = (lista) => {
  const contenedor = document.getElementById("contenedor-tarjetas");
  contenedor.innerHTML = "";

  if (!lista.length) {
    contenedor.innerHTML = `<p class="sin-resultados">No encontramos prendas con ese filtro.</p>`;
    return;
  }

  lista.forEach((producto) => {
    // La tarjeta es un link: se puede abrir en otra pestaña y funciona con teclado
    const tarjeta = document.createElement("a");
    tarjeta.classList.add("card-editorial");
    tarjeta.href = `./pages/producto.html?id=${producto.id}`;

    const imgWrapper = document.createElement("div");
    imgWrapper.classList.add("card-img-wrapper");

    const imagenesDom = producto.img.map((ruta, idx) => {
      const img = document.createElement("img");
      img.src = `./${ruta}`;
      img.alt = `${producto.nombre} vista ${idx + 1}`;
      img.loading = "lazy";
      img.classList.add("card-foto-slide");
      if (idx === 0) img.classList.add("activa");
      imgWrapper.appendChild(img);
      return img;
    });

    if (producto.img.length > 1) {
      activarRotacionDeFotos(imgWrapper, producto, imagenesDom);
    }

    const titulo = document.createElement("h3");
    titulo.textContent = producto.nombre;

    const precioPrincipal = document.createElement("p");
    precioPrincipal.classList.add("precio-unitario");
    precioPrincipal.textContent = formatearPesos(producto.precio);

    const subinfoCurva = document.createElement("p");
    subinfoCurva.classList.add("subinfo-curva");
    const textoCurva = `Curva del ${producto.talles[0]} al ${producto.talles[producto.talles.length - 1]}`;
    subinfoCurva.textContent =
      producto.precio > 0 ? `Por prenda · ${textoCurva}` : textoCurva;

    const filaSwatches = document.createElement("div");
    filaSwatches.classList.add("swatches-card");
    producto.colores.forEach((color) => {
      const punto = document.createElement("span");
      punto.classList.add("swatch-dot");
      punto.style.backgroundColor = obtenerColorHex(color);
      punto.title = color;
      filaSwatches.appendChild(punto);
    });

    tarjeta.append(imgWrapper, titulo, precioPrincipal, subinfoCurva, filaSwatches);
    contenedor.appendChild(tarjeta);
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