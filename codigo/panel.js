/* PANEL: verificar el ticket que llega por WhatsApp.
   Lee el QR, recalcula con los precios del menú y compara con lo que llegó. */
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

  let aceptados = [], actual = null, foto = "";
  try { const g = JSON.parse(localStorage.getItem(LLAVE)); if (Array.isArray(g)) aceptados = g; } catch { /* se empieza de cero */ }
  const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(aceptados)); } catch { /* modo privado */ } };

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
    URL.revokeObjectURL(foto);
    const img = new Image();
    img.src = foto = URL.createObjectURL(archivo);
    try { await img.decode(); } catch { return esta === vez && problema("No se pudo abrir esa imagen. Descárgala otra vez del chat."); }
    if (esta !== vez) return;
    const texto = leerQR(img);
    if (!texto) return problema("No se pudo leer el código del ticket. Pide la imagen completa, sin recortar.");
    const p = CODIGO.leer(texto);
    if (p.error) return problema(ERRORES[p.error]);
    mostrar(p);
  }

  /* ---------- Revisar ---------- */
  const campo = $(".monto input");
  function mostrar(p) {
    $(".hecho").hidden = true;
    const subtotal = p.productos.reduce((t, x) => t + PEDIDO.precio(x) * x.cantidad, 0), { recargo: r, por } = LOCAL.paraLlevar;
    const unidades = p.productos.reduce((t, x) => t + x.cantidad, 0), recargo = p.modo === "llevar" && r ? r * (por === "producto" ? unidades : 1) : 0;
    actual = { ...p, debe: subtotal + recargo, recargo };
    problema("");
    campo.value = "";
    $(".revision img").src = foto;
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

    const avisos = [], antes = aceptados.find((a) => a.numero === p.numero);
    if (antes) avisos.push(["grave", `No lo prepares otra vez: este ticket ya se aceptó el ${fecha(antes.aceptado)}`]);
    if (Math.abs(p.total - actual.debe) > 0.004) avisos.push(["grave", `El ticket decía ${dinero(p.total)} y con el menú de hoy son ${dinero(actual.debe)}. Cambió un precio o alteraron el código.`]);
    if (p.productos.some((x) => x.seccion === "combo") && !esMartes(p.fecha) && !(typeof MARTES !== "undefined" && MARTES.probarHoy === true)) avisos.push(["grave", "Trae un combo de Martes Loco, pero no se pidió un martes."]);
    if (p.fecha > Date.now() + 6e5) avisos.push(["grave", "La hora del ticket está adelantada."]);
    else if (dia(p.fecha) !== dia(Date.now())) avisos.push(["", `No es de hoy: se hizo el ${fecha(p.fecha)}`]);
    if (p.modo === "llevar" && r === null) avisos.push(["", "El recargo para llevar está por confirmar: no está en el total."]);
    if (!antes) for (const f of STOCK.falta(p.productos)) avisos.push(["grave", `${f.quedan > 0 ? `${f.nombre}: quedan ${f.quedan} y pide ${f.pide}` : `Se acabó: ${f.nombre}`}${f.afecta.length ? ` (${[...new Set(f.afecta)].join(", ")})` : ""}. Avísale al cliente antes de aceptar.`]);
    $(".alertas").replaceChildren(...avisos.map(([c, t]) => crear("li", c, t)));
    actual.repetido = !!antes;
    juzgar();
    $(".revision").scrollIntoView({ block: "start" });
  }
  // "5", "5.00", "5,00" o "$5"
  const leerMonto = (t) => { const s = t.trim().replace(/^\$\s*/, "").replace(",", "."); return /^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(s) ? +s : null; };
  function juzgar() {
    const { debe, pago, repetido } = actual, caja = $(".veredicto"), llego = leerMonto(campo.value), resta = llego === null ? 0 : Math.round((debe - llego) * 100) / 100;
    let clase = "", titulo, detalle;
    if (repetido) [clase, titulo, detalle] = ["mal", "Ticket repetido", "Ya se había aceptado"];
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
    const { numero, debe, pago, llego, productos, modo } = actual;
    aceptados.unshift({ numero, total: debe, pago, llego, modo, que: productos.map((p) => `${p.cantidad} x ${PEDIDO.nombre(p)}`).join(", "), aceptado: Date.now(), bajo: STOCK.bajar(productos) });
    actual = null;
    guardar(); pintar(); contarHecho(aceptados[0]);
    $(".revision").hidden = true;
    $(".hecho").scrollIntoView({ block: "center" });
  };
  // Qué bajó del stock con el pedido recién aceptado
  function contarHecho(a) {
    const bajo = Object.entries(a.bajo), caja = $(".hecho"), quedo = bajo.map(([k]) => `${STOCK.cosa(k).nombre}: ${STOCK.quedan(k) ? `quedan ${STOCK.quedan(k)}` : "se acabó"}`);
    caja.hidden = false;
    caja.querySelector("span").textContent = `Pedido ${a.numero} aceptado. ${quedo.join(". ") || "No bajó stock: nada de esto se está contando"}.`;
    caja.querySelector("button").onclick = () => {
      aceptados = aceptados.filter((x) => x !== a);
      STOCK.devolver(a.bajo);
      caja.hidden = true;
      guardar(); pintar();
    };
  }

  /* ---------- Aceptados ---------- */
  function pintar() {
    $(".ninguno").hidden = aceptados.length > 0;
    $(".aceptados ul").replaceChildren(...aceptados.slice(0, 100).map((a) => {
      const li = crear("li"), que = crear("div");
      que.append(crear("b", "", a.numero), crear("span", "", a.que), crear("span", "", `${fecha(a.aceptado)} · ${a.modo === "llevar" ? "Para llevar" : "En el local"} · ${PAGOS[a.pago] || "Sin forma de pago"}`));
      li.append(que, crear("b", "", dinero(a.total)));
      return li;
    }));
  }
  pintar();

  /* ---------- Subir, pegar o arrastrar ---------- */
  const entrada = $(".subir input"), zona = $(".subir");
  entrada.onchange = () => { abrir(entrada.files[0]); entrada.value = ""; };
  addEventListener("paste", (e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); abrir(f); } });
  addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("encima"); });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget) zona.classList.remove("encima"); });
  addEventListener("drop", (e) => { e.preventDefault(); zona.classList.remove("encima"); abrir(e.dataTransfer.files[0]); });
})();
