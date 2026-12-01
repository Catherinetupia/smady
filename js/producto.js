import { agregarAlCarrito, agregarSueltasAlCarrito } from "./funcionesCarrito.js";
import { obtenerCarrito } from "./storage.js";
import { actualizarContador } from "./ui.js";
import {
    obtenerColorHex,
    formatearPesos,
    cargarProductos,
    coloresParaTalle,
    coloresParaTodosLosTalles,
    precioDeCurva
} from "./utils.js";

const renderizarDetalle = () => {
    actualizarContador(obtenerCarrito());

    const contenedor = document.getElementById("detalle-producto");
    const idProducto = new URLSearchParams(window.location.search).get("id");

    cargarProductos("../data/productos.json")
        .then((productos) => {
            const producto = productos.find((p) => p.id === idProducto);

            if (!producto) {
                contenedor.innerHTML = `<p>Producto no encontrado. <a href="../index.html">Volver al catálogo</a></p>`;
                return;
            }

            document.title = `${producto.nombre} · S'Mady`;

            const cantTalles = producto.talles.length;
            const precioPrenda = producto.precio;       // el precio del JSON es por prenda
            const totalCurva = precioDeCurva(producto); // curva completa = precio x talles
            const textoCurva = `Curva del ${producto.talles[0]} al ${producto.talles[cantTalles - 1]}`;

            // Colores que sirven para toda la curva (los que tienen restricción de talle quedan solo para "combinar")
            const coloresCurvaCompleta = coloresParaTodosLosTalles(producto);

            let modoCombinar = false;
            let colorUnico = coloresCurvaCompleta[0] || producto.colores[0];
            let cantidadCurvas = 1;
            const coloresPorTalle = {};
            producto.talles.forEach((t) => (coloresPorTalle[t] = colorUnico));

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
            metaCat.textContent = `${producto.categoria.toUpperCase()} · ${textoCurva.toUpperCase()}`;

            const titulo = document.createElement("h2");
            titulo.textContent = producto.nombre;

            const descripcion = document.createElement("p");
            descripcion.classList.add("modal-desc");
            descripcion.textContent = producto.descripcion;

            const bloquePrecio = document.createElement("div");
            bloquePrecio.classList.add("modal-precio-bloque");
            bloquePrecio.innerHTML =
                precioPrenda > 0
                    ? `<p class="modal-precio-unit">${formatearPesos(precioPrenda)} <span>POR PRENDA · CURVA COMPLETA ${formatearPesos(totalCurva)} (${cantTalles} PRENDAS)</span></p>`
                    : `<p class="modal-precio-unit">Consultar precio</p>`;

            // Caja de selección con circulitos de colores
            const cajaSelector = document.createElement("div");
            cajaSelector.classList.add("modal-selector-box");

            const crearSwatch = (color, seleccionado, mini, alElegir) => {
                const btnColor = document.createElement("button");
                btnColor.type = "button";
                btnColor.classList.add("swatch-btn");
                if (mini) btnColor.classList.add("mini");
                if (seleccionado) btnColor.classList.add("seleccionado");
                btnColor.style.backgroundColor = obtenerColorHex(color);
                btnColor.title = color;
                btnColor.setAttribute("aria-label", color);
                btnColor.addEventListener("click", alElegir);
                return btnColor;
            };

            const renderizarSelectorColores = () => {
                cajaSelector.innerHTML = "";

                const cabecera = document.createElement("p");
                cabecera.classList.add("selector-titulo");
                cabecera.innerHTML = `<strong>${textoCurva}</strong> · 1 prenda de cada talle`;
                cajaSelector.appendChild(cabecera);

                if (!modoCombinar) {
                    const labelColor = document.createElement("p");
                    labelColor.classList.add("selector-sublabel");
                    labelColor.innerHTML = `Color de la curva: <span>${colorUnico}</span>`;
                    cajaSelector.appendChild(labelColor);

                    const rowSwatches = document.createElement("div");
                    rowSwatches.classList.add("modal-swatches");
                    coloresCurvaCompleta.forEach((color) => {
                        rowSwatches.appendChild(
                            crearSwatch(color, color === colorUnico, false, () => {
                                colorUnico = color;
                                producto.talles.forEach((t) => (coloresPorTalle[t] = color));
                                renderizarSelectorColores();
                            })
                        );
                    });
                    cajaSelector.appendChild(rowSwatches);

                    // Aviso de colores que no están en todos los talles
                    const restringidos = producto.colores.filter((c) => !coloresCurvaCompleta.includes(c));
                    if (restringidos.length) {
                        const nota = document.createElement("p");
                        nota.classList.add("selector-sublabel");
                        nota.textContent =
                            restringidos
                                .map((c) => {
                                    const talles = producto.restricciones[c];
                                    return `${c}: solo talle${talles.length > 1 ? "s" : ""} ${talles.join(", ")}`;
                                })
                                .join(" · ") + ". Para usarlo, combiná colores por talle.";
                        cajaSelector.appendChild(nota);
                    }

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
                        // Al volver a un solo color, TODA la curva pasa a ese color
                        // (así lo que se ve en pantalla es lo que se agrega al carrito)
                        producto.talles.forEach((t) => (coloresPorTalle[t] = colorUnico));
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
                        coloresParaTalle(producto, talle).forEach((color) => {
                            grupoPuntos.appendChild(
                                crearSwatch(color, coloresPorTalle[talle] === color, true, () => {
                                    coloresPorTalle[talle] = color;
                                    renderizarSelectorColores();
                                })
                            );
                        });

                        fila.append(infoTalle, grupoPuntos);
                        cajaSelector.appendChild(fila);
                    });
                }
            };

            renderizarSelectorColores();

            // --- PRENDAS SUELTAS: extras de este modelo que se suman a la curva ---
            const sueltas = {};
            producto.talles.forEach((t) => {
                sueltas[t] = { color: coloresParaTalle(producto, t)[0], cantidad: 0 };
            });
            const totalSueltas = () =>
                Object.values(sueltas).reduce((acc, s) => acc + s.cantidad, 0);

            const cajaSueltas = document.createElement("div");
            cajaSueltas.classList.add("modal-selector-box");

            const renderizarSueltas = () => {
                cajaSueltas.innerHTML = "";

                const cabecera = document.createElement("p");
                cabecera.classList.add("selector-titulo");
                cabecera.innerHTML = `<strong>¿Querés alguna prenda más?</strong> Sumá prendas sueltas de este modelo además de tu curva`;
                cajaSueltas.appendChild(cabecera);

                producto.talles.forEach((talle) => {
                    const datos = sueltas[talle];

                    const fila = document.createElement("div");
                    fila.classList.add("fila-talle-swatch");

                    const infoTalle = document.createElement("div");
                    infoTalle.classList.add("info-talle-texto");
                    infoTalle.innerHTML = `<strong>Talle ${talle}</strong><span>${datos.color}</span>`;

                    const grupoPuntos = document.createElement("div");
                    grupoPuntos.classList.add("modal-swatches-mini");
                    coloresParaTalle(producto, talle).forEach((color) => {
                        grupoPuntos.appendChild(
                            crearSwatch(color, datos.color === color, true, () => {
                                datos.color = color;
                                renderizarSueltas();
                            })
                        );
                    });

                    const contador = document.createElement("div");
                    contador.classList.add("control-cantidad-tabla");
                    contador.innerHTML = `
                        <button type="button" class="suelta-menos" aria-label="Menos prendas talle ${talle}">−</button>
                        <span>${datos.cantidad}</span>
                        <button type="button" class="suelta-mas" aria-label="Más prendas talle ${talle}">+</button>
                    `;
                    contador.querySelector(".suelta-menos").addEventListener("click", () => {
                        if (datos.cantidad > 0) {
                            datos.cantidad--;
                            renderizarSueltas();
                            actualizarTotal();
                        }
                    });
                    contador.querySelector(".suelta-mas").addEventListener("click", () => {
                        datos.cantidad++;
                        renderizarSueltas();
                        actualizarTotal();
                    });

                    const acciones = document.createElement("div");
                    acciones.classList.add("acciones-suelta");
                    acciones.append(grupoPuntos, contador);

                    fila.append(infoTalle, acciones);
                    cajaSueltas.appendChild(fila);
                });
            };

            renderizarSueltas();

            // --- TOTAL Y BARRA DE AGREGAR (curva + sueltas en un solo paso) ---
            const resumenTotal = document.createElement("div");
            resumenTotal.classList.add("modal-total-bloque");

            const actualizarTotal = () => {
                const nSueltas = totalSueltas();
                const textoCurvas = `${cantidadCurvas} ${cantidadCurvas === 1 ? "curva" : "curvas"} (${cantidadCurvas * cantTalles} prendas)`;
                const textoExtras = nSueltas
                    ? ` + ${nSueltas} ${nSueltas === 1 ? "prenda suelta" : "prendas sueltas"}`
                    : "";

                resumenTotal.innerHTML =
                    precioPrenda > 0
                        ? `<p class="modal-total-monto">${formatearPesos(totalCurva * cantidadCurvas + precioPrenda * nSueltas)}</p>
                           <p class="modal-total-detalle">${textoCurvas}${textoExtras}</p>`
                        : `<p class="modal-total-detalle">${textoCurvas}${textoExtras} · precio a consultar</p>`;
            };
            actualizarTotal();

            const barraAgregar = document.createElement("div");
            barraAgregar.classList.add("modal-barra-agregar");

            // La curva es obligatoria: el mínimo es 1 (las sueltas se suman a ella)
            const controlCant = document.createElement("div");
            controlCant.classList.add("control-cantidad");
            controlCant.innerHTML = `
                <button type="button" id="btn-menos" aria-label="Menos curvas">−</button>
                <span id="span-cant">1</span>
                <button type="button" id="btn-mas" aria-label="Más curvas">+</button>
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
            btnAgregar.textContent = "Agregar al carrito";

            btnAgregar.addEventListener("click", () => {
                // 1) la curva (siempre, mínimo 1)
                agregarAlCarrito(producto.id, coloresPorTalle, cantidadCurvas);

                // 2) las prendas sueltas elegidas (si hay)
                const elegidas = producto.talles
                    .filter((t) => sueltas[t].cantidad > 0)
                    .map((t) => ({ talle: t, color: sueltas[t].color, cantidad: sueltas[t].cantidad }));
                if (elegidas.length) {
                    agregarSueltasAlCarrito(producto.id, elegidas);
                    producto.talles.forEach((t) => (sueltas[t].cantidad = 0));
                    renderizarSueltas();
                    actualizarTotal();
                }

                btnAgregar.textContent = "✓ Agregado al carrito";
                btnAgregar.classList.add("agregado");

                setTimeout(() => {
                    btnAgregar.textContent = "Agregar al carrito";
                    btnAgregar.classList.remove("agregado");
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
                cajaSueltas,
                resumenTotal,
                barraAgregar
            );

            contenedor.append(colGaleria, colInfo);
        })
        .catch((err) => {
            console.error("Error al cargar el producto:", err);
            contenedor.innerHTML = `<p>No pudimos cargar el producto. <a href="../index.html">Volver al catálogo</a></p>`;
        });
};

document.addEventListener("DOMContentLoaded", renderizarDetalle);