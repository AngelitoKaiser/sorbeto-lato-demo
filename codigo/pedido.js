/* EL PEDIDO
   Guarda solo qué se eligió; los precios salen siempre de datos/menu.js.
   Un producto es { seccion, opcion, cantidad } y, si toca, { sabor } o
   { aderezos: { "BBQ": 3, "Picante": 1 } }. */
const PEDIDO = (() => {
  const dinero = (n) => "$" + n.toFixed(2);
  const LLAVE = "sorbeto-pedido";
  let productos = [], modo = null; // modo: "local" o "llevar"
  const oyentes = [];

  const opcionDe = (p) => MENU[p.seccion]?.opciones.find((o) => o.id === p.opcion);
  const huella = (p) => [p.seccion, p.opcion, p.sabor || "", p.aderezos ? Object.entries(p.aderezos).sort().join() : ""].join("|");
  function valido(p) {
    const o = opcionDe(p);
    if (!o || !(p.cantidad > 0)) return false;
    if (p.seccion.startsWith("sorbetes")) return MENU[p.seccion].sabores.some((s) => s.nombre === p.sabor && s.activo);
    if (p.seccion !== "alitas") return true;
    const suma = Object.entries(p.aderezos || {}).reduce((t, [n, c]) => (MENU.alitas.aderezos.some((a) => a.nombre === n && a.activo) ? t + c : NaN), 0);
    return suma === parseInt(o.id, 10);
  }

  try {
    const g = JSON.parse(localStorage.getItem(LLAVE));
    if (g) { productos = g.productos.filter(valido); modo = g.modo; }
  } catch { /* sin memoria guardada se empieza de cero */ }

  function cambio() {
    try { localStorage.setItem(LLAVE, JSON.stringify({ productos, modo })); } catch { /* modo privado */ }
    oyentes.forEach((f) => f());
  }

  /* ---------- Textos ---------- */
  const minuscula = (n) => (n === n.toUpperCase() ? n : n.toLowerCase()); // BBQ se queda igual
  function nombre(p) {
    const o = opcionDe(p);
    if (p.seccion === "alitas") return `${parseInt(o.id, 10)} alitas con papas`;
    if (p.seccion.startsWith("sorbetes")) return `${MENU[p.seccion].uno} de ${o.nombre}`;
    return `${MENU[p.seccion].uno || MENU[p.seccion].nombre} ${o.nombre.toLowerCase()}`;
  }
  function detalle(p) {
    if (p.sabor) return p.sabor;
    if (!p.aderezos) return "";
    return Object.entries(p.aderezos).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).map(([a, n]) => `${n} ${minuscula(a)}`).join(", ");
  }
  const precio = (p) => opcionDe(p).precio;
  const unidades = () => productos.reduce((t, p) => t + p.cantidad, 0);
  const subtotal = () => productos.reduce((t, p) => t + precio(p) * p.cantidad, 0);
  function recargo() {
    const { recargo: r, por } = LOCAL.paraLlevar;
    return modo === "llevar" && r ? r * (por === "producto" ? unidades() : 1) : 0;
  }
  const total = () => subtotal() + recargo();
  // "10 alitas con papas: 3 BBQ, 3 honey mustard, 3 maracuyá, 1 picante. $8.00"
  const renglon = (p) => `${p.cantidad > 1 ? p.cantidad + " x " : ""}${nombre(p)}${detalle(p) ? ": " + detalle(p) : ""}. ${dinero(precio(p) * p.cantidad)}`;
  function mensaje() {
    const lineas = [`Hola, ${LOCAL.nombre}. Quiero hacer este pedido:`, "", ...productos.map((p) => "• " + renglon(p)), ""];
    if (modo === "llevar") lineas.push(LOCAL.paraLlevar.recargo === null ? "Para llevar (recargo por confirmar)" : `Para llevar${recargo() ? ": +" + dinero(recargo()) : ""}`);
    else lineas.push("Para comer en el local");
    lineas.push(`Total: ${dinero(total())}`);
    return lineas.join("\n");
  }

  return {
    dinero, nombre, detalle, precio, unidades, total, recargo, mensaje, huella,
    get productos() { return productos; },
    get modo() { return modo; },
    set modo(m) { modo = m; cambio(); },
    alCambiar(f) { oyentes.push(f); },
    enlace: () => `https://wa.me/${LOCAL.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje())}`,
    agregar(nuevo) {
      const p = { cantidad: 1, ...nuevo }, igual = productos.find((x) => huella(x) === huella(p));
      if (!valido(p)) return false;
      if (igual) igual.cantidad += p.cantidad; else productos.push(p);
      cambio();
      return true;
    },
    poner(p, cantidad) { p.cantidad = cantidad; if (cantidad < 1) productos = productos.filter((x) => x !== p); cambio(); },
    devolver(p, lugar) { p.cantidad = 1; productos.splice(lugar, 0, p); cambio(); },
    vaciar() { productos = []; modo = null; cambio(); },
  };
})();

/* ---------- Foto chica de cada producto ---------- */
const fotosChicas = {};
function fotoSuelta(nombre) {
  return (fotosChicas[nombre] ||= new Promise((listo) => {
    const img = new Image();
    img.onload = () => listo(img);
    img.onerror = () => listo(null);
    img.src = "fotos/" + nombre;
  }));
}
function miniatura(p, turno) { // turno: promesa que hay que esperar antes de dibujar
  const l = document.createElement("canvas"), N = (l.width = l.height = 220), c = l.getContext("2d");
  l.setAttribute("aria-hidden", "true");
  const centrar = (img, w = N, x = N / 2, y = N / 2) => { const h = (w * img.height) / img.width; c.drawImage(img, x - w / 2, y - h / 2, w, h); };
  const dibujar = async () => {
    if (p.seccion === "hamburguesas") {
      const capas = MENU.hamburguesas.opciones.find((o) => o.id === p.opcion).capas.map((id) => CAPAS[id]);
      const fotos = await Promise.all(capas.map((k) => fotoSuelta(k.foto)));
      const alto = capas.reduce((t, k) => t + k.grosor, 0), w = Math.min(N * 0.94, (N * 0.8) / (alto + 0.1));
      let y = 0;
      capas.forEach((k, i) => {
        const f = fotos[i], aw = k.ancho * w;
        if (f) { const h = (aw * f.height * k.aplasta) / f.width; c.drawImage(f, (N - aw) / 2, N * 0.93 - (y - k.cuelga) * w - h, aw, h); }
        y += k.grosor;
      });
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
      const f = MENU[p.seccion].foto && (await fotoSuelta(MENU[p.seccion].foto));
      if (f) return centrar(f, Math.min(N, (N * f.width) / f.height));
      // Sin foto: un vaso de gaseosa sencillo, sin marca
      c.fillStyle = "#cf2a1e";
      c.beginPath(); c.moveTo(62, 66); c.lineTo(158, 66); c.lineTo(146, 204); c.lineTo(74, 204); c.fill();
      c.fillStyle = "#fff6df"; c.fillRect(65, 104, 90, 30);
      c.fillStyle = "#4a0d08"; c.fillRect(54, 54, 112, 14);
      c.strokeStyle = "#4a0d08"; c.lineWidth = 8; c.beginPath(); c.moveTo(112, 56); c.lineTo(124, 14); c.stroke();
    }
  };
  l.lista = turno ? turno.then(dibujar) : dibujar();
  return l;
}
