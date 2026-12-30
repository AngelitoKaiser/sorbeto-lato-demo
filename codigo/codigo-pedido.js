/* CÓDIGO DEL PEDIDO: lo que va dentro del QR del ticket.
   La página lo escribe y el panel lo lee. Lleva los productos, no sus
   precios: el panel siempre cobra con los precios de datos/menu.js. */
const CODIGO = (() => {
  const CORTOS = { hamburguesas: "h", alitas: "a", papiCarne: "c", papasBacon: "b", papas: "p", popCorn: "m", gaseosa: "g", colaLitro: "l", sorbetesSencillos: "s", sorbetesEspeciales: "e", combo: "k" };
  const LARGOS = Object.fromEntries(Object.entries(CORTOS).map(([l, c]) => [c, l]));
  const MARCA = "SL1", MODOS = { l: "local", v: "llevar" }, PAGOS = { e: "efectivo", t: "transferencia", d: "deuna" };
  const letra = (tabla, valor) => Object.keys(tabla).find((k) => tabla[k] === valor) || "";
  const entero = (n, tope) => Number.isInteger(n) && n > 0 && n <= tope;

  const cerrar = (p) => {
    const r = [CORTOS[p.seccion] || p.seccion, p.opcion, p.cantidad || 1], extra = p.elegidos ? p.elegidos.map(cerrar) : p.aderezos ? Object.fromEntries(Object.entries(p.aderezos).filter(([, n]) => n)) : p.sabor;
    return extra ? [...r, extra] : r;
  };
  // Lo que llega de una imagen no es de fiar: se revisa pieza por pieza
  function abrir(r, dentro) {
    if (!Array.isArray(r) || typeof r[0] !== "string" || typeof r[1] !== "string" || !entero(r[2], 500)) return null;
    const p = { seccion: Object.hasOwn(LARGOS, r[0]) ? LARGOS[r[0]] : r[0], opcion: r[1], cantidad: r[2] }, extra = r[3];
    if (p.seccion !== "combo" && !Object.hasOwn(MENU, p.seccion)) return null;
    if (p.seccion === "combo") {
      if (dentro || !Array.isArray(extra)) return null;
      p.elegidos = extra.map((x) => abrir(x, true));
      if (p.elegidos.includes(null)) return null;
    } else if (p.seccion === "alitas") {
      if (!extra || typeof extra !== "object" || !Object.values(extra).every((n) => entero(n, 100))) return null;
      p.aderezos = { ...extra };
    } else if (extra !== undefined) {
      if (typeof extra !== "string") return null;
      p.sabor = extra;
    }
    return PEDIDO.valido(p, dentro) ? p : null;
  }
  return {
    escribir: ({ numero, fecha, productos, modo, pago, total }) => JSON.stringify([MARCA, numero, Math.round(fecha / 60000), letra(MODOS, modo), letra(PAGOS, pago), Math.round(total * 100), productos.map(cerrar)]),
    // Devuelve { error } o el pedido
    leer(texto) {
      let d;
      try { d = JSON.parse(texto); } catch { return { error: "ajeno" }; }
      if (!Array.isArray(d) || d[0] !== MARCA) return { error: "ajeno" };
      const [, numero, minutos, modo, pago, centavos, lista] = d;
      if (!/^[A-Z0-9]{4,8}$/.test(numero) || !entero(minutos, 1e9) || !Number.isInteger(centavos) || !Array.isArray(lista) || !lista.length || lista.length > 200) return { error: "roto" };
      const productos = lista.map((r) => abrir(r));
      if (productos.includes(null)) return { error: "menu" };
      return { numero, fecha: minutos * 60000, modo: MODOS[modo] || null, pago: PAGOS[pago] || null, total: centavos / 100, productos };
    },
  };
})();
