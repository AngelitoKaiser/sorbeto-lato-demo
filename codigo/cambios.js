/* CAMBIOS DEL MENÚ hechos desde el panel: precios, productos y combos nuevos.
   Se aplican encima de lo que dicen los archivos de /datos/, que no se tocan.
   Se guardan en este navegador y, si hay conexión puesta, en la nube.

   precios   { "hamburguesas/doble": 2.50, "combo/Powerlato": 14 }
   nuevos    [{ tipo, id, nombre, opciones, foto, color, receta }]
   combos    combos nuevos, como los de datos/promos.js
   ocultos   nombres de combos que no se muestran
   ingredientes   los que se crearon para una receta */

// Las fotos del menú son archivos; las que se suben desde el panel vienen dentro
const rutaFoto = (nombre) => (nombre.startsWith("data:") ? nombre : "fotos/" + nombre);

const CAMBIOS = (() => {
  const LLAVE = "sorbeto-menu", promos = typeof MARTES === "undefined" ? { combos: [] } : MARTES;
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const archivo = copia({ MENU, combos: promos.combos, RECETAS, INGREDIENTES, papas: typeof VITRINA === "undefined" ? [] : VITRINA.find((v) => v.secciones.includes("papas"))?.secciones || [] });
  const vacio = () => ({ precios: {}, nuevos: [], combos: [], ocultos: [], ingredientes: [] });
  const TIPOS = ["hamburguesas", "plato", "sorbetesSencillos", "sorbetesEspeciales", "gaseosa"];

  /* ---------- Guardar ---------- */
  let almacen = null, datos = vacio();
  try { localStorage.getItem(LLAVE); almacen = localStorage; } catch { /* el navegador no deja guardar */ }
  const puente = !almacen && parent !== window && !NUBE; // dentro de demo.html, ella pasa los cambios
  const enPanel = !!document.querySelector("#carta"), oyentes = [];
  const precioBien = (n) => typeof n === "number" && n > 0 && n < 1000;
  const fotoBien = (f) => !f || (typeof f === "string" && /^(data:image\/|nube:)/.test(f));
  const colorBien = (c) => /^#[0-9a-f]{6}$/i.test(c);
  // Lo guardado a medias o dañado se descarta, sin romper la página
  function limpio(d) {
    if (!d || typeof d !== "object") return vacio();
    const lista = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
    return {
      precios: Object.fromEntries(Object.entries(d.precios || {}).filter(([, n]) => precioBien(n))),
      nuevos: lista(d.nuevos).filter((n) => TIPOS.includes(n.tipo) && n.id && n.nombre && fotoBien(n.foto) && (!n.color || colorBien(n.color)) && lista(n.opciones).every((o) => o.id && typeof o.nombre === "string" && precioBien(o.precio))),
      combos: lista(d.combos).filter((c) => c.nombre && precioBien(c.precio) && colorBien(c.color) && Array.isArray(c.productos)),
      ocultos: lista(d.ocultos),
      ingredientes: lista(d.ingredientes).filter((x) => x.id && x.nombre),
    };
  }
  const interpretar = (texto) => { try { return limpio(JSON.parse(texto)); } catch { return vacio(); } };
  const leer = () => { if (almacen) datos = interpretar(almacen.getItem(LLAVE)); else if (puente || NUBE) datos = interpretar(window.name); };

  /* ---------- Aplicar ---------- */
  const claro = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, "0")).join("");
  const rehacer = (objeto, original) => { for (const k of Object.keys(objeto)) delete objeto[k]; Object.assign(objeto, copia(original)); };
  function aplicar() {
    rehacer(MENU, archivo.MENU);
    rehacer(RECETAS, archivo.RECETAS);
    INGREDIENTES.splice(0, Infinity, ...copia(archivo.INGREDIENTES), ...copia(datos.ingredientes));
    promos.combos.splice(0, Infinity, ...copia(archivo.combos), ...copia(datos.combos).map((c) => ({ ...c, activo: true, nuevo: true })));
    const papas = typeof VITRINA === "undefined" ? null : VITRINA.find((v) => v.secciones.includes("papas"));
    papas?.secciones.splice(0, Infinity, ...archivo.papas);
    for (const n of copia(datos.nuevos)) {
      const receta = Object.fromEntries(Object.entries(n.receta || {}).filter(([k, c]) => c > 0 && INGREDIENTES.some((x) => x.id === k)));
      if (n.tipo === "hamburguesas") {
        MENU.hamburguesas.opciones.push({ ...n.opciones[0], id: n.id, nombre: n.nombre, foto: n.foto, nuevo: true });
        RECETAS[`hamburguesas/${n.id}`] = receta;
      } else if (n.tipo === "plato") {
        MENU[n.id] = { nombre: n.nombre, foto: n.foto, opciones: n.opciones, nuevo: true };
        if (Object.keys(receta).length) RECETAS[n.id] = receta;
        papas?.secciones.push(n.id);
      } else if (n.tipo === "gaseosa") MENU.gaseosa.sabores.push({ nombre: n.nombre, foto: n.foto || "", color: n.color, tapa: claro(n.color, 0.35), activo: true, nuevo: true });
      else MENU[n.tipo].sabores.push({ nombre: n.nombre, colores: [n.color], fondo: claro(n.color, 0.5), activo: true, nuevo: true });
    }
    for (const [clave, n] of Object.entries(datos.precios)) {
      const [seccion, id] = partir(clave), que = seccion === "combo" ? promos.combos.find((c) => c.nombre === id) : MENU[seccion]?.opciones.find((o) => o.id === id);
      if (que) que.precio = n;
    }
    // Con todos los precios de las papas ya puestos, dejan de ser de ejemplo
    if (MENU.papas.opciones.every((o) => datos.precios[`papas/${o.id}`])) MENU.papas.preciosDeEjemplo = false;
    for (const c of promos.combos) if (datos.ocultos.includes(c.nombre)) { c.activo = false; c.oculto = true; }
  }
  const partir = (clave) => { const i = clave.indexOf("/"); return [clave.slice(0, i), clave.slice(i + 1)]; };

  // Guarda y avisa. Si no hay espacio, todo queda como estaba y devuelve false
  function cambiar(hacer) {
    const op = (d) => {
      hacer(d);
      // Un ingrediente creado para una receta se va con el último producto que lo usa
      d.ingredientes = d.ingredientes.filter((x) => d.nuevos.some((n) => n.receta?.[x.id]));
    };
    leer();
    const antes = JSON.stringify(datos);
    op(datos);
    const texto = JSON.stringify(datos);
    try { almacen?.setItem(LLAVE, texto); } catch { datos = JSON.parse(antes); return false; }
    canal?.cambiar((d) => { const l = limpio(d); op(l); Object.assign(d, copia(l)); });
    if (puente) { window.name = texto; parent.postMessage({ sorbetoMenu: texto }, "*"); }
    aplicar();
    oyentes.forEach((f) => f());
    return true;
  }

  leer();
  aplicar();

  /* ---------- Nube ---------- */
  // Las fotos van aparte, con un nombre que sale de su contenido: así no se
  // vuelven a subir ni a bajar cada vez que cambia un precio
  const enNube = new Set();
  function huella(t) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
  }
  async function preparar(d) {
    const listo = copia(d);
    for (const n of listo.nuevos) {
      if (!n.foto?.startsWith("data:")) continue;
      const id = huella(n.foto);
      if (!enNube.has(id) && !(await NUBE.subirFoto(id, n.foto))) return null;
      enNube.add(id);
      n.foto = "nube:" + id;
    }
    return listo;
  }
  async function alLlegar(d) {
    const nuevo = limpio(d), tengo = new Map(datos.nuevos.filter((n) => n.foto).map((n) => [huella(n.foto), n.foto]));
    for (const n of nuevo.nuevos) {
      if (!n.foto?.startsWith("nube:")) continue;
      const id = n.foto.slice(5), foto = tengo.get(id) || (await NUBE.leerFoto(id));
      if (!foto) return false; // se intenta en la próxima
      enNube.add(id);
      n.foto = foto;
    }
    if (canal.pendientes) return false;
    const texto = JSON.stringify(nuevo);
    if (texto === JSON.stringify(datos)) return NUBE.menuListo();
    try { if (almacen) almacen.setItem(LLAVE, texto); else window.name = texto; } catch { return NUBE.menuListo(); } // sin espacio
    NUBE.menuListo(true);
    llego();
  }
  const canal = NUBE?.canal("menu", { cada: 60, alLlegar, preparar });

  /* ---------- Cuando cambia en la otra página ---------- */
  // La del cliente se arma una sola vez: se carga de nuevo, sin cortar a quien tiene algo abierto
  function llego() {
    if (enPanel) { leer(); aplicar(); return oyentes.forEach((f) => f()); }
    if (document.querySelector("dialog[open]")) return document.addEventListener("close", () => setTimeout(llego, 300), { once: true, capture: true });
    location.reload();
  }
  addEventListener("storage", (e) => (e.key === LLAVE || e.key === null) && llego());
  if (puente) addEventListener("message", (e) => { if (e.source === parent && typeof e.data?.sorbetoMenu === "string" && e.data.sorbetoMenu !== window.name) { window.name = e.data.sorbetoMenu; llego(); } });

  const enNuevos = (seccion, id) => (seccion === "hamburguesas" ? datos.nuevos.find((n) => n.tipo === seccion && n.id === id) : datos.nuevos.find((n) => n.tipo === "plato" && n.id === seccion));
  return {
    alCambiar(f) { oyentes.push(f); },
    get combos() { return promos.combos; },
    nuevo: (id) => datos.nuevos.find((n) => n.id === id),
    comboNuevo: (nombre) => datos.combos.find((c) => c.nombre === nombre),
    sabores: (...tipos) => datos.nuevos.filter((n) => tipos.includes(n.tipo)),
    // "5", "5.00", "5,00" o "$5"; null si no es un monto
    monto(t) { const s = t.trim().replace(/^\$\s*/, "").replace(",", "."); return /^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(s) ? +s : null; },
    // El precio que dicen los archivos, si desde el panel se puso otro
    original(clave) {
      if (!(clave in datos.precios)) return undefined;
      const [seccion, id] = partir(clave);
      return seccion === "combo" ? archivo.combos.find((c) => c.nombre === id)?.precio : archivo.MENU[seccion]?.opciones.find((o) => o.id === id)?.precio;
    },
    precio(clave, n) {
      return cambiar((d) => {
        const [seccion, id] = partir(clave), combo = seccion === "combo" && d.combos.find((c) => c.nombre === id), nuevo = enNuevos(seccion, id);
        if (combo) combo.precio = n;
        else if (nuevo) (nuevo.opciones.find((o) => o.id === id) || nuevo.opciones[0]).precio = n;
        else {
          delete d.precios[clave];
          const [s, i] = [seccion, id], real = s === "combo" ? archivo.combos.find((c) => c.nombre === i)?.precio : archivo.MENU[s].opciones.find((o) => o.id === i)?.precio;
          if (n !== real) d.precios[clave] = n;
        }
      });
    },
    mostrar(nombre, si) { return cambiar((d) => { d.ocultos = d.ocultos.filter((x) => x !== nombre); if (!si) d.ocultos.push(nombre); }); },
    poner(n, ingredientes = []) {
      return cambiar((d) => {
        d.ingredientes.push(...ingredientes.filter((x) => !d.ingredientes.some((y) => y.id === x.id)));
        const i = d.nuevos.findIndex((x) => x.id === n.id);
        if (i < 0) d.nuevos.push(n); else d.nuevos[i] = n;
      });
    },
    quitar(id) { return cambiar((d) => { d.nuevos = d.nuevos.filter((n) => n.id !== id); }); },
    ponerCombo(c, antes) {
      return cambiar((d) => {
        const i = d.combos.findIndex((x) => x.nombre === antes);
        d.ocultos = d.ocultos.filter((x) => x !== antes);
        if (i < 0) d.combos.push(c); else d.combos[i] = c;
      });
    },
    quitarCombo(nombre) { return cambiar((d) => { d.combos = d.combos.filter((c) => c.nombre !== nombre); d.ocultos = d.ocultos.filter((x) => x !== nombre); }); },
    // Nombre corto y sin repetir para guardar un producto
    clave(nombre) {
      const base = "n-" + nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
      const usadas = new Set([...Object.keys(MENU), ...datos.nuevos.map((n) => n.id), ...INGREDIENTES.map((x) => x.id)]);
      let c = base, i = 2;
      while (usadas.has(c)) c = `${base}-${i++}`;
      return c;
    },
  };
})();
