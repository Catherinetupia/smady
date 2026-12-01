import { obtenerCarrito, guardarCarrito } from "./storage.js";
import { vaciarCarrito } from "./funcionesCarrito.js";
import { actualizarContador } from "./ui.js";

const formatearPesos = (valor) => {
    return `$ ${(valor || 0).toLocaleString("es-AR")}`;
};

// Agrupa curvas idénticas (mismo producto y misma combinación de talles/colores)
const agruparItemsCarrito = (carrito) => {
    const grupos = [];

    carrito.forEach((item, indexOriginal) => {
        const firma = `${item.id}_${JSON.stringify(item.seleccion)}`;
        const existente = grupos.find((g) => g.firma === firma);

        if (existente) {
            existente.cantidad += 1;
            existente.indices.push(indexOriginal);
        } else {
            grupos.push({
                firma,
                producto: item,
                cantidad: 1,
                indices: [indexOriginal]
            });
        }
    });

    return grupos;
};

const generarOrdenWhatsApp = (carrito) => {
    const telefono = "5491151246676";
    const grupos = agruparItemsCarrito(carrito);
    let mensaje = "Hola Smady! Te paso mi pedido:\n\n";
    let total = 0;

    grupos.forEach((grupo, index) => {
        const { producto, cantidad } = grupo;
        const subtotal = producto.precio * cantidad;
        const textoCant = cantidad > 1 ? ` (x${cantidad} curvas)` : "";

        mensaje += `*${index + 1}. ${producto.nombre}*${textoCant} - ${formatearPesos(subtotal)}\n`;

        const detalleTalles = Object.entries(producto.seleccion)
            .map(([talle, color]) => `Talle ${talle}: ${color}`)
            .join(" | ");

        mensaje += `   Curva: ${detalleTalles}\n\n`;
        total += subtotal;
    });

    mensaje += `*Total: ${formatearPesos(total)}*`;

    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, "_blank");
};

const renderizarCarrito = () => {
    const carrito = obtenerCarrito();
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
        const { producto, cantidad, indices } = grupo;
        const subtotal = producto.precio * cantidad;

        const fila = document.createElement("article");
        fila.classList.add("tabla-carrito-fila");

        // Columna 1: Foto grande + Nombre y talles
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
        detalleTalles.textContent = Object.entries(producto.seleccion)
            .map(([talle, color]) => `${talle}: ${color}`)
            .join(" · ");

        infoTexto.append(titulo, detalleTalles);
        colProducto.append(img, infoTexto);

        // Columna 2: Precio unitario de la curva
        const colPrecio = document.createElement("div");
        colPrecio.classList.add("col-precio");
        colPrecio.textContent = formatearPesos(producto.precio);

        // Columna 3: Control - 1 +
        const colCant = document.createElement("div");
        colCant.classList.add("col-cantidad");
        colCant.innerHTML = `
            <div class="control-cantidad-tabla">
                <button type="button" class="btn-restar">−</button>
                <span>${cantidad}</span>
                <button type="button" class="btn-sumar">+</button>
            </div>
        `;

        colCant.querySelector(".btn-restar").addEventListener("click", () => {
            const actual = obtenerCarrito();
            actual.splice(indices[indices.length - 1], 1);
            guardarCarrito(actual);
            renderizarCarrito();
        });

        colCant.querySelector(".btn-sumar").addEventListener("click", () => {
            const actual = obtenerCarrito();
            actual.push({ ...producto });
            guardarCarrito(actual);
            renderizarCarrito();
        });

        // Columna 4: Subtotal
        const colSubtotal = document.createElement("div");
        colSubtotal.classList.add("col-subtotal");
        colSubtotal.textContent = formatearPesos(subtotal);

        // Columna 5: Ícono tacho de basura
        const colAcciones = document.createElement("div");
        colAcciones.classList.add("col-acciones");

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.classList.add("btn-icono-borrar");
        btnEliminar.title = "Eliminar curva";
        btnEliminar.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
        `;

        btnEliminar.addEventListener("click", () => {
            const actual = obtenerCarrito().filter(
                (item) => `${item.id}_${JSON.stringify(item.seleccion)}` !== grupo.firma
            );
            guardarCarrito(actual);
            renderizarCarrito();
        });

        colAcciones.appendChild(btnEliminar);

        fila.append(colProducto, colPrecio, colCant, colSubtotal, colAcciones);
        tabla.appendChild(fila);
    });

    contenedor.appendChild(tabla);

    // --- PIE DE TABLA CON TOTAL Y BOTONES ---
    const total = carrito.reduce((acc, item) => acc + item.precio, 0);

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
    bloqueDerecho.innerHTML = `
        <p class="texto-total-tabla">Total: <strong>${formatearPesos(total)}</strong></p>
    `;

    const btnOrden = document.createElement("button");
    btnOrden.type = "button";
    btnOrden.classList.add("btn");
    btnOrden.textContent = "Enviar pedido por WhatsApp";
    btnOrden.addEventListener("click", () => generarOrdenWhatsApp(carrito));

    bloqueDerecho.appendChild(btnOrden);
    pieCarrito.append(btnVaciar, bloqueDerecho);
    divAcciones.appendChild(pieCarrito);
};

document.addEventListener("DOMContentLoaded", renderizarCarrito);