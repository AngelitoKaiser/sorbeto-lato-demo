/* EL PEDIDO
   Guarda solo qué se eligió; los precios salen siempre de datos/menu.js.
   Un producto es { seccion, opcion, cantidad } y, si toca, { sabor } o
   { aderezos: { "BBQ": 3, "Picante": 1 } }. */
const PEDIDO = (() => {
  const dinero = (n) => "$" + n.toFixed(2);
  const LLAVE = "sorbeto-pedido";
  let productos = [], modo = null, pago = null, sellado = null, ultimo = null; // modo: "local" o "llevar"; pago: "efectivo", "transferencia" o "deuna"
  const FORMAS = { efectivo: "efectivo", transferencia: "transferencia", deuna: "DeUna" };
  const formas = Object.keys(FORMAS).filter((f) => LOCAL.pago[f]?.activo);
  const oyentes = [];

  const opcionDe = (p) => (p.seccion === "combo" ? COMBOS.buscar(p.opcion) : MENU[p.seccion]?.opciones.find((o) => o.id === p.opcion));
  const huella = (p) => [p.seccion, p.opcion, p.sabor || "", p.aderezos ? Object.entries(p.aderezos).sort().join() : "", ...(p.elegidos || []).map(huella).sort()].join("|");
  function valido(p, enCombo) {
    const o = opcionDe(p);
    if (!o || !(p.cantidad > 0)) return false;
    if (p.seccion === "combo") {
      const trae = (lista) => lista.map((u) => u.seccion + u.opcion).sort().join();
      return (p.elegidos || []).every((u) => u.seccion !== "combo" && valido({ ...u, cantidad: 1 }, true)) && trae(p.elegidos || []) === trae(COMBOS.unidades(o)) && COMBOS.saboresBien(o, p.elegidos);
    }
    if (MENU[p.seccion].soloCombo && enCombo !== true) return false;
    if (MENU[p.seccion].sabores) return MENU[p.seccion].sabores.some((s) => s.nombre === p.sabor && s.activo);
    if (p.seccion !== "alitas") return true;
    const suma = Object.entries(p.aderezos || {}).reduce((t, [n, c]) => (MENU.alitas.aderezos.some((a) => a.nombre === n && a.activo) ? t + c : NaN), 0);
    return suma === parseInt(o.id, 10);
  }

  const DURA = 3 * 3600e3; // cuánto vale un ticket
  try {
    const g = JSON.parse(localStorage.getItem(LLAVE));
    if (g) { productos = g.productos.filter((p) => valido(p)); modo = g.modo; pago = formas.includes(g.pago) ? g.pago : null; sellado = g.sellado || null; ultimo = g.ultimo && Date.now() - g.ultimo.sellado?.fecha < DURA && g.ultimo.productos.every((p) => valido(p)) ? g.ultimo : null; }
  } catch { /* sin memoria guardada se empieza de cero */ }

  function memoria() {
    try { localStorage.setItem(LLAVE, JSON.stringify({ productos, modo, pago, sellado, ultimo })); } catch { /* modo privado */ }
  }
  function cambio() {
    memoria();
    oyentes.forEach((f) => f());
  }

  /* ---------- Textos ---------- */
  const minuscula = (n) => (n === n.toUpperCase() ? n : n.toLowerCase()); // BBQ se queda igual
  function nombre(p) {
    const o = opcionDe(p);
    if (p.seccion === "combo") return "Combo " + o.nombre;
    if (p.seccion === "alitas") return `${parseInt(o.id, 10)} alitas con papas`;
    if (p.seccion.startsWith("sorbetes")) return `${MENU[p.seccion].uno} de ${o.nombre}`;
    return `${MENU[p.seccion].uno || MENU[p.seccion].nombre} ${o.nombre.toLowerCase()}`.trim();
  }
  // Lo que trae un combo, un renglón por producto; los iguales van juntos
  function contenido(p) {
    const cuenta = new Map();
    for (const u of p.elegidos) {
      const t = COMBOS.nombreDe(opcionDe(p), u) + (detalle(u) ? ": " + detalle(u) : "");
      cuenta.set(t, (cuenta.get(t) || 0) + 1);
    }
    return [...cuenta].map(([t, n]) => (n > 1 ? n + " x " : "") + t);
  }
  function detalle(p) {
    if (p.elegidos) return contenido(p).join("\n");
    if (p.sabor) return p.sabor;
    if (!p.aderezos) return "";
    return Object.entries(p.aderezos).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).map(([a, n]) => `${n} ${minuscula(a)}`).join(", ");
  }
  const completo = (p) => nombre(p) + (p.sabor ? ": " + p.sabor : "");
  const precio = (p) => opcionDe(p).precio;
  const unidades = () => productos.reduce((t, p) => t + p.cantidad, 0);
  const subtotal = () => productos.reduce((t, p) => t + precio(p) * p.cantidad, 0);
  function recargo() {
    const { recargo: r, por } = LOCAL.paraLlevar;
    return modo === "llevar" && r ? r * (por === "producto" ? unidades() : 1) : 0;
  }
  const total = () => subtotal() + recargo();
  // En palabras, para quien usa lector de pantalla: el ticket es una imagen
  function resumen() {
    const lineas = productos.map((p) => `${p.cantidad} ${nombre(p)}${detalle(p) ? ": " + contenidoPlano(p) : ""}, ${dinero(precio(p) * p.cantidad)}`);
    return [...lineas, modo === "llevar" ? "Para llevar" : "Para comer en el local", `Total: ${dinero(total())}`, pago ? `Pago: ${FORMAS[pago]}` : ""].filter(Boolean).join(". ");
  }
  const contenidoPlano = (p) => detalle(p).split("\n").join(", ");

  /* Número del ticket: sin repetir letras que se confunden. Si cambia el
     pedido, cambia el número: un número es siempre el mismo pedido. */
  const firma = () => JSON.stringify([productos, modo, pago, total()]);
  function ticket() {
    const de = firma();
    if (!sellado || sellado.de !== de || Date.now() - sellado.fecha > DURA) {
      const LETRAS = "ABCDEFGHJKMNPQRTUVWXYZ2346789", azar = crypto.getRandomValues(new Uint32Array(5));
      sellado = { de, fecha: Date.now(), numero: [...azar].map((n) => LETRAS[n % LETRAS.length]).join("") };
      memoria();
    }
    return { numero: sellado.numero, fecha: sellado.fecha, productos, modo, pago, total: total(), recargo: recargo() };
  }

  // Con el ticket enviado o guardado, ese pedido terminó: el carrito queda vacío
  // y el ticket se puede volver a abrir por si hay que enviarlo otra vez
  const salio = () => !!sellado?.enviado && productos.length > 0 && sellado.de === firma();
  function terminar() {
    ultimo = { productos, modo, pago, sellado };
    productos = []; modo = pago = sellado = null;
  }
  if (salio()) { terminar(); memoria(); } // se fue a WhatsApp y la página se cargó de nuevo

  // Los combos solo se piden los martes, aunque se hayan agregado ese día
  const fueraDeDia = () => !COMBOS.esHoy() && productos.some((p) => p.seccion === "combo");

  return {
    fueraDeDia, refrescar: () => oyentes.forEach((f) => f()),
    dinero, nombre, detalle, completo, precio, unidades, total, recargo, resumen, ticket, valido, huella,
    get productos() { return productos; },
    get modo() { return modo; },
    set modo(m) { modo = m; cambio(); },
    formas,
    get pago() { return pago; },
    set pago(f) { pago = f; cambio(); },
    alCambiar(f) { oyentes.push(f); },
    // Chat del local, sin texto: lo que se envía es el ticket
    chat: () => (LOCAL.whatsapp ? `https://wa.me/${LOCAL.whatsapp.replace(/\D/g, "")}` : ""),
    agregar(nuevo) {
      const p = { cantidad: 1, ...nuevo }, igual = productos.find((x) => huella(x) === huella(p));
      if (!valido(p)) return false;
      if (igual) igual.cantidad += p.cantidad; else productos.push(p);
      cambio();
      return true;
    },
    poner(p, cantidad) { p.cantidad = cantidad; if (cantidad < 1) productos = productos.filter((x) => x !== p); cambio(); },
    devolver(p, lugar) { p.cantidad = 1; productos.splice(lugar, 0, p); cambio(); },
    get salio() { return salio(); },
    marcarEnviado() { sellado.enviado = true; memoria(); },
    reabrir() { if (sellado) sellado.enviado = false; memoria(); },
    terminar() { terminar(); cambio(); },
    get ultimo() { return ultimo?.sellado.numero || ""; },
    recuperar() { ({ productos, modo, pago, sellado } = ultimo); ultimo = null; cambio(); },
    vaciar() { productos = []; modo = pago = sellado = null; cambio(); },
  };
})();

/* ---------- Foto chica de cada producto ---------- */
const fotosChicas = {};
function fotoSuelta(nombre) {
  return (fotosChicas[nombre] ||= new Promise((listo) => {
    const img = new Image();
    img.onload = () => listo(img);
    img.onerror = () => listo(null);
    img.src = rutaFoto(nombre);
  }));
}
// turno: promesa que hay que esperar antes de dibujar; lado: en píxeles
function miniatura(p, turno, lado = 220) {
  const l = document.createElement("canvas"), N = 220, c = l.getContext("2d");
  l.width = l.height = lado;
  c.scale(lado / N, lado / N);
  l.setAttribute("aria-hidden", "true");
  const centrar = (img, w = N, x = N / 2, y = N / 2) => { const h = (w * img.height) / img.width; c.drawImage(img, x - w / 2, y - h / 2, w, h); };
  const dibujar = async () => {
    if (p.seccion === "combo") {
      // Un producto de cada tipo, el primero adelante
      const tipos = p.elegidos.filter((u, i, t) => t.findIndex((x) => x.seccion === u.seccion) === i).slice(0, 2).map((u) => miniatura(u));
      await Promise.all(tipos.map((t) => t.lista));
      if (tipos[1]) c.drawImage(tipos[1], 78, 0, 150, 150);
      c.drawImage(tipos[0], 0, tipos[1] ? 60 : 20, 160, 160);
    } else if (p.seccion === "hamburguesas") {
      const f = await fotoSuelta(MENU.hamburguesas.opciones.find((o) => o.id === p.opcion).foto);
      if (f) centrar(f, Math.min(N * 0.96, (N * 0.96 * f.width) / f.height));
    } else if (p.seccion === "alitas") {
      const [papas, ...alas] = await Promise.all(["papas-sueltas.webp", "alita-2.webp", "alita-1.webp", "alita-3.webp"].map(fotoSuelta));
      const colores = Object.entries(p.aderezos || { [MENU.alitas.aderezos[0].nombre]: 1 }).filter(([, n]) => n).map(([a]) => MENU.alitas.aderezos.find((x) => x.nombre === a).color);
      if (papas) centrar(papas, N * 0.86, N * 0.53, N * 0.36);
      alas.forEach((f, i) => f && centrar(banarAlita(f, colores[i % colores.length]), N * 0.47, N * [0.27, 0.72, 0.5][i], N * [0.62, 0.62, 0.76][i]));
    } else if (p.seccion.startsWith("sorbetes")) {
      const s = MENU[p.seccion].sabores.find((x) => x.nombre === p.sabor) || MENU[p.seccion].sabores[0];
      const foto = s.foto && (await fotoSuelta(s.foto));
      if (foto) return c.drawImage(foto, -4, -6, N * 1.03, N * 1.03);
      const [bebida, vaso] = await Promise.all(["sorbete.webp", "vaso.webp"].map(fotoSuelta));
      if (!bebida || !vaso) return;
      const t = document.createElement("canvas");
      pintarBebida(t, bebida, s.colores, s.extra, 300);
      for (const f of [t, vaso]) c.drawImage(f, -14, -18, N * 1.13, N * 1.13);
    } else {
      const nombre = MENU[p.seccion].foto || MENU[p.seccion].sabores?.find((x) => x.nombre === p.sabor)?.foto, f = nombre && (await fotoSuelta(nombre));
      if (f) return centrar(f, Math.min(N, (N * f.width) / f.height));
      // Sin foto: una botella sencilla, sin marca
      const s = MENU[p.seccion].sabores?.find((x) => x.nombre === p.sabor) || { color: "#4a0d08", tapa: "#cf2a1e" };
      const botella = new Path2D("M97 30h26v14c0 22 24 30 24 58v26c0 10-6 14-6 24s6 14 6 24v22c0 9-5 14-12 14H85c-7 0-12-5-12-14v-22c0-10 6-14 6-24s-6-14-6-24v-26c0-28 24-36 24-58z");
      c.fillStyle = "#f3f0ea"; c.fill(botella);
      c.save(); c.clip(botella);
      c.fillStyle = s.color; c.fillRect(0, 72, N, N);
      c.fillStyle = s.tapa; c.fillRect(0, 106, N, 38);
      c.fillStyle = "rgb(255 255 255 / .22)"; c.fillRect(84, 0, 9, N);
      c.fillStyle = "rgb(0 0 0 / .16)"; c.fillRect(134, 0, 20, N);
      c.restore();
      c.fillStyle = s.tapa; c.beginPath(); c.roundRect(94, 8, 32, 20, 4); c.fill();
    }
  };
  l.lista = turno ? turno.then(dibujar) : dibujar();
  return l;
}
