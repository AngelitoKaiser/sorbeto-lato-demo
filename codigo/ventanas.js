/* Menú completo, carrito y empaque */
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
  const menu = $(".ventana-menu"), carrito = $(".ventana-pedido"), botonPedido = $(".abrir-pedido"), globo = $(".abrir-pedido b");

  /* ---------- Abrir y cerrar ---------- */
  function abrir(v) {
    for (const otra of [menu, carrito]) if (otra !== v && otra.open) otra.close();
    if (!v.open) v.showModal();
    v.querySelector(".ventana-cuerpo").scrollTop = 0;
  }
  for (const v of [menu, carrito]) {
    v.addEventListener("click", (e) => { if (e.target === v) v.close(); }); // tocar afuera
    v.querySelector(".cerrar").onclick = () => v.close();
  }
  window.abrirMenu = () => abrir(menu);
  function abrirPedido() { verEmpaque(false); abrir(carrito); pintar(); traerFunda(); }
  $(".abrir-menu").onclick = abrirMenu;
  botonPedido.onclick = abrirPedido;
  $(".menu-pie").onclick = abrirPedido;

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
  window.agregarAlPedido = (producto, que, donde) => {
    if (!PEDIDO.agregar(producto)) return avisar("Ese producto ya no está disponible");
    volar(que, donde);
    avisar(`Agregado: ${PEDIDO.nombre(producto)}`);
  };

  /* ---------- Menú completo ---------- */
  const cuentas = [];
  // Las fotos se dibujan de a una, después de abrir: así el menú no se traba
  let turno = null;
  function porTurno(muestra) {
    const f = miniatura(muestra, turno || new Promise((r) => setTimeout(r, 300)));
    turno = f.lista.then(() => new Promise((r) => setTimeout(r, 30)));
    return f;
  }
  function renglon(seccion, o, alTocar, suma) {
    const b = crear("button", "plato"), n = crear("b", "cuenta");
    b.append(crear("span", "", o.nombre), crear("span", "plato-precio", dinero(o.precio)), n);
    n.setAttribute("aria-hidden", "true");
    b.setAttribute("aria-label", `${suma ? "Agregar" : "Elegir"} ${PEDIDO.nombre({ seccion, opcion: o.id })}, ${dinero(o.precio)}`);
    b.onclick = alTocar;
    cuentas.push(() => {
      const c = PEDIDO.productos.filter((p) => p.seccion === seccion && p.opcion === o.id).reduce((t, p) => t + p.cantidad, 0);
      n.classList.toggle("hay", c > 0);
      n.textContent = c || (suma ? "+" : "›");
    });
    return b;
  }
  function grupo(titulo, seccion, muestra, nota, alTocar) {
    const g = crear("section", "grupo"), cabeza = crear("div", "grupo-cabeza"), texto = crear("div");
    texto.append(crear("h3", "", titulo));
    if (nota) texto.append(crear("p", "nota", nota));
    cabeza.append(porTurno(muestra), texto);
    g.append(cabeza);
    MENU[seccion].opciones.forEach((o) => g.append(renglon(seccion, o, () => (alTocar ? alTocar(o) : PEDIDO.agregar({ seccion, opcion: o.id })), !alTocar)));
    return g;
  }
  // Gaseosas: cada una con su foto; al tocarla se agrega
  function gaseosas() {
    const g = crear("section", "grupo"), { nombre, opciones, sabores } = MENU.gaseosa;
    g.append(crear("h3", "", nombre));
    for (const o of opciones) {
      const fila = crear("div", "botellas"), precio = crear("p", "botellas-precio");
      precio.append(crear("span", "", o.nombre), crear("b", "", dinero(o.precio)));
      for (const s of sabores.filter((x) => x.activo)) {
        const p = { seccion: "gaseosa", opcion: o.id, sabor: s.nombre }, b = crear("button", "botella"), n = crear("b", "cuenta");
        n.setAttribute("aria-hidden", "true");
        b.setAttribute("aria-label", `Agregar ${PEDIDO.completo(p)}, ${dinero(o.precio)}`);
        b.append(porTurno(p), crear("span", "", s.nombre), n);
        b.onclick = () => PEDIDO.agregar(p);
        cuentas.push(() => {
          const c = PEDIDO.productos.find((x) => PEDIDO.huella(x) === PEDIDO.huella(p))?.cantidad || 0;
          n.classList.toggle("hay", c > 0);
          n.textContent = c || "+";
        });
        fila.append(b);
      }
      g.append(precio, fila);
    }
    return g;
  }
  const activos = (lista) => lista.filter((x) => x.activo).map((x) => x.nombre).join(", ");
  function armarMenu() {
    const cuerpo = $(".ventana-menu .ventana-cuerpo");
    const ir = (seccion, antes) => () => { menu.close(); irASeccion(seccion); antes(); };
    const sorbete = (clave) => grupo(MENU[clave].nombre, clave, { seccion: clave }, activos(MENU[clave].sabores), (o) => ir("sorbetes", () => elegirSorbete(clave, o.id))());
    if (COMBOS.lista.length) {
      const b = crear("button", "menu-martes"), estado = crear("span");
      b.append(crear("b", "", "Martes Loco"), estado);
      b.onclick = () => { menu.close(); irAMartes(); };
      cuentas.push(() => (estado.textContent = COMBOS.esHoy() ? "Hoy: ver los combos" : "Vuelve el martes"));
      cuerpo.append(b);
    }
    cuerpo.append(
      grupo("Hamburguesas", "hamburguesas", { seccion: "hamburguesas", opcion: "completa" }),
      grupo("Alitas", "alitas", { seccion: "alitas" }, `${MENU.alitas.nota}. Aderezos: ${activos(MENU.alitas.aderezos)}`, (o) => ir("alitas", () => elegirAlitas(o.id))()),
      ...["papiCarne", "papasBacon", "popCorn"].map((s) => grupo(MENU[s].nombre, s, { seccion: s })),
      sorbete("sorbetesSencillos"),
      sorbete("sorbetesEspeciales"),
      gaseosas(),
      crear("p", "nota demo-nota", "Demo: imágenes referenciales"),
    );
    pintar();
  }
  // Se arma la primera vez que se abre: la portada carga más liviana
  const armarUnaVez = () => { if (!cuentas.length) armarMenu(); };
  $(".abrir-menu").addEventListener("pointerdown", armarUnaVez);
  window.abrirMenu = () => { armarUnaVez(); abrir(menu); };
  $(".abrir-menu").onclick = window.abrirMenu;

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
        b.onclick = () => { cambiarCantidad(p, n()); enfocar(clave + signo); };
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
    $(".menu-pie").hidden = !hay;
    $(".menu-pie").textContent = `Ver pedido (${n}) · ${dinero(PEDIDO.total())}`;

    deshacer.hidden = !quitado;
    if (quitado) deshacer.querySelector("span").textContent = `Quitaste ${PEDIDO.completo(quitado.p)}`;
    if (carrito.open) pintarLista(); // cerrado no: dibujar las fotos trabaría el vuelo
    carrito.classList.toggle("vacio", !hay);
    document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === PEDIDO.modo));
    const { recargo, por } = LOCAL.paraLlevar, r = $(".recargo");
    r.hidden = PEDIDO.modo !== "llevar" || recargo === 0;
    r.textContent = recargo === null ? "Para llevar tiene un valor adicional, por confirmar" : `Para llevar: +${dinero(PEDIDO.recargo())}${por === "producto" ? ` (${dinero(recargo)} por producto)` : ""}`;
    $(".pedido-total b").textContent = dinero(PEDIDO.total());
    const tarde = PEDIDO.fueraDeDia();
    $(".solo-martes").hidden = !tarde;
    $(".empacar").setAttribute("aria-disabled", tarde || !PEDIDO.modo);
    $(".empacar").textContent = tarde ? "Quita el combo para seguir" : PEDIDO.modo ? "Empacar pedido" : "Elige: ¿aquí o para llevar?";
  }
  document.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => (PEDIDO.modo = b.dataset.modo)));
  $(".ir-menu").onclick = () => window.abrirMenu();
  carrito.addEventListener("close", () => { quitado = null; pintar(); });

  /* ---------- Empaque ---------- */
  const mesa = $(".mesa"), funda = $(".funda"), dentro = $(".dentro"), enviar = $(".enviar");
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
  async function empacar() {
    const falta = PEDIDO.fueraDeDia() ? ".solo-martes" : !PEDIDO.modo && ".modos";
    if (falta) {
      pintar();
      return void $(falta).animate([{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: sinMovimiento.matches ? 0 : 220 });
    }
    verEmpaque(true);
    const esta = vez, seguir = () => esta === vez;
    $(".ventana-pedido .ventana-cuerpo").scrollTop = 0;
    $(".boleta").textContent = PEDIDO.mensaje();
    enviar.href = PEDIDO.enlace();
    $(".sin-numero").hidden = !!LOCAL.whatsapp;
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
  $(".volver").onclick = () => verEmpaque(false);
  enviar.onclick = (e) => {
    if (PEDIDO.fueraDeDia()) { // se acabó el martes con el pedido ya empacado
      e.preventDefault();
      verEmpaque(false);
      return pintar();
    }
    $(".otro-pedido").hidden = false;
  };
  $(".otro-pedido").onclick = () => { PEDIDO.vaciar(); verEmpaque(false); };

  PEDIDO.alCambiar(pintar);
  pintar();
})();
