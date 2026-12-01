import { obtenerCarrito, guardarCarrito } from "./storage.js";
import { vaciarCarrito } from "./funcionesCarrito.js";
import { actualizarContador } from "./ui.js";
import {
  WHATSAPP_NUMERO,
  formatearPesos,
  cargarProductos,
  claveItem,
  precioItem,
} from "./utils.js";

// id -> producto (se llena al cargar el JSON; el carrito solo guarda id + selección)
let catalogo = {};

// Agrupa ítems idénticos (mismo producto, mismo tipo y misma combinación de talles/colores)
const agruparItemsCarrito = (carrito) => {
  const grupos = [];

  carrito.forEach((item) => {
    const firma = claveItem(item);
    const existente = grupos.find((g) => g.firma === firma);

    if (existente) {
      existente.cantidad += 1;
    } else {
      const producto = catalogo[item.id];
      grupos.push({
        firma,
        producto,
        item,
        precioUnit: precioItem(producto, item), // curva completa o prenda suelta
        seleccion: item.seleccion,
        cantidad: 1,
      });
    }
  });

  return grupos;
};

// Suma solo lo que tiene precio y cuenta los ítems "a consultar"
const calcularTotales = (grupos) =>
  grupos.reduce(
    (acc, { precioUnit, cantidad }) => {
      if (precioUnit > 0) acc.total += precioUnit * cantidad;
      else acc.aConsultar += cantidad;
      return acc;
    },
    { total: 0, aConsultar: 0 },
  );

const textoItems = (n) => `${n} ${n === 1 ? "ítem" : "ítems"}`;

const textoTotal = ({ total, aConsultar }) => {
  if (total === 0) return "A consultar";
  return formatearPesos(total);
};

const notaTotal = ({ total, aConsultar }) => {
  if (!aConsultar) return "";
  return total > 0
    ? `+ ${textoItems(aConsultar)} con precio a consultar`
    : "Te confirmamos el precio por WhatsApp";
};

const generarOrdenWhatsApp = (carrito) => {
    const grupos = agruparItemsCarrito(carrito);
    let mensaje = "Hola S'Mady! Te paso mi pedido:\n\n";

    // Leemos los datos de entrega
    const nombreCliente = document.getElementById("nombre-cliente")?.value.trim();
    const metodoEntrega = document.getElementById("metodo-entrega")?.value;

    if (nombreCliente) {
        mensaje += `*Nombre:* ${nombreCliente}\n`;
    }
    mensaje += `*Entrega:* ${metodoEntrega}\n\n`;
    // ------------------------------------------

    grupos.forEach(({ producto, seleccion, cantidad, item, precioUnit }, index) => {
        // ... el resto de tu código sigue igual ...
      const esSuelta = item.tipo === "suelta";
      const textoCant = esSuelta
        ? ` (prenda suelta${cantidad > 1 ? ` x${cantidad}` : ""})`
        : cantidad > 1
          ? ` (x${cantidad} curvas)`
          : "";
      const precio =
        precioUnit > 0
          ? formatearPesos(precioUnit * cantidad)
          : "Precio a consultar";

      mensaje += `*${index + 1}. ${producto.nombre}*${textoCant} - ${precio}\n`;

      const detalleTalles = Object.entries(seleccion)
        .map(([talle, color]) => `Talle ${talle}: ${color}`)
        .join(" | ");

      mensaje += `   ${esSuelta ? "Prenda" : "Curva"}: ${detalleTalles}\n\n`;
    },
  );

  const totales = calcularTotales(grupos);
  mensaje += `*Total: ${textoTotal(totales)}*`;
  if (totales.aConsultar && totales.total > 0) {
    mensaje += ` (+ ${textoItems(totales.aConsultar)} a consultar)`;
  }

  if (totales.total > 0) {
    const senia = totales.total * 0.15;

    mensaje += `\n\n-----------------------`;
    mensaje += `\n*PARA CONFIRMAR EL PEDIDO:*`;
    mensaje += `\nDebés abonar una seña del 15%: *${formatearPesos(senia)}*`;
    mensaje += `\n\n*Datos de pago:*`;
    mensaje += `\nAlias: gladysconde79`; // <--- CAMBIÁ ESTO POR TU ALIAS REAL
    mensaje += `\nTitular: Gladys Magda Conde Calle`; // <--- CAMBIÁ ESTO POR TU NOMBRE
    mensaje += `\n\nEnviame el comprobante por acá y te confirmo el pedido. ¡Gracias!`;
  }

  const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");
};

const quitarUnaCurva = (firma) => {
  const actual = obtenerCarrito();
  const indice = actual.map(claveItem).lastIndexOf(firma);
  if (indice !== -1) {
    actual.splice(indice, 1);
    guardarCarrito(actual);
  }
};

const renderizarCarrito = () => {
  // Limpieza del carrito:
  // - productos que ya no existen en el catálogo
  // - prendas sueltas de un modelo sin ninguna curva de ese mismo modelo (las sueltas van sumadas a una curva)
  let carrito = obtenerCarrito();
  const modelosConCurva = new Set(
    carrito.filter((item) => item.tipo !== "suelta").map((item) => item.id),
  );
  const vigente = carrito.filter(
    (item) =>
      catalogo[item.id] &&
      (item.tipo !== "suelta" || modelosConCurva.has(item.id)),
  );
  if (vigente.length !== carrito.length) {
    guardarCarrito(vigente);
    carrito = vigente;
  }

  actualizarContador(carrito);

  const contenedor = document.getElementById("contenedor-carrito");
  const divAcciones = document.getElementById("acciones-carrito");

  contenedor.innerHTML = "";
  divAcciones.innerHTML = "";

  if (!carrito.length) {
    contenedor.innerHTML = `
            <div class="mensaje-carrito-vacio">
                <p>Todavía no agregaste ninguna curva a tu pedido.</p>
                <a href="../index.html" class="btn" style="display: inline-block; max-width: 24rem; margin-top: 1.8rem; text-decoration: none;">Ir al catálogo</a>
            </div>
        `;
    return;
  }

  const grupos = agruparItemsCarrito(carrito);

  // Cabecera estilo tabla
  const tabla = document.createElement("div");
  tabla.classList.add("tabla-carrito");

  const cabecera = document.createElement("div");
  cabecera.classList.add("tabla-carrito-header");
  cabecera.innerHTML = `
        <span>Producto</span>
        <span>Precio</span>
        <span>Cant.</span>
        <span>Subtotal</span>
        <span>Acciones</span>
    `;
  tabla.appendChild(cabecera);

  grupos.forEach((grupo) => {
    const { producto, seleccion, cantidad, firma, item, precioUnit } = grupo;
    const esSuelta = item.tipo === "suelta";

    const fila = document.createElement("article");
    fila.classList.add("tabla-carrito-fila");

    // Columna 1: Foto + nombre y talles
    const colProducto = document.createElement("div");
    colProducto.classList.add("col-producto-detalle");

    const img = document.createElement("img");
    img.src = `../${producto.img[0]}`;
    img.alt = producto.nombre;

    const infoTexto = document.createElement("div");
    infoTexto.classList.add("col-producto-texto");

    const titulo = document.createElement("h3");
    titulo.textContent = esSuelta
      ? `${producto.nombre} · prenda suelta`
      : producto.nombre;

    const detalleTalles = document.createElement("p");
    detalleTalles.classList.add("detalle-talles-linea");
    detalleTalles.textContent = Object.entries(seleccion)
      .map(([talle, color]) => `${talle}: ${color}`)
      .join(" · ");

    infoTexto.append(titulo, detalleTalles);
    colProducto.append(img, infoTexto);

    // Columna 2: Precio unitario de la curva
    const colPrecio = document.createElement("div");
    colPrecio.classList.add("col-precio");
    colPrecio.textContent = formatearPesos(precioUnit, "Consultar");

    // Columna 3: Control - 1 +
    const colCant = document.createElement("div");
    colCant.classList.add("col-cantidad");
    colCant.innerHTML = `
            <div class="control-cantidad-tabla">
                <button type="button" class="btn-restar" aria-label="Quitar una curva">−</button>
                <span>${cantidad}</span>
                <button type="button" class="btn-sumar" aria-label="Agregar una curva">+</button>
            </div>
        `;

    colCant.querySelector(".btn-restar").addEventListener("click", () => {
      quitarUnaCurva(firma);
      renderizarCarrito();
    });

    colCant.querySelector(".btn-sumar").addEventListener("click", () => {
      const actual = obtenerCarrito();
      actual.push({ ...item, seleccion: { ...seleccion } });
      guardarCarrito(actual);
      renderizarCarrito();
    });

    // Columna 4: Subtotal
    const colSubtotal = document.createElement("div");
    colSubtotal.classList.add("col-subtotal");
    colSubtotal.textContent = formatearPesos(
      precioUnit * cantidad,
      "Consultar",
    );

    // Columna 5: Ícono tacho de basura
    const colAcciones = document.createElement("div");
    colAcciones.classList.add("col-acciones");

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.classList.add("btn-icono-borrar");
    btnEliminar.title = "Eliminar curva";
    btnEliminar.setAttribute("aria-label", "Eliminar curva");
    btnEliminar.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
        `;

    btnEliminar.addEventListener("click", () => {
      const actual = obtenerCarrito().filter((it) => claveItem(it) !== firma);
      guardarCarrito(actual);
      renderizarCarrito();
    });

    colAcciones.appendChild(btnEliminar);

    fila.append(colProducto, colPrecio, colCant, colSubtotal, colAcciones);
    tabla.appendChild(fila);
  });

  contenedor.appendChild(tabla);

  // --- PIE DE TABLA CON TOTAL Y BOTONES ---
  const totales = calcularTotales(grupos);

  const pieCarrito = document.createElement("div");
  pieCarrito.classList.add("pie-carrito-tabla");

  const btnVaciar = document.createElement("button");
  btnVaciar.type = "button";
  btnVaciar.classList.add("btn-vaciar-link");
  btnVaciar.textContent = "Vaciar pedido";
  btnVaciar.addEventListener("click", () => {
    vaciarCarrito();
    renderizarCarrito();
  });

    const bloqueDerecho = document.createElement("div");
  bloqueDerecho.classList.add("pie-carrito-total-box");

  // --- NUEVO: Creamos los campos de Nombre y Entrega ---
  const contenedorDatos = document.createElement("div");
  contenedorDatos.classList.add("datos-entrega-carrito");

  const campoNombre = document.createElement("div");
  campoNombre.classList.add("campo-entrega");
  campoNombre.innerHTML = `
      <label for="nombre-cliente">Tu nombre (opcional)</label>
      <input type="text" id="nombre-cliente" placeholder="Ej: Catherine Tupia" />
  `;

  const campoEntrega = document.createElement("div");
  campoEntrega.classList.add("campo-entrega");
  campoEntrega.innerHTML = `
      <label for="metodo-entrega">Entrega</label>
      <select id="metodo-entrega">
          <option value="A coordinar">A coordinar</option>
          <option value="Envío a todo el país">Envío a todo el país</option>
          <option value="Punto de encuentro">Punto de encuentro</option>
      </select>
  `;

  contenedorDatos.append(campoNombre, campoEntrega);
  bloqueDerecho.appendChild(contenedorDatos); 
  // ----------------------------------------------------

  // Ahora sí, el Total y la seña
  const textoTotalEl = document.createElement("p");
  textoTotalEl.classList.add("texto-total-tabla");
  textoTotalEl.innerHTML = `Total: <strong>${textoTotal(totales)}</strong>`;
  bloqueDerecho.appendChild(textoTotalEl);

  // --- NUEVO: Aviso de seña en el carrito ---
  if (totales.total > 0) {
    const senia = totales.total * 0.15; // 50% de seña
    const notaSenia = document.createElement("p");
    notaSenia.classList.add("nota-total");
    notaSenia.style.marginTop = "1rem";
    notaSenia.innerHTML = `Para confirmar el pedido, se abona una seña del 15%: <strong>${formatearPesos(senia)}</strong>`;
    bloqueDerecho.appendChild(notaSenia);
  }
  // ------------------------------------------

  const nota = notaTotal(totales);
  if (nota) {
    const notaEl = document.createElement("p");
    notaEl.classList.add("nota-total");
    notaEl.textContent = nota;
    bloqueDerecho.appendChild(notaEl);
  }

  const btnOrden = document.createElement("button");
  btnOrden.type = "button";
  btnOrden.classList.add("btn");
  btnOrden.textContent = "Enviar pedido por WhatsApp";
  btnOrden.addEventListener("click", () => generarOrdenWhatsApp(carrito));

  bloqueDerecho.appendChild(btnOrden);
  pieCarrito.append(btnVaciar, bloqueDerecho);
  divAcciones.appendChild(pieCarrito);
};

const iniciarCarrito = () => {
  cargarProductos("../data/productos.json")
    .then((lista) => {
      catalogo = Object.fromEntries(lista.map((p) => [p.id, p]));
      renderizarCarrito();
    })
    .catch((error) => {
      console.error("Error al cargar el catálogo:", error);
      document.getElementById("contenedor-carrito").innerHTML = `
                <div class="mensaje-carrito-vacio">
                    <p>No pudimos cargar tu pedido. Probá recargar la página.</p>
                </div>
            `;
    });
};

document.addEventListener("DOMContentLoaded", iniciarCarrito);
