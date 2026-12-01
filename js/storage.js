const KEY = "carrito";

export const guardarCarrito = (carrito) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(carrito));
    } catch (error) {
        console.error("No se pudo guardar el carrito:", error);
    }
};

export const obtenerCarrito = () => {
    try {
        const datos = JSON.parse(localStorage.getItem(KEY));
        return Array.isArray(datos) ? datos : [];
    } catch (error) {
        // dato corrupto en localStorage: arrancamos de cero
        return [];
    }
};

export const vaciarCarritoStorage = () => {
    localStorage.removeItem(KEY);
};