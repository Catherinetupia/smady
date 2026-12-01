import { obtenerColorHex, formatearPesos } from "./utils.js";

// El cambio automático de fotos solo tiene sentido con mouse (en el celu no hay hover)
const soportaHover = window.matchMedia("(hover: hover)").matches;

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

// rutaImg:     prefijo para las fotos ("./" desde el inicio, "../" desde /pages)
// urlProducto: página de detalle ("./pages/producto.html" o "./producto.html")
export const crearTarjetaProducto = (producto, { rutaImg, urlProducto }) => {
  // La tarjeta es un link: se puede abrir en otra pestaña y funciona con teclado
  const tarjeta = document.createElement("a");
  tarjeta.classList.add("card-editorial");
  tarjeta.href = `${urlProducto}?id=${producto.id}`;

  const imgWrapper = document.createElement("div");
  imgWrapper.classList.add("card-img-wrapper");

  const imagenesDom = producto.img.map((ruta, idx) => {
    const img = document.createElement("img");
    img.src = `${rutaImg}${ruta}`;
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
  return tarjeta;
};