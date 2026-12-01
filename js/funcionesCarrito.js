import { guardarCarrito, obtenerCarrito, vaciarCarritoStorage } from "./storage.js";
import { actualizarContador } from "./ui.js";

// En el carrito solo guardamos id + selección de colores por talle.
// Nombre, precio y foto se leen del JSON al mostrar el carrito.
export const agregarAlCarrito = (id, seleccion, cantidad = 1) => {
    const carrito = obtenerCarrito();

    for (let i = 0; i < cantidad; i++) {
        carrito.push({ id, seleccion: { ...seleccion } });
    }

    guardarCarrito(carrito);
    actualizarContador(carrito);
};

export const vaciarCarrito = () => {
    vaciarCarritoStorage();
    actualizarContador([]);
};