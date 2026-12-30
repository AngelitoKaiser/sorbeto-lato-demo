/* Carrito y empaque. El menú de tarjetas está en menu.js */
(() => {
  const $ = (s) => document.querySelector(s);
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };
  const { dinero } = PEDIDO;
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const carrito = $(".ventana-pedido"), botonPedido = $(".abrir-pedido"), globo = $(".abrir-pedido b");

  /* ---------- Abrir y cerrar ---------- */
  carrito.addEventListener("click", (e) => { if (e.target === carrito) carrito.close(); }); // tocar afuera
  carrito.querySelector(".cerrar").onclick = () => carrito.close();
  // aBebidas: baja directo a los extras
  window.abrirPedido = (aBebidas) => {
    verEmpaque(false);
    if (!carrito.open) carrito.showModal();
    armarExtras();
    pintar();
    traerFunda();
    $(".ventana-pedido .ventana-cuerpo").scrollTop = 0;
    if (aBebidas === true) extras.scrollIntoView({ block: "nearest" });
  };
  botonPedido.onclick = abrirPedido;

  /* ---------- Agregar: el producto vuela al carrito ---------- */
  // "que" es lo que vuela y "donde", el lugar de la pantalla de donde sale
  function volar(que, donde) {
    if (sinMovimiento.matches || !que) return;
    const d = botonPedido.getBoundingClientRect(), caja = crear("div", "volando");
    Object.assign(caja.style, { left: donde.left + "px", top: donde.top + "px", width: donde.width + "px", height: donde.height + "px" });
    caja.append(que);
    document.body.append(caja);
    const x = d.left + d.width / 2 - donde.left - donde.width / 2, y = d.top + d.height / 2 - donde.top - donde.height / 2;
    caja.animate([
      { transform: "none", easing: "cubic-bezier(.3,0,.6,1)" },
      { offset: 0.28, transform: `translate(${-x * 0.06}px,${-y * 0.07}px) scale(.82) rotate(-5deg)`, easing: "cubic-bezier(.5,0,.8,.5)" },
      { offset: 0.92, opacity: 1 },
      { transform: `translate(${x}px,${y}px) scale(.07) rotate(16deg)`, opacity: 0.4 },
    ], { duration: TIEMPOS.vuelo * 1000 }).onfinish = () => {
      caja.remove();
      botonPedido.animate([{ transform: "none" }, { transform: "scale(1.2)" }, { transform: "scale(.94)" }, { transform: "none" }], { duration: 320 });
    };
  }
  // ¿Alcanza para uno más, contando lo que ya está en el pedido? Si no, avisa
  window.alcanza = (producto) => {
    const f = STOCK.sinLugar(producto, PEDIDO.productos);
    if (f) avisar(STOCK.enPalabras(f));
    return !f;
  };
  window.agregarAlPedido = (producto, que, donde) => {
    if (!alcanza(producto)) return;
    if (!PEDIDO.agregar(producto)) return avisar("Ese producto ya no está disponible");
    volar(que, donde);
    avisar(`Agregado: ${PEDIDO.nombre(producto)}`);
  };

  /* ---------- Extras: las bebidas se eligen dentro del pedido ---------- */
  const cuentas = [], extras = $(".extras");
  function armarExtras() {
    if (cuentas.length) return;
    const { opciones, sabores } = MENU.gaseosa;
    for (const o of opciones) {
      const fila = crear("div", "botellas"), precio = crear("p", "botellas-precio");
      precio.append(crear("span", "", `${MENU.gaseosa.nombre} ${o.nombre.toLowerCase()}`), crear("b", "", dinero(o.precio)));
      for (const s of sabores.filter((x) => x.activo)) {
        const p = { seccion: "gaseosa", opcion: o.id, sabor: s.nombre }, b = crear("button", "botella"), n = crear("b", "cuenta");
        n.setAttribute("aria-hidden", "true");
        b.setAttribute("aria-label", `Agregar ${PEDIDO.completo(p)}, ${dinero(o.precio)}`);
        b.append(miniatura(p), crear("span", "", s.nombre), n);
        b.onclick = () => alcanza(p) && PEDIDO.agregar(p);
        cuentas.push(() => {
          const c = PEDIDO.productos.find((x) => PEDIDO.huella(x) === PEDIDO.huella(p))?.cantidad || 0;
          n.classList.toggle("hay", c > 0);
          n.textContent = c || "+";
          const hay = STOCK.hay(p);
          b.classList.toggle("acabado", !hay);
          b.setAttribute("aria-disabled", !hay);
          b.querySelector("span").textContent = hay ? s.nombre : "Se acabó";
        });
        fila.append(b);
      }
      extras.append(precio, fila);
    }
  }

  /* ---------- Carrito ---------- */
  const lista = $(".pedido-lista"), deshacer = $(".deshacer");
  let quitado = null, chicas = new Map();
  function cambiarCantidad(p, n) {
    if (n < 1) quitado = { p, lugar: PEDIDO.productos.indexOf(p) };
    else quitado = null;
    PEDIDO.poner(p, n);
  }
  deshacer.querySelector("button").onclick = () => { const q = quitado; quitado = null; PEDIDO.devolver(q.p, q.lugar); };

  function pintarLista() {
    const antes = chicas;
    chicas = new Map();
    lista.replaceChildren(...PEDIDO.productos.map((p) => {
      const li = crear("li"), texto = crear("div", "que"), pasos = crear("div", "pasos"), clave = PEDIDO.huella(p);
      const foto = antes.get(clave) || miniatura(p);
      chicas.set(clave, foto);
      texto.append(crear("p", "que-nombre", PEDIDO.nombre(p)));
      if (PEDIDO.detalle(p)) texto.append(crear("p", "nota", PEDIDO.detalle(p)));
      texto.append(crear("p", "que-precio", dinero(PEDIDO.precio(p) * p.cantidad)));
      const boton = (signo, etiqueta, n) => {
        const b = crear("button", "", signo);
        b.setAttribute("aria-label", `${etiqueta} ${PEDIDO.completo(p)}`);
        b.dataset.foco = clave + signo;
        b.onclick = () => { if (signo === "+" && !alcanza({ ...p, cantidad: 1 })) return; cambiarCantidad(p, n()); enfocar(clave + signo); };
        return b;
      };
      pasos.append(boton("−", "Quitar", () => p.cantidad - 1), crear("output", "", p.cantidad), boton("+", "Agregar", () => p.cantidad + 1));
      li.append(foto, texto, pasos);
      return li;
    }));
  }
  // La lista se vuelve a dibujar: el foco del teclado regresa a su botón
  function enfocar(clave) {
    const b = [...lista.querySelectorAll("button")].find((x) => x.dataset.foco === clave) || (quitado ? deshacer.querySelector("button") : null);
    b?.focus({ preventScroll: true });
  }

  function pintar() {
    const n = PEDIDO.unidades(), hay = n > 0;
    globo.textContent = n || "";
    globo.hidden = !hay;
    botonPedido.setAttribute("aria-label", hay ? `Pedido, ${n} ${n === 1 ? "producto" : "productos"}` : "Pedido vacío");
    cuentas.forEach((f) => f());

    deshacer.hidden = !quitado;
    if (quitado) deshacer.querySelector("span").textContent = `Quitaste ${PEDIDO.completo(quitado.p)}`;
    if (carrito.classList.contains("empacando")) { hacerTicket(); pintarEnvio(); if (!PEDIDO.salio) $(".guardado").hidden = $(".otro-pedido").hidden = true; }
    if (carrito.open) pintarLista(); // cerrado no: dibujar las fotos trabaría el vuelo
    carrito.classList.toggle("vacio", !hay);
    ultimo.hidden = !PEDIDO.ultimo;
    ultimo.textContent = `Ver mi último ticket (${PEDIDO.ultimo})`;
    document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === PEDIDO.modo));
    const { recargo, por } = LOCAL.paraLlevar, r = $(".recargo");
    r.hidden = PEDIDO.modo !== "llevar" || recargo === 0;
    r.textContent = recargo === null ? "Para llevar tiene un valor adicional, por confirmar" : `Para llevar: +${dinero(PEDIDO.recargo())}${por === "producto" ? ` (${dinero(recargo)} por producto)` : ""}`;
    $(".pedido-total b").textContent = dinero(PEDIDO.total());
    const tarde = PEDIDO.fueraDeDia();
    $(".solo-martes").hidden = !tarde;
    const faltan = STOCK.falta(PEDIDO.productos);
    $(".sin-stock").hidden = !faltan.length;
    $(".sin-stock").textContent = faltan.map(STOCK.enPalabras).join(". ") + ". Quítalo o baja la cantidad para seguir.";
    $(".empacar").setAttribute("aria-disabled", tarde || faltan.length > 0 || !PEDIDO.modo);
    $(".empacar").textContent = tarde ? "Quita el combo para seguir" : faltan.length ? "Cambia lo que se acabó" : PEDIDO.modo ? "Empacar pedido" : "Elige: ¿aquí o para llevar?";
  }
  document.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => (PEDIDO.modo = b.dataset.modo)));
  $(".ir-menu").onclick = () => { carrito.close(); irAMenu(); };
  carrito.addEventListener("close", () => {
    quitado = null;
    if (PEDIDO.salio) { verEmpaque(false); PEDIDO.terminar(); } else pintar();
  });
  const ultimo = $(".ultimo-ticket");
  ultimo.onclick = () => {
    PEDIDO.recuperar();
    verEmpaque(true);
    funda.classList.add("cerrada");
    carrito.classList.add("empacado");
    $("#pedido-titulo").textContent = "Tu último ticket";
    traerFunda(); hacerTicket(); pintarEnvio(); despedir();
  };

  /* ---------- Empaque ---------- */
  const mesa = $(".mesa"), funda = $(".funda"), dentro = $(".dentro"), enviar = $(".enviar"), guardar = $(".guardar"), imagen = $(".ticket-imagen");
  let vez = 0;
  // Funda de papel: se carga la primera vez que se abre el pedido
  let fundaLista = null;
  const traerFunda = () => (fundaLista ||= Promise.all(["abierta", "frente", "cerrada"].map(async (n) => {
    const foto = await fotoSuelta(`funda-${n}.webp`), l = $(".funda-" + n);
    if (!foto) return;
    l.width = foto.width; l.height = foto.height;
    l.getContext("2d").drawImage(foto, 0, 0);
  })));
  function verEmpaque(si) {
    vez++;
    carrito.classList.toggle("empacando", si);
    carrito.classList.remove("empacado");
    dentro.replaceChildren();
    funda.classList.remove("cerrada");
    $("#pedido-titulo").textContent = si ? "Empacando tu pedido" : "Tu pedido";
  }
  // El mensaje cambia con la forma de pago; sin elegirla no se envía
  const faltaPago = () => PEDIDO.formas.length > 0 && !PEDIDO.pago;
  function pintarEnvio() {
    const listo = !!archivo && !faltaPago();
    for (const b of [enviar, guardar]) b.setAttribute("aria-disabled", !listo);
    enviar.textContent = faltaPago() ? "Elige cómo vas a pagar" : "Enviar ticket por WhatsApp";
    guardar.textContent = PEDIDO.chat() ? "Guardar ticket y abrir el chat" : "Guardar ticket";
    // Si el celular no sabe compartir imágenes, queda solo guardarla
    enviar.hidden = !faltaPago() && !!archivo && !comparte;
    guardar.hidden = faltaPago();
    guardar.classList.toggle("segundo", !enviar.hidden);
    $(".como-enviar").hidden = faltaPago();
    $(".como-enviar").textContent = enviar.hidden ? "Guarda la imagen y adjúntala en el chat del local." : `Elige WhatsApp y luego el chat del local.${PEDIDO.chat() ? " Si no te sale el chat, usa el botón de abajo y adjunta la imagen." : ""}`;
  }
  // El ticket se dibuja antes de tocar el botón: compartir tiene que ser inmediato
  let archivo = null, comparte = false, dibujo = 0, direccion = "", pintado = "";
  async function hacerTicket() {
    const t = PEDIDO.ticket(), este = t.numero;
    if (este === pintado) return;
    pintado = este;
    archivo = null;
    const mio = ++dibujo, f = await TICKET.archivo(t);
    if (mio !== dibujo) return;
    archivo = f;
    try { comparte = !!navigator.canShare?.({ files: [f] }); } catch { comparte = false; }
    URL.revokeObjectURL(direccion);
    imagen.src = direccion = URL.createObjectURL(f);
    imagen.alt = `Ticket ${t.numero}. ${PEDIDO.resumen()}`;
    pintarEnvio();
  }
  function sacudir(que) {
    $(que).animate([{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: sinMovimiento.matches ? 0 : 220 });
  }
  async function empacar() {
    const falta = PEDIDO.fueraDeDia() ? ".solo-martes" : STOCK.falta(PEDIDO.productos).length ? ".sin-stock" : !PEDIDO.modo && ".modos";
    if (falta) {
      pintar();
      return sacudir(falta);
    }
    verEmpaque(true);
    const esta = vez, seguir = () => esta === vez;
    $(".ventana-pedido .ventana-cuerpo").scrollTop = 0;
    hacerTicket();
    pintarEnvio();
    $(".guardado").hidden = true;
    $(".otro-pedido").hidden = true;
    if (!sinMovimiento.matches) {
      // Uno por unidad, hasta 9: más no se alcanzan a ver
      const unos = PEDIDO.productos.flatMap((p) => Array(Math.min(p.cantidad, 3)).fill(p)).slice(0, 9);
      const fotos = unos.map((p) => miniatura(p));
      await Promise.all([traerFunda(), ...fotos.map((f) => f.lista)]);
      if (!seguir()) return;
      const alto = mesa.clientHeight, T = TIEMPOS.empacarCada * 1000;
      const caidas = fotos.map((f, i) => {
        const x = ((i * 37) % 60) - 30, g = ((i * 53) % 50) - 25;
        dentro.append(f);
        setTimeout(() => seguir() && funda.animate([{ transform: "none" }, { transform: "scale(1.04,.95)" }, { transform: "scale(.99,1.02)" }, { transform: "none" }], { duration: 230 }), i * T + 400);
        return f.animate([
          { transform: `translate(${x}px,${-alto}px) rotate(${g}deg)`, easing: "cubic-bezier(.45,0,.9,.6)" },
          { transform: `translate(${x * 0.6}px,0) rotate(${g * 0.4}deg) scale(.86)` },
        ], { duration: 430, delay: i * T, fill: "both" }).finished;
      });
      await Promise.all(caidas).catch(() => {});
      if (!seguir()) return;
      funda.classList.add("cerrada");
      await funda.animate([{ transform: "none" }, { transform: "scale(1.07,.9)" }, { transform: "translateY(-20px) scale(.97,1.05) rotate(-2deg)" }, { transform: "translateY(0) scale(1.04,.96) rotate(1deg)" }, { transform: "none" }], { duration: 620, easing: "ease-in-out" }).finished.catch(() => {});
      if (!seguir()) return;
    } else funda.classList.add("cerrada");
    carrito.classList.add("empacado");
    $("#pedido-titulo").textContent = "Listo para enviar";
    enviar.focus({ preventScroll: true });
  }
  $(".empacar").onclick = empacar;
  $(".volver").onclick = () => { PEDIDO.reabrir(); verEmpaque(false); pintar(); };
  function sePuede() {
    // Se acabó el martes, o algo del pedido, con todo ya empacado. Si el ticket
    // ya salió no se revisa: puede que el local lo aceptara y por eso bajó
    if (!PEDIDO.salio && (PEDIDO.fueraDeDia() || STOCK.falta(PEDIDO.productos).length)) {
      verEmpaque(false);
      pintar();
      return false;
    }
    if (faltaPago()) {
      $(".pago").scrollIntoView({ block: "nearest" });
      sacudir(".formas");
      return false;
    }
    return !!archivo;
  }
  enviar.onclick = async () => {
    if (!sePuede()) return;
    try {
      await navigator.share({ files: [archivo] });
      PEDIDO.marcarEnviado();
      despedir("Ticket enviado.");
    } catch (e) {
      if (e.name === "AbortError") return; // cerró el menú de compartir
      comparte = false;
      pintarEnvio();
    }
  };
  guardar.onclick = () => {
    if (!sePuede()) return;
    const a = crear("a"), chat = PEDIDO.chat();
    a.href = direccion;
    a.download = archivo.name;
    a.click();
    PEDIDO.marcarEnviado();
    if (chat) window.open(chat, "_blank", "noopener");
    despedir("Ticket guardado. Adjúntalo en el chat del local. Si no lo encuentras, mantén presionada la imagen de abajo.");
  };
  // El ticket ya salió: qué pasa con el pedido
  function despedir(texto) {
    $(".guardado").hidden = !texto;
    $(".guardado").textContent = `${texto} Al cerrar, tu pedido queda vacío y este ticket se puede volver a abrir.`;
    $(".otro-pedido").hidden = false;
  }
  $(".otro-pedido").onclick = () => { verEmpaque(false); if (PEDIDO.salio) PEDIDO.terminar(); else PEDIDO.vaciar(); };

  PEDIDO.alCambiar(pintar);
  STOCK.alCambiar(pintar);
  pintar();
})();
