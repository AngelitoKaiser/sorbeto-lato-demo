/* Reglas de Martes Loco: qué día es en Ecuador y qué trae cada combo */
const COMBOS = (() => {
  // Si promos.js tiene un error de escritura, solo desaparece Martes Loco
  const promos = typeof MARTES === "undefined" ? { combos: [] } : MARTES;
  const DIAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MARTES_ES = 2;
  const reloj = new Intl.DateTimeFormat("en-US", { timeZone: "America/Guayaquil", weekday: "short", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" });
  function ahora() {
    const p = Object.fromEntries(reloj.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { dia: DIAS.indexOf(p.weekday), segundos: +p.hour * 3600 + +p.minute * 60 + +p.second };
  }
  const opcion = (p) => MENU[p.seccion]?.opciones?.find((o) => o.id === String(p.opcion));
  // Un combo mal escrito no rompe la página: se avisa en la consola y no aparece
  const lista = promos.combos.filter((c, i, todos) => {
    if (!c.activo) return false;
    const malo = !c.productos?.length ? "no tiene productos"
      : !(c.precio > 0) ? "le falta el precio"
      : todos.findIndex((x) => x.nombre === c.nombre) !== i ? "tiene el nombre repetido"
      : c.productos.filter((p) => !opcion(p) || !(p.cantidad > 0)).map((p) => `no existe ${p.seccion} / ${p.opcion}`)[0];
    if (malo) console.error(`datos/promos.js: el combo "${c.nombre}" ${malo}`);
    return !malo;
  });
  return {
    lista,
    buscar: (nombre) => lista.find((c) => c.nombre === nombre),
    // Cada producto por separado: 2 gaseosas son dos unidades
    unidades: (c) => c.productos.flatMap((p) => Array.from({ length: p.cantidad }, () => ({ seccion: p.seccion, opcion: String(p.opcion) }))),
    normal: (c) => c.productos.reduce((t, p) => t + opcion(p).precio * p.cantidad, 0),
    esHoy: () => promos.probarHoy === true || ahora().dia === MARTES_ES,
    segundosQueFaltan() {
      const { dia, segundos } = ahora();
      return ((MARTES_ES - dia + 7) % 7) * 86400 - segundos;
    },
  };
})();
