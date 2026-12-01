import { obtenerCarrito } from "./storage.js";
import { agregarAlCarrito } from "./funcionesCarrito.js";
import { actualizarContador } from "./ui.js";

let todosLosProductos = [];
let categoriaActual = "todos";
let textoBusqueda = "";
let talleActual = "todos";

// Mapa de colores reales para los circulitos (swatches)
const MAPA_COLORES = {
  negro: "#1c1c1c",
  "negro opaco": "#262626",
  "negro brilloso": "#0d0d0d",
  blanco: "#ffffff",
  natural: "#f4efe6",
  hueso: "#ede6d6",
  crema: "#f5ebd6",
  beige: "#d8c3a5",
  vizón: "#a38f7c",
  camel: "#b88655",
  chocolate: "#4e3124",
  celeste: "#9ec5e6",
  bordo: "#6e1d26",
  bordó: "#6e1d26",
  vino: "#5c1622",
  "verde inglés": "#264734",
  "verde menta": "#98d4bb",
  "gris melange": "#9e9e9e",
  gris: "#8c8c8c",
  rosa: "#f2b8c6",
  lila: "#c3aed6",
};

const obtenerColorHex = (nombreColor) => {
  const limpio = nombreColor.toLowerCase().split("(")[0].trim();
  return MAPA_COLORES[limpio] || "#cbb8a0";
};

const formatearPesos = (valor) => {
  if (!valor || valor === 0) return "Consultar";
  return `$ ${valor.toLocaleString("es-AR")}`;
};

const aplicarFiltros = () => {
  const filtrados = todosLosProductos.filter((p) => {
    const coincideCategoria =
      categoriaActual === "todos" || p.categoria === categoriaActual;

    const q = textoBusqueda.toLowerCase().trim();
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

const mostrarProductos = (lista) => {
    const contenedor = document.getElementById("contenedor-tarjetas");
    contenedor.innerHTML = "";

    if (!lista.length) {
        contenedor.innerHTML = `<p class="sin-resultados">No encontramos prendas con ese filtro.</p>`;
        return;
    }

    lista.forEach((producto) => {
        const tarjeta = document.createElement("article");
        tarjeta.classList.add("card-editorial");

        const imgWrapper = document.createElement("div");
        imgWrapper.classList.add("card-img-wrapper");

        // Apilamos todas las fotos de la prenda para hacer fundido suave
        const imagenesDom = producto.img.map((ruta, idx) => {
            const img = document.createElement("img");
            img.src = `./${ruta}`;
            img.alt = `${producto.nombre} vista ${idx + 1}`;
            img.classList.add("card-foto-slide");
            if (idx === 0) img.classList.add("activa");
            imgWrapper.appendChild(img);
            return img;
        });

        // Si tiene más de 1 foto, agregamos puntitos y rotación con crossfade
        if (producto.img.length > 1) {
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

            let indiceFoto = 0;
            let intervaloFotos = null;

            const mostrarSlide = (nuevoIndice) => {
                indiceFoto = nuevoIndice;
                imagenesDom.forEach((imgEl, i) => {
                    imgEl.classList.toggle("activa", i === indiceFoto);
                });
                dotsDom.forEach((dotEl, i) => {
                    dotEl.classList.toggle("activo", i === indiceFoto);
                });
            };

            imgWrapper.addEventListener("mouseenter", () => {
                mostrarSlide(1);
                intervaloFotos = setInterval(() => {
                    const siguiente = (indiceFoto + 1) % producto.img.length;
                    mostrarSlide(siguiente);
                }, 1400);
            });

            imgWrapper.addEventListener("mouseleave", () => {
                clearInterval(intervaloFotos);
                intervaloFotos = null;
                mostrarSlide(0);
            });
        }

        const titulo = document.createElement("h3");
        titulo.textContent = producto.nombre;

        const cantTalles = producto.talles.length;
        const precioCurva = producto.precio;

        const precioPrincipal = document.createElement("p");
        precioPrincipal.classList.add("precio-unitario");
        precioPrincipal.textContent =
            precioCurva > 0 ? formatearPesos(precioCurva) : "Consultar precio";

        const subinfoCurva = document.createElement("p");
        subinfoCurva.classList.add("subinfo-curva");
        subinfoCurva.textContent = `Curva del ${producto.talles[0]} al ${producto.talles[cantTalles - 1]}`;

        const filaSwatches = document.createElement("div");
        filaSwatches.classList.add("swatches-card");
        producto.colores.forEach((color) => {
            const punto = document.createElement("span");
            punto.classList.add("swatch-dot");
            punto.style.backgroundColor = obtenerColorHex(color);
            punto.title = color;
            filaSwatches.appendChild(punto);
        });

        tarjeta.addEventListener("click", () => {
            window.location.href = `./pages/producto.html?id=${producto.id}`;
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

  const inputBuscador = document.getElementById("input-buscador");
  inputBuscador.addEventListener("input", (e) => {
    textoBusqueda = e.target.value;
    aplicarFiltros();
  });

  const selectTalle = document.getElementById("select-talle");
  selectTalle.addEventListener("change", (e) => {
    talleActual = e.target.value;
    aplicarFiltros();
  });
};

const iniciarCatalogo = () => {
  const carrito = obtenerCarrito();
  actualizarContador(carrito);

  fetch("./data/productos.json")
    .then((response) => response.json())
    .then((data) => {
      todosLosProductos = data;
      aplicarFiltros();
      configurarControles();
    })
    .catch((error) => console.error("Error al cargar los productos:", error));
};

document.addEventListener("DOMContentLoaded", iniciarCatalogo);
