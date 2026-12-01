import { agregarAlCarrito } from "./funcionesCarrito.js";
import { obtenerCarrito } from "./storage.js";
import { actualizarContador } from "./ui.js";

const MAPA_COLORES = {
    "negro": "#1c1c1c",
    "negro opaco": "#262626",
    "negro brilloso": "#0d0d0d",
    "blanco": "#ffffff",
    "natural": "#f4efe6",
    "hueso": "#ede6d6",
    "crema": "#f5ebd6",
    "beige": "#d8c3a5",
    "vizón": "#a38f7c",
    "camel": "#b88655",
    "chocolate": "#4e3124",
    "celeste": "#9ec5e6",
    "bordo": "#6e1d26",
    "bordó": "#6e1d26",
    "vino": "#5c1622",
    "verde inglés": "#264734",
    "verde menta": "#98d4bb",
    "gris melange": "#9e9e9e",
    "gris": "#8c8c8c",
    "rosa": "#f2b8c6",
    "lila": "#c3aed6"
};

const obtenerColorHex = (nombreColor) => {
    const limpio = nombreColor.toLowerCase().split("(")[0].trim();
    return MAPA_COLORES[limpio] || "#cbb8a0";
};

const formatearPesos = (valor) => {
    if (!valor || valor === 0) return "Consultar precio";
    return `$ ${valor.toLocaleString("es-AR")}`;
};

const renderizarDetalle = () => {
    const carrito = obtenerCarrito();
    actualizarContador(carrito);

    const contenedor = document.getElementById("detalle-producto");
    const params = new URLSearchParams(window.location.search);
    const idProducto = params.get("id");

    fetch("../data/productos.json")
        .then((res) => res.json())
        .then((productos) => {
            const producto = productos.find((p) => p.id === idProducto);

            if (!producto) {
                contenedor.innerHTML = `<p>Producto no encontrado. <a href="../index.html">Volver al catálogo</a></p>`;
                return;
            }

            let modoCombinar = false;
            let colorUnico = producto.colores[0];
            let cantidadCurvas = 1;
            const coloresPorTalle = {};
            producto.talles.forEach((t) => (coloresPorTalle[t] = producto.colores[0]));

            const cantTalles = producto.talles.length;
            const precioCurva = producto.precio;

            // --- COLUMNA IZQUIERDA: GALERÍA CON MINIATURAS ---
            const colGaleria = document.createElement("div");
            colGaleria.classList.add("detalle-galeria");

            const imgPrincipal = document.createElement("img");
            imgPrincipal.classList.add("foto-principal");
            imgPrincipal.src = `../${producto.img[0]}`;
            imgPrincipal.alt = producto.nombre;

            if (producto.img.length > 1) {
                const tiraMiniaturas = document.createElement("div");
                tiraMiniaturas.classList.add("tira-miniaturas");

                producto.img.forEach((ruta, index) => {
                    const thumb = document.createElement("img");
                    thumb.src = `../${ruta}`;
                    thumb.alt = `${producto.nombre} vista ${index + 1}`;
                    thumb.classList.add("miniatura");
                    if (index === 0) thumb.classList.add("activa");

                    thumb.addEventListener("click", () => {
                        imgPrincipal.src = `../${ruta}`;
                        tiraMiniaturas.querySelectorAll(".miniatura").forEach((m) => m.classList.remove("activa"));
                        thumb.classList.add("activa");
                    });

                    tiraMiniaturas.appendChild(thumb);
                });

                colGaleria.appendChild(tiraMiniaturas);
            }

            colGaleria.appendChild(imgPrincipal);

            // --- COLUMNA DERECHA: INFORMACIÓN Y SELECTOR ---
            const colInfo = document.createElement("div");
            colInfo.classList.add("detalle-info");

            const linkVolver = document.createElement("a");
            linkVolver.href = "../index.html";
            linkVolver.textContent = "← Volver al catálogo";
            linkVolver.classList.add("link-volver");

            const metaCat = document.createElement("p");
            metaCat.classList.add("modal-meta");
            metaCat.textContent = `${producto.categoria.toUpperCase()} · CURVA DEL ${producto.talles[0]} AL ${producto.talles[cantTalles - 1]}`;

            const titulo = document.createElement("h2");
            titulo.textContent = producto.nombre;

            const descripcion = document.createElement("p");
            descripcion.classList.add("modal-desc");
            descripcion.textContent = producto.descripcion;

            const bloquePrecio = document.createElement("div");
            bloquePrecio.classList.add("modal-precio-bloque");
            bloquePrecio.innerHTML =
                precioCurva > 0
                    ? `<p class="modal-precio-unit">${formatearPesos(precioCurva)} <span>CURVA COMPLETA (${cantTalles} PRENDAS)</span></p>`
                    : `<p class="modal-precio-unit">Consultar precio</p>`;

            // Caja de selección con circulitos de colores
            const cajaSelector = document.createElement("div");
            cajaSelector.classList.add("modal-selector-box");

            const renderizarSelectorColores = () => {
                cajaSelector.innerHTML = "";

                const cabecera = document.createElement("p");
                cabecera.classList.add("selector-titulo");
                cabecera.innerHTML = `<strong>Curva del ${producto.talles[0]} al ${producto.talles[cantTalles - 1]}</strong> · 1 prenda de cada talle`;
                cajaSelector.appendChild(cabecera);

                if (!modoCombinar) {
                    const labelColor = document.createElement("p");
                    labelColor.classList.add("selector-sublabel");
                    labelColor.innerHTML = `Color de la curva: <span>${colorUnico}</span>`;
                    cajaSelector.appendChild(labelColor);

                    const rowSwatches = document.createElement("div");
                    rowSwatches.classList.add("modal-swatches");
                    producto.colores.forEach((color) => {
                        const btnColor = document.createElement("button");
                        btnColor.type = "button";
                        btnColor.classList.add("swatch-btn");
                        if (color === colorUnico) btnColor.classList.add("seleccionado");
                        btnColor.style.backgroundColor = obtenerColorHex(color);
                        btnColor.title = color;
                        btnColor.addEventListener("click", () => {
                            colorUnico = color;
                            producto.talles.forEach((t) => (coloresPorTalle[t] = color));
                            renderizarSelectorColores();
                        });
                        rowSwatches.appendChild(btnColor);
                    });
                    cajaSelector.appendChild(rowSwatches);

                    const btnModo = document.createElement("button");
                    btnModo.type = "button";
                    btnModo.classList.add("btn-toggle-modo");
                    btnModo.textContent = "Combinar colores por talle";
                    btnModo.addEventListener("click", () => {
                        modoCombinar = true;
                        renderizarSelectorColores();
                    });
                    cajaSelector.appendChild(btnModo);
                } else {
                    const btnVolverUnico = document.createElement("button");
                    btnVolverUnico.type = "button";
                    btnVolverUnico.classList.add("btn-toggle-modo");
                    btnVolverUnico.textContent = "Usar un solo color";
                    btnVolverUnico.addEventListener("click", () => {
                        modoCombinar = false;
                        renderizarSelectorColores();
                    });
                    cajaSelector.appendChild(btnVolverUnico);

                    producto.talles.forEach((talle) => {
                        const fila = document.createElement("div");
                        fila.classList.add("fila-talle-swatch");

                        const infoTalle = document.createElement("div");
                        infoTalle.classList.add("info-talle-texto");
                        infoTalle.innerHTML = `<strong>Talle ${talle}</strong><span>${coloresPorTalle[talle]}</span>`;

                        const grupoPuntos = document.createElement("div");
                        grupoPuntos.classList.add("modal-swatches-mini");
                        producto.colores.forEach((color) => {
                            const btnColor = document.createElement("button");
                            btnColor.type = "button";
                            btnColor.classList.add("swatch-btn", "mini");
                            if (coloresPorTalle[talle] === color) btnColor.classList.add("seleccionado");
                            btnColor.style.backgroundColor = obtenerColorHex(color);
                            btnColor.title = color;
                            btnColor.addEventListener("click", () => {
                                coloresPorTalle[talle] = color;
                                renderizarSelectorColores();
                            });
                            grupoPuntos.appendChild(btnColor);
                        });

                        fila.append(infoTalle, grupoPuntos);
                        cajaSelector.appendChild(fila);
                    });
                }
            };

            renderizarSelectorColores();

            // Total y barra de agregar
            const resumenTotal = document.createElement("div");
            resumenTotal.classList.add("modal-total-bloque");

            const actualizarTotal = () => {
                const total = precioCurva * cantidadCurvas;
                resumenTotal.innerHTML =
                    precioCurva > 0
                        ? `<p class="modal-total-monto">${formatearPesos(total)}</p>
                           <p class="modal-total-detalle">${cantidadCurvas} ${cantidadCurvas === 1 ? "curva" : "curvas"} (${cantidadCurvas * cantTalles} prendas en total)</p>`
                        : `<p class="modal-total-detalle">${cantidadCurvas} ${cantidadCurvas === 1 ? "curva" : "curvas"} seleccionada(s)</p>`;
            };
            actualizarTotal();

            const barraAgregar = document.createElement("div");
            barraAgregar.classList.add("modal-barra-agregar");

            const controlCant = document.createElement("div");
            controlCant.classList.add("control-cantidad");
            controlCant.innerHTML = `
                <button type="button" id="btn-menos">−</button>
                <span id="span-cant">1</span>
                <button type="button" id="btn-mas">+</button>
            `;

            controlCant.querySelector("#btn-menos").addEventListener("click", () => {
                if (cantidadCurvas > 1) {
                    cantidadCurvas--;
                    controlCant.querySelector("#span-cant").textContent = cantidadCurvas;
                    actualizarTotal();
                }
            });

            controlCant.querySelector("#btn-mas").addEventListener("click", () => {
                cantidadCurvas++;
                controlCant.querySelector("#span-cant").textContent = cantidadCurvas;
                actualizarTotal();
            });

            const btnAgregar = document.createElement("button");
            btnAgregar.type = "button";
            btnAgregar.classList.add("btn");
            btnAgregar.textContent = "Agregar curva al carrito";

            btnAgregar.addEventListener("click", () => {
                const seleccionFinal = { ...coloresPorTalle };
                for (let i = 0; i < cantidadCurvas; i++) {
                    agregarAlCarrito({
                        ...producto,
                        seleccion: seleccionFinal
                    });
                }

                btnAgregar.textContent = "✓ Curva agregada";
                btnAgregar.style.backgroundColor = "#2E6F40";

                setTimeout(() => {
                    btnAgregar.textContent = "Agregar curva al carrito";
                    btnAgregar.style.backgroundColor = "";
                }, 1500);
            });

            barraAgregar.append(controlCant, btnAgregar);

            colInfo.append(
                linkVolver,
                metaCat,
                titulo,
                descripcion,
                bloquePrecio,
                cajaSelector,
                resumenTotal,
                barraAgregar
            );

            contenedor.append(colGaleria, colInfo);
        })
        .catch((err) => console.error("Error al cargar el producto:", err));
};

document.addEventListener("DOMContentLoaded", renderizarDetalle);