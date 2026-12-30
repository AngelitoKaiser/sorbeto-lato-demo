/* STOCK: cuántas porciones quedan y qué se acabó.
   El panel lo cambia y la página del cliente lo respeta. Por ahora se guarda
   en este navegador: los dos lo comparten solo si se abren en el mismo equipo.

   De cada cosa se guarda { hay, quedan }
     hay     lo que se marcó a mano. false = se acabó, aunque queden porciones
     quedan  porciones contadas; null = no se está contando */
const STOCK = (() => {
  const LLAVE = "sorbeto-stock";
  const cosa = (clave, corto, nombre, mas) => ({ clave, corto, nombre, pocas: 3, ...mas });
  const tallas = (s) => MENU[s].opciones.map((o) => cosa(`${s}/${o.id}`, o.nombre || MENU[s].nombre, `${MENU[s].uno || MENU[s].nombre} ${o.nombre.toLowerCase()}`.trim()));
  const sabores = (s, antes = "") => MENU[s].sabores.filter((x) => x.activo).map((x) => cosa(`${s}/${x.nombre}`, x.nombre, antes + x.nombre));
  // "pocas": desde qué número avisa. Las alitas se cuentan de una en una.
  const GRUPOS = [
    { titulo: "Hamburguesas", partes: [{ titulo: "", cosas: tallas("hamburguesas") }] },
    { titulo: "Alitas", partes: [
      { titulo: "", nota: "Cuenta alitas sueltas: un pedido de 10 baja 10.", cosas: [cosa("alitas", "Alitas", "Alitas", { pocas: 30, paso: 10 })] },
      { titulo: "Aderezos", nota: "Solo se marcan: hay o se acabó.", cosas: MENU.alitas.aderezos.filter((a) => a.activo).map((a) => cosa(`aderezos/${a.nombre}`, a.nombre, `Aderezo ${a.nombre}`, { soloMarca: true })) },
    ] },
    { titulo: "Papas", partes: ["papiCarne", "popCorn", "papasBacon", "papas"].map((s) => ({ titulo: MENU[s].nombre, cosas: tallas(s) })) },
    { titulo: "Sorbetos", partes: [
      { titulo: "Sencillos", nota: "Cuenta vasos: cada uno baja 1, sea del tamaño que sea.", cosas: sabores("sorbetesSencillos", "Sorbete ") },
      { titulo: "Especiales", cosas: sabores("sorbetesEspeciales", "Sorbete ") },
    ] },
    { titulo: "Bebidas", partes: [{ titulo: "", cosas: [...sabores("gaseosa"), ...tallas("colaLitro")] }] },
  ];
  const cosas = new Map(GRUPOS.flatMap((g) => g.partes.flatMap((p) => p.cosas.map((c) => [c.clave, c]))));

  /* ---------- Guardar ---------- */
  let almacen = null, datos = {};
  try { localStorage.getItem(LLAVE); almacen = localStorage; } catch { /* el navegador no deja guardar */ }
  const puente = !almacen && parent !== window; // dentro de demo.html, ella pasa los cambios
  const oyentes = [], avisar = () => oyentes.forEach((f) => f());
  const limpio = (d) => Object.fromEntries(Object.entries(d && typeof d === "object" ? d : {}).filter(([k, v]) => cosas.has(k) && v).map(([k, v]) => [k, { hay: v.hay !== false, quedan: Number.isInteger(v.quedan) && v.quedan >= 0 && !cosas.get(k).soloMarca ? v.quedan : null }]));
  function leer() {
    if (!almacen) return;
    try { datos = limpio(JSON.parse(almacen.getItem(LLAVE))); } catch { datos = {}; }
  }
  function guardar() {
    try { almacen?.setItem(LLAVE, JSON.stringify(datos)); } catch { /* sin espacio: queda en memoria */ }
    if (puente) parent.postMessage({ sorbetoStock: datos }, "*");
    avisar();
  }
  leer();
  addEventListener("storage", (e) => { if (e.key === LLAVE || e.key === null) { leer(); avisar(); } });
  if (puente) addEventListener("message", (e) => { if (e.source === parent && e.data?.sorbetoStock) { datos = limpio(e.data.sorbetoStock); avisar(); } });

  /* ---------- Cuentas ---------- */
  const estado = (clave) => datos[clave] || { hay: true, quedan: null };
  const quedan = (clave) => { const e = estado(clave); return e.hay ? e.quedan ?? Infinity : 0; };
  // Lo que gasta un producto: clave -> cuánto
  function gasta(p, veces = 1, suma = new Map()) {
    const n = veces * (p.cantidad || 1), mas = (clave, k) => suma.set(clave, (suma.get(clave) || 0) + k);
    if (p.seccion === "combo") p.elegidos.forEach((u) => gasta({ ...u, cantidad: 1 }, n, suma));
    else if (p.seccion === "alitas") {
      mas("alitas", parseInt(p.opcion, 10) * n);
      Object.entries(p.aderezos || {}).forEach(([a, k]) => k && mas(`aderezos/${a}`, k * n));
    } else mas(`${p.seccion}/${p.sabor || p.opcion}`, n);
    return suma;
  }
  const sumar = (productos) => { const s = new Map(); productos.forEach((p) => gasta(p, 1, s)); return s; };
  // Lo que no alcanza para esos productos juntos
  const falta = (productos) => [...sumar(productos)].filter(([k, n]) => n > quedan(k)).map(([k, n]) => ({ clave: k, nombre: cosas.get(k)?.nombre || k, pide: n, quedan: quedan(k) }));
  // Lo que impide sumar un producto a los que ya están
  const sinLugar = (nuevo, antes) => { const suyos = gasta(nuevo); return falta([...antes, nuevo]).find((f) => suyos.has(f.clave)); };
  const enPalabras = (f) => (f.quedan > 0 ? `Solo quedan ${f.quedan}: ${f.nombre}` : `Se acabó: ${f.nombre}`);

  const algunAderezo = () => MENU.alitas.aderezos.some((a) => a.activo && quedan(`aderezos/${a.nombre}`));
  // ¿Se puede pedir? Sirve también antes de elegir sabor o aderezos
  function hay(p) {
    if (p.seccion === "alitas") return quedan("alitas") >= parseInt(p.opcion, 10) && algunAderezo();
    if (p.seccion !== "combo") {
      const { sabores: s } = MENU[p.seccion];
      return s && !p.sabor ? s.some((x) => x.activo && quedan(`${p.seccion}/${x.nombre}`)) : quedan(`${p.seccion}/${p.sabor || p.opcion}`) > 0;
    }
    return COMBOS.buscar(p.opcion).productos.every((x) => {
      const { sabores: s } = MENU[x.seccion];
      if (x.seccion === "alitas") return algunAderezo() && quedan("alitas") >= x.opcion * x.cantidad;
      if (!s) return quedan(`${x.seccion}/${x.opcion}`) >= x.cantidad;
      // Con pocos sabores a elegir, cuentan los que más tienen
      const mejores = s.filter((y) => y.activo).map((y) => quedan(`${x.seccion}/${y.nombre}`)).sort((a, b) => b - a).slice(0, x.sabores || Infinity);
      return mejores.reduce((t, n) => t + n, 0) >= x.cantidad;
    });
  }

  return {
    GRUPOS, estado, quedan, falta, sinLugar, hay, enPalabras,
    cosa: (clave) => cosas.get(clave),
    alCambiar(f) { oyentes.push(f); },
    // Escribir porciones: si suben, es que ya hay otra vez
    contar(clave, n) {
      leer();
      const e = estado(clave), crece = n !== null && n > (e.quedan ?? 0);
      datos[clave] = { hay: crece || e.hay, quedan: n };
      guardar();
    },
    // El botón manda: "Hay" con la cuenta en cero deja de contar
    marcar(clave, si) {
      leer();
      const e = estado(clave);
      datos[clave] = { hay: si, quedan: si && e.quedan === 0 ? null : e.quedan };
      guardar();
    },
    // Al aceptar un pedido. Devuelve lo que bajó, por si hay que deshacerlo
    bajar(productos) {
      leer();
      const bajo = {};
      for (const [k, n] of sumar(productos)) {
        const e = datos[k];
        if (!e || e.quedan === null) continue;
        bajo[k] = Math.min(n, e.quedan);
        datos[k] = { ...e, quedan: e.quedan - bajo[k] };
      }
      guardar();
      return bajo;
    },
    devolver(bajo) {
      leer();
      for (const [k, n] of Object.entries(bajo || {})) if (datos[k] && datos[k].quedan !== null) datos[k] = { ...datos[k], quedan: datos[k].quedan + n };
      guardar();
    },
    borrar() { datos = {}; guardar(); },
  };
})();
