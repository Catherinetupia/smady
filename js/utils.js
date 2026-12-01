// Número al que llegan los pedidos (formato internacional, sin + ni espacios)
export const WHATSAPP_NUMERO = "5491151246676";

// Mapa de colores reales para los circulitos (swatches)
export const MAPA_COLORES = {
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

export const obtenerColorHex = (nombreColor) => {
  const limpio = nombreColor.toLowerCase().split("(")[0].trim();
  return MAPA_COLORES[limpio] || "#cbb8a0";
};

// Si no hay precio cargado (0) devuelve el texto alternativo
export const formatearPesos = (valor, textoSinPrecio = "Consultar precio") => {
  if (!valor) return textoSinPrecio;
  return `$ ${valor.toLocaleString("es-AR")}`;
};

// Colores disponibles para un talle puntual
// (usa producto.restricciones: { "Chocolate": ["3"] })
export const coloresParaTalle = (producto, talle) =>
  producto.colores.filter((color) => {
    const permitidos = producto.restricciones?.[color];
    return !permitidos || permitidos.includes(talle);
  });

// Colores que existen en TODOS los talles (para armar la curva en un solo color)
export const coloresParaTodosLosTalles = (producto) =>
  producto.colores.filter((color) =>
    producto.talles.every((t) => coloresParaTalle(producto, t).includes(color))
  );

// IMPORTANTE: el "precio" del JSON es POR PRENDA.
// La curva completa cuesta precio x cantidad de talles.
export const precioDeCurva = (producto) => producto.precio * producto.talles.length;

// Cada ítem del carrito es una curva completa (por defecto) o una prenda suelta (tipo: "suelta")
export const precioItem = (producto, item) =>
  item.tipo === "suelta" ? producto.precio : precioDeCurva(producto);

// Firma de un ítem: mismo producto + mismo tipo + misma selección de talles/colores
export const claveItem = (item) =>
  `${item.id}_${item.tipo || "curva"}_${JSON.stringify(item.seleccion)}`;

export const cargarProductos = async (ruta) => {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error(`No se pudo cargar ${ruta} (${respuesta.status})`);
  return respuesta.json();
};