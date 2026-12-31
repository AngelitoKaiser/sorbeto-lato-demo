/* STOCK: cuántas porciones quedan y qué se acabó.
   El panel lo cambia y la página del cliente lo respeta. Se guarda en este
   navegador y, si hay conexión puesta, en la nube para todos los equipos.

   De cada cosa se guarda { hay, quedan }
     hay     lo que se marcó a mano. false = se acabó, aunque queden porciones
     quedan  porciones contadas; null = no se está contando */
const STOCK = (() => {
  const LLAVE = "sorbeto-stock";
  const cosa = (clave, corto, nombre, mas) => ({ clave, corto, nombre, pocas: 3, ...mas });
  const tallas = (s) => MENU[s].opciones.map((o) => cosa(`${s}/${o.id}`, o.nombre || MENU[s].nombre, `${MENU[s].uno || MENU[s].nombre} ${o.nombre.toLowerCase()}`.trim()));
  const sabores = (s, antes = "") => MENU[s].sabores.filter((x) => x.activo).map((x) => cosa(`${s}/${x.nombre}`, x.nombre, antes + x.nombre));
  const marcas = (s) => tallas(s).map((c) => ({ ...c, soloMarca: true })), DE_RECETA = "Bajan solas por sus ingredientes. Aquí solo marcas si quieres dejar de vender una.";
  // Ingredientes de un producto: { huevo: 1, ... }. En las hamburguesas salen de sus capas
  function receta({ seccion, opcion }) {
    if (seccion !== "hamburguesas" || RECETAS[`${seccion}/${opcion}`]) return RECETAS[`${seccion}/${opcion}`] || RECETAS[seccion] || {};
    const r = {};
    for (const c of MENU.hamburguesas.opciones.find((o) => o.id === opcion)?.capas || []) if (c !== "tapa") { const k = c === "base" ? "pan" : c; r[k] = (r[k] || 0) + 1; }
    return r;
  }
  // "pocas": desde qué número avisa. Las alitas se cuentan de una en una.
  const armar = () => [
    { titulo: "Ingredientes", partes: [{ titulo: "", nota: "Si uno se acaba, deja de venderse todo lo que lo lleva.", cosas: INGREDIENTES.map((x) => cosa(`ingredientes/${x.id}`, x.nombre, x.nombre, { ingrediente: true })) }] },
    // Lo que tiene receta baja por sus ingredientes; aquí solo se marca
    { titulo: "Hamburguesas", partes: [{ titulo: "", nota: DE_RECETA, cosas: marcas("hamburguesas") }] },
    { titulo: "Alitas", partes: [
      { titulo: "", nota: "Cuenta alitas sueltas: un pedido de 10 baja 10.", cosas: [cosa("alitas", "Alitas", "Alitas", { pocas: 30, paso: 10 })] },
      { titulo: "Aderezos", nota: "Solo se marcan: hay o se acabó.", cosas: MENU.alitas.aderezos.filter((a) => a.activo).map((a) => cosa(`aderezos/${a.nombre}`, a.nombre, `Aderezo ${a.nombre}`, { soloMarca: true })) },
    ] },
    { titulo: "Papas", partes: ["papiCarne", "papasBacon", "papas"].map((s, i) => ({ titulo: MENU[s].nombre, nota: i ? "" : DE_RECETA, cosas: marcas(s) })).concat({ titulo: MENU.popCorn.nombre, cosas: tallas("popCorn") }, Object.keys(MENU).filter((s) => MENU[s].nuevo).map((s) => ({ titulo: MENU[s].nombre, cosas: RECETAS[s] ? marcas(s) : tallas(s) }))) },
    { titulo: "Sorbetos", partes: [
      { titulo: "Sencillos", nota: "Cuenta vasos: cada uno baja 1, sea del tamaño que sea.", cosas: sabores("sorbetesSencillos", "Sorbete ") },
      { titulo: "Especiales", cosas: sabores("sorbetesEspeciales", "Sorbete ") },
    ] },
    { titulo: "Bebidas", partes: [{ titulo: "", cosas: [...sabores("gaseosa"), ...tallas("colaLitro")] }] },
  ];
  const indice = () => new Map(GRUPOS.flatMap((g) => g.partes.flatMap((p) => p.cosas.map((c) => [c.clave, c]))));
  let GRUPOS = armar(), cosas = indice();
  CAMBIOS.alCambiar(() => { GRUPOS = armar(); cosas = indice(); leer(); avisar(); canal?.releer(); });

  /* ---------- Guardar ---------- */
  let almacen = null, datos = {};
  try { localStorage.getItem(LLAVE); almacen = localStorage; } catch { /* el navegador no deja guardar */ }
  const puente = !almacen && parent !== window && !NUBE; // dentro de demo.html, ella pasa los cambios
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
  // Cada cambio es una función: se aplica aquí al instante y luego sobre lo que haya en la nube
  const canal = NUBE?.canal("stock", { cada: NUBE.enPanel ? 10 : 30, alLlegar(d) {
    const antes = JSON.stringify(datos);
    datos = limpio(d);
    if (JSON.stringify(datos) !== antes) guardar();
  } });
  function cambiar(op) {
    leer();
    const r = op(datos);
    guardar();
    canal?.cambiar(op);
    return r;
  }
  const de = (d, clave) => d[clave] || { hay: true, quedan: null };
  addEventListener("storage", (e) => { if (e.key === LLAVE || e.key === null) { leer(); avisar(); } });
  if (puente) addEventListener("message", (e) => { if (e.source === parent && e.data?.sorbetoStock) { datos = limpio(e.data.sorbetoStock); avisar(); } });
  if (puente) parent.postMessage({ sorbetoPide: true }, "*"); // lo que ya se marcó antes de cargar

  /* ---------- Cuentas ---------- */
  const estado = (clave) => datos[clave] || { hay: true, quedan: null };
  const quedan = (clave) => { const e = estado(clave); return e.hay ? e.quedan ?? Infinity : 0; };
  // Lo que gasta un producto: clave -> cuánto
  function gasta(p, veces = 1, suma = new Map()) {
    const n = veces * (p.cantidad || 1), mas = (clave, k) => suma.set(clave, (suma.get(clave) || 0) + k);
    if (p.seccion === "combo") { p.elegidos.forEach((u) => gasta({ ...u, cantidad: 1 }, n, suma)); return suma; }
    Object.entries(receta(p)).forEach(([k, c]) => mas(`ingredientes/${k}`, c * n));
    if (p.seccion === "alitas") {
      mas("alitas", parseInt(p.opcion, 10) * n);
      Object.entries(p.aderezos || {}).forEach(([a, k]) => k && mas(`aderezos/${a}`, k * n));
    } else mas(`${p.seccion}/${p.sabor || p.opcion}`, n);
    return suma;
  }
  const sumar = (productos) => { const s = new Map(); productos.forEach((p) => gasta(p, 1, s)); return s; };
  // Lo que no alcanza para esos productos juntos
  const falta = (productos) => [...sumar(productos)].filter(([k, n]) => n > quedan(k)).map(([k, n]) => ({ clave: k, nombre: cosas.get(k)?.nombre || k, pide: n, quedan: quedan(k), afecta: cosas.get(k)?.ingrediente ? productos.filter((p) => gasta(p).has(k)).map((p) => PEDIDO.nombre(p)) : [] }));
  // Lo que impide sumar un producto a los que ya están
  const sinLugar = (nuevo, antes) => { const suyos = gasta(nuevo); return falta([...antes, nuevo]).find((f) => suyos.has(f.clave)); };
  const enPalabras = (f) => (f.afecta.length ? `${f.quedan > 0 ? "Queda poco" : "Se acabó"}: ${f.nombre}. No alcanza para ${[...new Set(f.afecta)].join(", ")}`
    : f.clave === "alitas" ? (f.quedan > 0 ? `Solo quedan ${f.quedan} alitas` : "Se acabaron las alitas")
    : f.quedan > 0 ? `Solo quedan ${f.quedan}: ${f.nombre}` : `Se acabó: ${f.nombre}`);

  const algunAderezo = () => MENU.alitas.aderezos.some((a) => a.activo && quedan(`aderezos/${a.nombre}`));
  // ¿Se puede pedir? Sirve también antes de elegir sabor o aderezos
  function hay(p) {
    // Primero los ingredientes; en un combo, los de todo lo que trae
    const partes = p.seccion === "combo" ? COMBOS.unidades(COMBOS.buscar(p.opcion)) : [p], suma = {};
    partes.forEach((u) => Object.entries(receta(u)).forEach(([k, c]) => (suma[k] = (suma[k] || 0) + c)));
    if (Object.entries(suma).some(([k, c]) => c > quedan(`ingredientes/${k}`))) return false;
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

  // Por qué no se puede pedir, para el cliente
  const motivo = (p) => { const f = falta([p])[0]; return f ? enPalabras(f) : p.seccion === "alitas" ? "Se acabaron los aderezos" : "Se acabó"; };
  // Productos del menú que llevan un ingrediente, y lo que le falta a un producto
  const loLlevan = (id) => [...new Set(["hamburguesas", ...Object.keys(RECETAS).map((k) => k.split("/")[0])])].flatMap((s) => {
    const con = MENU[s].opciones.filter((o) => receta({ seccion: s, opcion: o.id })[id]);
    return con.length > 1 && con.length === MENU[s].opciones.length ? [s === "alitas" ? "Alitas" : MENU[s].nombre] : con.map((o) => PEDIDO.nombre({ seccion: s, opcion: o.id }));
  });
  const sinQue = (clave) => { const [seccion, opcion] = clave.split("/"); return Object.entries(receta({ seccion, opcion })).filter(([k, c]) => c > quedan(`ingredientes/${k}`)).map(([k]) => cosas.get(`ingredientes/${k}`).nombre); };

  return {
    get GRUPOS() { return GRUPOS; },
    motivo, loLlevan, sinQue, estado, quedan, falta, sinLugar, hay, enPalabras,
    cosa: (clave) => cosas.get(clave),
    alCambiar(f) { oyentes.push(f); },
    // Escribir porciones: si suben, es que ya hay otra vez
    contar(clave, n) {
      cambiar((d) => { const e = de(d, clave); d[clave] = { hay: (n !== null && n > (e.quedan ?? 0)) || e.hay !== false, quedan: n }; });
    },
    // Los botones de más y menos suman a lo que haya, también si otro celular lo cambió
    sumar(clave, k, tope) {
      cambiar((d) => { const e = de(d, clave); d[clave] = { hay: k > 0 || e.hay !== false, quedan: Math.min(tope, Math.max(0, (e.quedan ?? 0) + k)) }; });
    },
    // El botón manda: "Hay" con la cuenta en cero deja de contar
    marcar(clave, si) {
      cambiar((d) => { const e = de(d, clave); d[clave] = { hay: si, quedan: si && e.quedan === 0 ? null : e.quedan }; });
    },
    // Al aceptar un pedido. Devuelve lo que bajó, por si hay que deshacerlo
    bajar(productos) {
      const gastado = [...sumar(productos)];
      return cambiar((d) => {
        const bajo = {};
        for (const [k, n] of gastado) {
          if (!d[k] || d[k].quedan === null) continue;
          bajo[k] = Math.min(n, d[k].quedan);
          d[k] = { ...d[k], quedan: d[k].quedan - bajo[k] };
        }
        return bajo;
      });
    },
    devolver(bajo) {
      cambiar((d) => { for (const [k, n] of Object.entries(bajo || {})) if (d[k] && d[k].quedan !== null) d[k] = { ...d[k], quedan: d[k].quedan + n }; });
    },
    borrar() { cambiar((d) => { for (const k of Object.keys(d)) delete d[k]; }); },
  };
})();
