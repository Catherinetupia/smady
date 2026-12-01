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

// sueltas: [{ talle: "3", color: "Chocolate", cantidad: 2 }, ...]
export const agregarSueltasAlCarrito = (id, sueltas) => {
    const carrito = obtenerCarrito();

    sueltas.forEach(({ talle, color, cantidad }) => {
        for (let i = 0; i < cantidad; i++) {
            carrito.push({ id, tipo: "suelta", seleccion: { [talle]: color } });
        }
    });

    guardarCarrito(carrito);
    actualizarContador(carrito);
};

export const vaciarCarrito = () => {
    vaciarCarritoStorage();
    actualizarContador([]);
};