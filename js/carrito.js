import { obtenerCarrito, guardarCarrito } from "./storage.js";
import { vaciarCarrito } from "./funcionesCarrito.js";
import { actualizarContador } from "./ui.js";
import { WHATSAPP_NUMERO, formatearPesos, cargarProductos, claveCurva } from "./utils.js";

// id -> producto (se llena al cargar el JSON; el carrito solo guarda id + selección)
let catalogo = {};

// Agrupa curvas idénticas (mismo producto y misma combinación de talles/colores)
const agruparItemsCarrito = (carrito) => {
    const grupos = [];

    carrito.forEach((item) => {
        const firma = claveCurva(item);
        const existente = grupos.find((g) => g.firma === firma);

        if (existente) {
            existente.cantidad += 1;
        } else {
            grupos.push({
                firma,
                producto: catalogo[item.id],
                seleccion: item.seleccion,
                cantidad: 1
            });
        }
    });

    return grupos;
};

// Suma solo lo que tiene precio y cuenta las curvas "a consultar"
const calcularTotales = (grupos) =>
    grupos.reduce(
        (acc, { producto, cantidad }) => {
            if (producto.precio > 0) acc.total += producto.precio * cantidad;
            else acc.aConsultar += cantidad;
            return acc;
        },
        { total: 0, aConsultar: 0 }
    );

const textoCurvas = (n) => `${n} ${n === 1 ? "curva" : "curvas"}`;

const textoTotal = ({ total, aConsultar }) => {
    if (total === 0) return "A consultar";
    return formatearPesos(total);
};

const notaTotal = ({ total, aConsultar }) => {
    if (!aConsultar) return "";
    return total > 0
        ? `+ ${textoCurvas(aConsultar)} con precio a consultar`
        : "Te confirmamos el precio por WhatsApp";
};

const generarOrdenWhatsApp = (carrito) => {
    const grupos = agruparItemsCarrito(carrito);
    let mensaje = "Hola S'Mady! Te paso mi pedido:\n\n";

    grupos.forEach(({ producto, seleccion, cantidad }, index) => {
        const textoCant = cantidad > 1 ? ` (x${cantidad} curvas)` : "";
        const precio =
            producto.precio > 0
                ? formatearPesos(producto.precio * cantidad)
                : "Precio a consultar";

        mensaje += `*${index + 1}. ${producto.nombre}*${textoCant} - ${precio}\n`;

        const detalleTalles = Object.entries(seleccion)
            .map(([talle, color]) => `Talle ${talle}: ${color}`)
            .join(" | ");

        mensaje += `   Curva: ${detalleTalles}\n\n`;
    });

    const totales = calcularTotales(grupos);
    mensaje += `*Total: ${textoTotal(totales)}*`;
    if (totales.aConsultar && totales.total > 0) {
        mensaje += ` (+ ${textoCurvas(totales.aConsultar)} a consultar)`;
    }

    const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, "_blank");
};

const quitarUnaCurva = (firma) => {
    const actual = obtenerCarrito();
    const indice = actual.map(claveCurva).lastIndexOf(firma);
    if (indice !== -1) {
        actual.splice(indice, 1);
        guardarCarrito(actual);
    }
};

const renderizarCarrito = () => {
    // Si algún producto ya no existe en el catálogo, lo sacamos del carrito
    let carrito = obtenerCarrito();
    const vigente = carrito.filter((item) => catalogo[item.id]);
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
        const { producto, seleccion, cantidad, firma } = grupo;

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
        titulo.textContent = producto.nombre;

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
        colPrecio.textContent = formatearPesos(producto.precio, "Consultar");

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
            actual.push({ id: producto.id, seleccion: { ...seleccion } });
            guardarCarrito(actual);
            renderizarCarrito();
        });

        // Columna 4: Subtotal
        const colSubtotal = document.createElement("div");
        colSubtotal.classList.add("col-subtotal");
        colSubtotal.textContent = formatearPesos(producto.precio * cantidad, "Consultar");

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
            const actual = obtenerCarrito().filter((item) => claveCurva(item) !== firma);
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

    const textoTotalEl = document.createElement("p");
    textoTotalEl.classList.add("texto-total-tabla");
    textoTotalEl.innerHTML = `Total: <strong>${textoTotal(totales)}</strong>`;
    bloqueDerecho.appendChild(textoTotalEl);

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