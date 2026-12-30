/* PANEL: verificar el ticket que llega por WhatsApp y llevar el pedido.
   Lee el QR, recalcula con los precios del menú y compara con lo que llegó.
   Después el pedido pasa por: nuevo, pagado, preparando y entregado. */
(() => {
  const $ = (s) => document.querySelector(s);
  const { dinero } = PEDIDO, LLAVE = "sorbeto-aceptados";
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  };
  const enEcuador = (opciones) => new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", ...opciones });
  const fecha = (f) => enEcuador({ day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true }).format(f);
  const dia = (f) => enEcuador({ dateStyle: "short" }).format(f);
  const esMartes = (f) => new Intl.DateTimeFormat("en-US", { timeZone: "America/Guayaquil", weekday: "short" }).format(f) === "Tue";
  const PAGOS = { efectivo: "Efectivo", transferencia: "Transferencia", deuna: "DeUna" };

  const ESTADOS = [["nuevo", "Nuevos"], ["pagado", "Por preparar"], ["preparando", "Preparando"], ["entregado", "Entregados"]];
  let pedidos = [], actual = null;
  const fotos = new Map(); // la imagen de cada ticket, solo mientras la página está abierta
  function leer() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem(LLAVE)); } catch { return; } // sin memoria: se queda con lo que hay
    if (!Array.isArray(g)) return;
    // Los aceptados antes de que hubiera estados cuentan como entregados
    pedidos = g.filter((a) => a && typeof a.numero === "string").map((a) => (a.estado ? a : { ...a, estado: "entregado", desde: a.aceptado }));
  }
  const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(pedidos.slice(0, 400))); } catch { /* modo privado */ } };
  const buscar = (numero) => pedidos.find((a) => a.numero === numero);
  leer();

  /* ---------- Leer la imagen ---------- */
  // Prueba varios tamaños: WhatsApp achica y comprime
  function leerQR(img) {
    const l = crear("canvas"), c = l.getContext("2d", { willReadFrequently: true }), W = img.naturalWidth, H = img.naturalHeight;
    const partes = [[0, 1], [0.35, 0.65]]; // entera y solo la parte de abajo
    for (const ancho of [W, 1080, 1500, 760]) {
      const k = Math.min(ancho / W, Math.sqrt(12e6 / (W * H)));
      for (const [desde, alto] of partes) {
        l.width = Math.round(W * k); l.height = Math.round(H * alto * k);
        c.drawImage(img, 0, H * desde, W, H * alto, 0, 0, l.width, l.height);
        const r = jsQR(c.getImageData(0, 0, l.width, l.height).data, l.width, l.height, { inversionAttempts: "dontInvert" });
        if (r) return new TextDecoder().decode(new Uint8Array(r.binaryData));
      }
    }
    return null;
  }
  function problema(texto) {
    $(".problema").hidden = !texto;
    $(".problema").textContent = texto || "";
    $(".revision").hidden = !!texto;
  }
  const ERRORES = {
    ajeno: "Ese código no es de un ticket del local.",
    roto: "El código del ticket está dañado. Pide que lo envíen otra vez.",
    menu: "El ticket trae algo que ya no está en el menú, o el código fue alterado. Confirma el pedido con el cliente.",
  };
  let vez = 0;
  async function abrir(archivo) {
    if (!archivo) return;
    const esta = ++vez;
    actual = null;
    if (!archivo.type.startsWith("image/")) return problema("Eso no es una imagen. Sube el ticket que llegó por WhatsApp.");
    const img = new Image(), foto = (img.src = URL.createObjectURL(archivo));
    try { await img.decode(); } catch { return esta === vez && problema("No se pudo abrir esa imagen. Descárgala otra vez del chat."); }
    if (esta !== vez) return;
    const texto = leerQR(img);
    if (!texto) return problema("No se pudo leer el código del ticket. Pide la imagen completa, sin recortar.");
    const p = CODIGO.leer(texto);
    if (p.error) return problema(ERRORES[p.error]);
    leer();
    const antes = buscar(p.numero);
    if (antes?.estado === "nuevo" && antes.codigo !== texto) return problema(`En Nuevos ya hay otro ticket con el número ${p.numero} y dice otra cosa. Confirma el pedido con el cliente.`);
    fotos.set(p.numero, foto);
    if (!antes) {
      const ahora = Date.now();
      pedidos.unshift({ numero: p.numero, codigo: texto, estado: "nuevo", desde: ahora, llegada: ahora, pago: p.pago, modo: p.modo, total: cuentas(p).debe, lineas: lineas(p.productos) });
      guardar(); pintar();
    }
    elegir(antes && antes.estado !== "nuevo" ? antes.estado : "nuevo");
    mostrar(p);
  }

  /* ---------- Revisar ---------- */
  const campo = $(".monto input");
  const lineas = (productos) => productos.map((x) => ({ n: x.cantidad, nombre: PEDIDO.nombre(x), detalle: PEDIDO.detalle(x) || "" }));
  function cuentas(p) {
    const subtotal = p.productos.reduce((t, x) => t + PEDIDO.precio(x) * x.cantidad, 0), { recargo: r, por } = LOCAL.paraLlevar;
    const unidades = p.productos.reduce((t, x) => t + x.cantidad, 0), recargo = p.modo === "llevar" && r ? r * (por === "producto" ? unidades : 1) : 0;
    return { debe: subtotal + recargo, recargo };
  }
  function mostrar(p) {
    $(".hecho").hidden = true;
    const { recargo: r } = LOCAL.paraLlevar, { debe, recargo } = cuentas(p), foto = fotos.get(p.numero);
    actual = { ...p, debe, recargo };
    problema("");
    campo.value = "";
    $(".revision figure").hidden = !foto;
    if (foto) $(".revision img").src = foto;
    $(".original h3 span").textContent = p.numero;
    $(".cuando").textContent = fecha(p.fecha);
    $(".cosas").replaceChildren(...p.productos.map((x) => {
      const li = crear("li"), que = crear("div");
      que.append(crear("b", "", PEDIDO.nombre(x)));
      if (PEDIDO.detalle(x)) que.append(crear("span", "", PEDIDO.detalle(x)));
      li.append(crear("i", "", x.cantidad), que, crear("b", "", dinero(PEDIDO.precio(x) * x.cantidad)));
      return li;
    }));
    const filas = [[p.modo === "llevar" ? "Para llevar" : "Come en el local", p.modo === "llevar" ? (r === null ? "Falta sumar el recargo" : dinero(recargo)) : ""], ["Forma de pago", PAGOS[p.pago] || "No eligió"], ["Total", dinero(actual.debe)]];
    $(".original dl").replaceChildren(...filas.flatMap(([a, b]) => [crear("dt", "", a), crear("dd", "", b)]));
    $(".llego").hidden = p.pago === "efectivo";

    const avisos = [], antes = pedidos.find((a) => a.numero === p.numero && a.estado !== "nuevo");
    if (antes) avisos.push(["grave", antes.estado === "anulado" ? `Este ticket se anuló (${fecha(antes.desde)}). Pide al cliente que haga uno nuevo.`
      : `No lo prepares otra vez: este ticket ya se aceptó el ${fecha(antes.aceptado)} y está en “${ESTADOS.find(([id]) => id === antes.estado)[1]}”.`]);
    if (Math.abs(p.total - actual.debe) > 0.004) avisos.push(["grave", `El ticket decía ${dinero(p.total)} y con el menú de hoy son ${dinero(actual.debe)}. Cambió un precio o alteraron el código.`]);
    if (p.productos.some((x) => x.seccion === "combo") && !esMartes(p.fecha) && !(typeof MARTES !== "undefined" && MARTES.probarHoy === true)) avisos.push(["grave", "Trae un combo de Martes Loco, pero no se pidió un martes."]);
    if (p.fecha > Date.now() + 6e5) avisos.push(["grave", "La hora del ticket está adelantada."]);
    else if (dia(p.fecha) !== dia(Date.now())) avisos.push(["", `No es de hoy: se hizo el ${fecha(p.fecha)}`]);
    if (p.modo === "llevar" && r === null) avisos.push(["", "El recargo para llevar está por confirmar: no está en el total."]);
    if (!antes) for (const f of STOCK.falta(p.productos)) avisos.push(["grave", `${f.quedan > 0 ? `${f.nombre}: quedan ${f.quedan} y pide ${f.pide}` : `Se acabó: ${f.nombre}`}${f.afecta.length ? ` (${[...new Set(f.afecta)].join(", ")})` : ""}. Avísale al cliente antes de aceptar.`]);
    $(".alertas").replaceChildren(...avisos.map(([c, t]) => crear("li", c, t)));
    actual.repetido = antes?.estado;
    $(".despues").textContent = antes ? "Cerrar" : "Dejarlo en Nuevos";
    juzgar();
    $(".revision").scrollIntoView({ block: "start" });
  }
  // "5", "5.00", "5,00" o "$5"
  const leerMonto = (t) => { const s = t.trim().replace(/^\$\s*/, "").replace(",", "."); return /^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(s) ? +s : null; };
  function juzgar() {
    const { debe, pago, repetido } = actual, caja = $(".veredicto"), llego = leerMonto(campo.value), resta = llego === null ? 0 : Math.round((debe - llego) * 100) / 100;
    let clase = "", titulo, detalle;
    if (repetido) [clase, titulo, detalle] = ["mal", repetido === "anulado" ? "Ticket anulado" : "Ticket repetido", repetido === "anulado" ? "Ya no vale" : "Ya se había aceptado"];
    else if (pago === "efectivo") [clase, titulo, detalle] = ["bien", `Cobra ${dinero(debe)}`, "Paga en efectivo"];
    else if (!campo.value.trim()) [titulo, detalle] = [`Debe haber llegado ${dinero(debe)}`, "Escribe cuánto llegó para comparar"];
    else if (llego === null) [titulo, detalle] = ["Escribe solo el monto", "Por ejemplo: 5.00"];
    else if (resta > 0) [clase, titulo, detalle] = ["mal", `Faltan ${dinero(resta)}`, `El pedido vale ${dinero(debe)} y llegaron ${dinero(llego)}`];
    else if (resta < 0) [clase, titulo, detalle] = ["ojo", `Llegaron ${dinero(-resta)} de más`, `El pedido vale ${dinero(debe)} y llegaron ${dinero(llego)}`];
    else [clase, titulo, detalle] = ["bien", "Coincide", `El pedido vale ${dinero(debe)} y eso llegó`];
    caja.className = "veredicto " + clase;
    caja.querySelector("b").textContent = titulo;
    caja.querySelector("span").textContent = detalle;
    actual.llego = pago === "efectivo" ? null : llego;
    $(".aceptar").disabled = !(clase === "bien" || clase === "ojo");
  }
  campo.oninput = () => actual && juzgar();
  $(".aceptar").onclick = () => {
    if (!actual) return;
    leer();
    const { numero, debe, llego, productos } = actual, a = buscar(numero);
    if (!a || a.estado !== "nuevo") return a && mostrar(actual); // se aceptó en otra pestaña
    const antes = { ...a }, bajo = STOCK.bajar(productos), ahora = Date.now();
    Object.assign(a, { estado: "pagado", total: debe, llego, bajo, lineas: lineas(productos), aceptado: ahora, desde: ahora });
    cerrar();
    elegir("pagado");
    const quedo = Object.keys(bajo).filter((k) => STOCK.quedan(k) <= 3).map((k) => `${STOCK.cosa(k).nombre}: ${STOCK.quedan(k) ? `quedan ${STOCK.quedan(k)}` : "se acabó"}`);
    hecho(`Pedido ${numero} aceptado. ${quedo.join(". ") || (Object.keys(bajo).length ? "El stock ya bajó" : "No bajó stock: nada de esto se está contando")}.`, antes, () => STOCK.devolver(bajo));
    $(".tablero").scrollIntoView({ block: "start" });
  };
  function cerrar() { actual = null; $(".revision").hidden = true; }
  $(".despues").onclick = () => { cerrar(); $(".tablero").scrollIntoView({ block: "start" }); };

  /* ---------- Tablero ---------- */
  // Guarda, avisa y deja deshacer: "antes" es el pedido como estaba
  function hecho(texto, antes, alDeshacer) {
    guardar(); pintar();
    const caja = $(".hecho");
    caja.hidden = false;
    caja.querySelector("span").textContent = texto;
    caja.querySelector("button").onclick = () => {
      leer();
      const i = pedidos.findIndex((x) => x.numero === antes.numero), volver = { ...antes, ...alDeshacer?.() };
      if (i < 0) pedidos.unshift(volver); else pedidos[i] = volver;
      caja.hidden = true;
      elegir(volver.estado);
      guardar(); pintar();
    };
  }
  // Cambia un pedido, si nadie lo movió antes en otra pestaña
  function mover(numero, desde, cambiar) {
    leer();
    const a = buscar(numero);
    if (!a || a.estado !== desde) return pintar();
    if (actual?.numero === numero) cerrar();
    cambiar(a, { ...a });
  }
  const pasar = (a, estado) => Object.assign(a, { estado, desde: Date.now() });
  const PASOS = {
    nuevo: (a) => [a.pago === "efectivo" ? "Revisar" : "Revisar el pago", () => {
      const p = CODIGO.leer(a.codigo);
      if (p.error) { problema(ERRORES[p.error]); $(".problema").scrollIntoView({ block: "center" }); } else mostrar(p);
    }],
    pagado: (a) => ["Empezar a preparar", () => mover(a.numero, "pagado", (x, antes) => { pasar(x, "preparando"); hecho(`Pedido ${x.numero} en preparación.`, antes); })],
    preparando: (a) => [a.pago === "efectivo" ? `Cobré ${dinero(a.total)} y entregué` : "Entregar", () => mover(a.numero, "preparando", (x, antes) => { pasar(x, "entregado"); hecho(`Pedido ${x.numero} entregado.`, antes); })],
  };
  function quitar(a) {
    mover(a.numero, a.estado, (x, antes) => {
      if (x.estado === "nuevo") {
        pedidos = pedidos.filter((y) => y !== x);
        return hecho(`Pedido ${x.numero} descartado.`, antes);
      }
      // Si ya se estaba preparando, los ingredientes se gastaron
      const vuelve = x.estado === "pagado" && Object.keys(x.bajo || {}).length > 0;
      if (vuelve) STOCK.devolver(x.bajo);
      pasar(x, "anulado");
      hecho([`Pedido ${x.numero} anulado.`, x.pago !== "efectivo" && `Devuélvele ${dinero(x.llego ?? x.total)} al cliente.`, vuelve ? "Su stock volvió." : antes.estado === "preparando" && "El stock no vuelve, porque ya se estaba preparando."].filter(Boolean).join(" "), antes,
        () => { if (vuelve) { const p = CODIGO.leer(antes.codigo); return p.error ? {} : { bajo: STOCK.bajar(p.productos) }; } });
    });
  }
  const hace = (t) => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? "Recién" : m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : fecha(t); };
  function ficha(a) {
    const li = crear("li", "ficha"), cabeza = crear("div", "ficha-cabeza"), final = a.estado === "entregado" || a.estado === "anulado";
    const tiempo = crear("time", "", final ? fecha(a.desde) : hace(a.desde));
    cabeza.append(crear("b", "", a.numero), tiempo);
    li.append(cabeza);
    if (final) {
      li.append(crear("p", "ficha-que", a.que || a.lineas.map((x) => `${x.n} x ${x.nombre}`).join(", ")));
      li.append(crear("p", "ficha-pie", `${a.estado === "anulado" ? "Anulado" : dinero(a.total)} · ${PAGOS[a.pago] || "Sin forma de pago"}`));
      li.classList.toggle("anulada", a.estado === "anulado");
      return li;
    }
    li.dataset.desde = a.desde;
    const datos = crear("p", "ficha-datos"), lista = crear("ul");
    datos.append(crear("span", "", a.modo === "llevar" ? "Para llevar" : "Come en el local"));
    datos.append(crear("span", a.pago === "efectivo" ? "cobra" : a.estado === "nuevo" ? "" : "pagado", a.pago === "efectivo" ? `Cobra ${dinero(a.total)}` : `${a.estado === "nuevo" ? PAGOS[a.pago] || "Sin forma de pago" : "Pagado"} ${dinero(a.total)}`));
    lista.append(...a.lineas.map((x) => {
      const l = crear("li"), que = crear("div");
      que.append(crear("b", "", x.nombre));
      if (x.detalle) que.append(crear("span", "", x.detalle));
      l.append(crear("i", "", x.n), que);
      return l;
    }));
    const [texto, alTocar] = PASOS[a.estado](a), sigue = crear("button", "sigue", texto), no = crear("button", "no-va", a.estado === "nuevo" ? "Descartar" : "Anular");
    sigue.type = no.type = "button";
    sigue.setAttribute("aria-label", `${texto}, pedido ${a.numero}`);
    no.setAttribute("aria-label", `${no.textContent} el pedido ${a.numero}`);
    sigue.onclick = alTocar;
    no.onclick = () => { // pide un segundo toque
      if (no.classList.contains("seguro")) return quitar(a);
      no.classList.add("seguro"); no.textContent = "¿Seguro?";
      no.setAttribute("aria-label", `¿Seguro? Toca otra vez para quitar el pedido ${a.numero}`);
      setTimeout(() => { if (no.isConnected) { no.classList.remove("seguro"); no.textContent = a.estado === "nuevo" ? "Descartar" : "Anular"; no.setAttribute("aria-label", `${no.textContent} el pedido ${a.numero}`); } }, 4000);
    };
    const botones = crear("div", "ficha-botones");
    botones.append(sigue, no);
    li.append(datos, lista, botones);
    return li;
  }
  const VACIO = { nuevo: "Sube un ticket y aparece aquí.", pagado: "Aquí esperan los pedidos aceptados.", preparando: "Nada en la cocina.", entregado: "Todavía no hay entregados." };
  const columnas = Object.fromEntries(ESTADOS.map(([id, nombre]) => {
    const boton = crear("button"), cuantos = crear("b", "", 0), columna = crear("section", "columna"), titulo = crear("h3", "", nombre), nota = crear("p", "columna-nota"), lista = crear("ul");
    boton.type = "button";
    boton.append(cuantos, crear("span", "", nombre));
    boton.onclick = () => elegir(id);
    columna.dataset.estado = id;
    columna.setAttribute("aria-label", nombre);
    columna.append(titulo, nota, lista);
    $(".estados").append(boton);
    $(".columnas").append(columna);
    return [id, { boton, cuantos, columna, nota, lista }];
  }));
  // En el celular se ve un estado a la vez; en pantalla ancha, los cuatro
  function elegir(id) {
    if (id === "anulado") id = "entregado";
    for (const [k, c] of Object.entries(columnas)) { c.boton.setAttribute("aria-pressed", k === id); c.columna.classList.toggle("elegida", k === id); }
  }
  function pintar() {
    const hoy = dia(Date.now()), en = (id) => pedidos.filter((a) => a.estado === id);
    for (const [id, c] of Object.entries(columnas)) {
      const fin = id === "entregado", lista = fin ? pedidos.filter((a) => a.estado === "anulado" || a.estado === id).sort((a, b) => b.desde - a.desde).slice(0, 100) : en(id).sort((a, b) => a.desde - b.desde);
      const deHoy = en("entregado").filter((a) => dia(a.desde) === hoy);
      c.cuantos.textContent = fin ? deHoy.length : lista.length;
      c.nota.textContent = !lista.length ? VACIO[id] : fin ? `Hoy: ${deHoy.length} ${deHoy.length === 1 ? "pedido" : "pedidos"}, ${dinero(deHoy.reduce((t, a) => t + a.total, 0))}` : "";
      c.lista.replaceChildren(...lista.map(ficha));
    }
    const faltan = en("nuevo").length + en("pagado").length, globo = $("[data-vista=pedidos] b");
    globo.hidden = !faltan; globo.textContent = faltan;
    globo.setAttribute("aria-label", `${faltan} por atender`);
  }
  elegir(ESTADOS.find(([id]) => id !== "entregado" && pedidos.some((a) => a.estado === id))?.[0] || "nuevo");
  pintar();
  setInterval(() => document.querySelectorAll(".ficha[data-desde]").forEach((li) => (li.querySelector("time").textContent = hace(+li.dataset.desde))), 20000);
  addEventListener("storage", (e) => { if (e.key === LLAVE || e.key === null) { if (e.key === null) pedidos = []; leer(); pintar(); } });

  /* ---------- Subir, pegar o arrastrar ---------- */
  const entrada = $(".subir input"), zona = $(".subir");
  entrada.onchange = () => { abrir(entrada.files[0]); entrada.value = ""; };
  addEventListener("paste", (e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); abrir(f); } });
  addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("encima"); });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget) zona.classList.remove("encima"); });
  addEventListener("drop", (e) => { e.preventDefault(); zona.classList.remove("encima"); abrir(e.dataTransfer.files[0]); });
})();
