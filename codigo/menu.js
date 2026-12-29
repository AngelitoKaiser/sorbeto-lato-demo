/* MENÚ DE TARJETAS: una sección de la página con sus pestañas */
(() => {
  const seccion = document.querySelector("#menu"), pestanas = seccion.querySelector(".pestanas"), tablero = seccion.querySelector(".tablero");
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };
  const { dinero } = PEDIDO;
  const claro = (hex) => [1, 3, 5].reduce((t, i, k) => t + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 130;
  const cuentas = [];
  const cuantos = (seccion, opcion, sabor) => PEDIDO.productos.filter((p) => p.seccion === seccion && (!opcion || p.opcion === opcion) && (!sabor || p.sabor === sabor)).reduce((t, p) => t + p.cantidad, 0);

  /* ---------- Fotos ---------- */
  // Las que se dibujan van de a una, para no trabar la pantalla
  let turno = Promise.resolve();
  function dibujada(p, lado) {
    const f = miniatura(p, turno, lado);
    turno = f.lista.then(() => { recortar(f); return new Promise((r) => setTimeout(r, 30)); });
    return f;
  }
  // Quita el aire de los bordes para que la hamburguesa llene la tarjeta
  function recortar(l) {
    if (!l.borde) return;
    const { x, y, w, h } = l.borde, copia = crear("canvas");
    copia.width = w; copia.height = h;
    copia.getContext("2d").drawImage(l, -x, -y);
    l.width = w; l.height = h;
    l.getContext("2d").drawImage(copia, 0, 0);
  }
  function suelta(nombre) {
    const img = crear("img");
    img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.draggable = false;
    img.src = "fotos/" + nombre;
    return img;
  }
  // Plato con la cantidad real de alitas, sobre sus papas
  const banadas = {};
  function plato(n) {
    const l = crear("canvas"), W = (l.width = 520), H = (l.height = 400), c = l.getContext("2d");
    const pintar = async () => {
      const [papas, ...alas] = await Promise.all(["papas-sueltas.webp", "alita-1.webp", "alita-2.webp", "alita-3.webp"].map(fotoSuelta));
      if (papas) { const w = W * 0.78; c.drawImage(papas, (W - w) / 2, 0, w, (w * papas.height) / papas.width); }
      const salsas = MENU.alitas.aderezos.filter((a) => a.activo), filas = Math.max(2, Math.round(Math.sqrt(n / 2.4)));
      const lado = W * Math.max(0.2, 0.4 - n * 0.011);
      for (let f = 0; f < filas; f++) {
        const en = Math.floor(n / filas) + (f >= filas - (n % filas) ? 1 : 0); // las de adelante llevan más
        for (let i = 0; i < en; i++) {
          const cual = (i + f) % 3, a = alas[cual], color = salsas[(i + f * 2) % salsas.length].color;
          if (!a) continue;
          const b = (banadas[cual + color] ||= banarAlita(a, color)), h = (lado * a.height) / a.width;
          const x = W / 2 + (i - (en - 1) / 2 + (n > 8 ? (f % 2 ? 0.2 : -0.2) : 0)) * Math.min(lado * 0.86, (W - lado * 1.3) / Math.max(1, en - 1)), y = H * 0.46 + ((H * 0.54 - lado * 0.5) * (f + 0.35)) / (filas - 0.35);
          c.save();
          c.translate(x, Math.min(y, H - h / 2 - 8)); c.rotate((((i * 17 + f * 29) % 44) - 22) * Math.PI / 180);
          c.shadowColor = "rgb(40 10 0 / .55)"; c.shadowBlur = 12; c.shadowOffsetY = 5;
          c.drawImage(b, -lado / 2, -h / 2, lado, h);
          c.restore();
        }
      }
    };
    l.lista = turno.then(pintar);
    turno = l.lista.then(() => new Promise((r) => setTimeout(r, 30)));
    return l;
  }

  /* ---------- Tarjetas ---------- */
  function sumar(p, foto) {
    // Lo que vuela al pedido es una copia de la foto
    const r = foto.getBoundingClientRect(), copia = foto.cloneNode(true);
    if (foto.tagName === "CANVAS") copia.getContext("2d").drawImage(foto, 0, 0);
    copia.style.objectFit = "contain";
    agregarAlPedido(p, copia, r);
  }
  const MAS = "M12 5v14M5 12h14", SIGUE = "m9 5 7 7-7 7";
  function redondo(trazo, cuenta) {
    const s = crear("span", "signo"), n = crear("b");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${trazo}"/></svg>`;
    s.append(n);
    cuentas.push(() => { const c = cuenta(); s.classList.toggle("hay", c > 0); n.textContent = c || ""; });
    return s;
  }
  function tarjeta({ nombre, foto, color, forma = "", nota }) {
    const t = crear("article", "tarjeta " + forma), marco = crear("div", "tarjeta-foto"), texto = crear("div", "tarjeta-texto");
    t.style.setProperty("--tarjeta", color);
    t.style.setProperty("--letra", claro(color) ? "#35130d" : "#fff3d6");
    marco.append(foto);
    texto.append(crear("h3", "", nombre));
    if (nota) texto.append(crear("p", "tarjeta-nota", nota));
    t.append(marco, texto);
    return { t, texto };
  }
  // Una sola opción: toda la tarjeta es el botón
  function boton(texto, etiqueta, precio, trazo, cuenta, alTocar) {
    const b = crear("button", "tocar");
    b.setAttribute("aria-label", etiqueta);
    b.append(crear("span", "tarjeta-precio", precio), redondo(trazo, cuenta));
    b.onclick = alTocar;
    texto.append(b);
    return b;
  }
  // Tamaños con su precio; tocar uno lo agrega
  function tallas(seccion, sabor, foto) {
    const fila = crear("div", "tallas");
    for (const o of MENU[seccion].opciones) {
      const p = { seccion, opcion: o.id, ...(sabor && { sabor }) }, b = crear("button"), n = crear("i");
      b.append(crear("span", "", o.nombre), crear("b", "", dinero(o.precio)), n);
      b.setAttribute("aria-label", `Agregar ${PEDIDO.completo(p)}, ${dinero(o.precio)}`);
      b.onclick = () => sumar(p, foto);
      cuentas.push(() => { const c = cuantos(seccion, o.id, sabor); n.textContent = c || ""; n.hidden = !c; });
      fila.append(b);
    }
    return fila;
  }
  const forma = (v, id) => (v.grande === id ? "grande" : v.ancha === id ? "ancha" : "");
  const poner = (v, id, lista) => (v.grande === id ? lista.unshift : lista.push).bind(lista);

  function armarOpciones(v, clave) { // hamburguesas y alitas: una tarjeta por opción
    const lista = [], alitas = clave === "alitas";
    MENU[clave].opciones.forEach((o, i) => {
      const f = forma(v, o.id), foto = alitas ? plato(parseInt(o.id, 10)) : dibujada({ seccion: clave, opcion: o.id }, f ? 640 : 400);
      const { t, texto } = tarjeta({ nombre: o.nombre, foto, forma: f, color: COLORES_TARJETA[(alitas ? [1, 2, 3, 1, 2, 1, 3][i % 7] : i + 1) % 4] });
      const p = { seccion: clave, opcion: o.id }, cuenta = () => cuantos(clave, o.id);
      if (alitas) boton(texto, `${PEDIDO.nombre(p)}, ${dinero(o.precio)}. Elegir aderezos`, dinero(o.precio), SIGUE, cuenta, () => { irASeccion("alitas"); elegirAlitas(o.id); });
      else boton(texto, `Agregar ${PEDIDO.nombre(p)}, ${dinero(o.precio)}`, dinero(o.precio), MAS, cuenta, () => sumar(p, foto));
      poner(v, o.id, lista)(t);
    });
    return lista;
  }
  function armarPapas(v) {
    return v.secciones.map((clave, i) => {
      const s = MENU[clave], foto = suelta(s.foto), { t, texto } = tarjeta({ nombre: s.nombre, foto, forma: forma(v, clave), color: COLORES_TARJETA[i % 4], nota: s.preciosDeEjemplo ? "Precios de ejemplo" : "" });
      texto.append(tallas(clave, null, foto));
      return t;
    });
  }
  let abierta = null; // tarjeta de sorbete con los tamaños a la vista
  function abrirTarjeta(t) {
    abierta?.classList.remove("abierta");
    abierta = t;
    t?.classList.add("abierta");
  }
  function armarSorbetes(clave) {
    const s = MENU[clave], desde = dinero(Math.min(...s.opciones.map((o) => o.precio)));
    return s.sabores.filter((x) => x.activo).map((x) => {
      const foto = x.foto ? suelta(x.foto) : dibujada({ seccion: clave, sabor: x.nombre }, 400), { t, texto } = tarjeta({ nombre: x.nombre, foto, color: x.fondo, forma: "vasito" });
      const b = boton(texto, `${x.nombre}, desde ${desde}. Elegir tamaño`, "Desde " + desde, MAS, () => cuantos(clave, null, x.nombre), () => {
        abrirTarjeta(t);
        t.querySelector(".tallas button").focus({ preventScroll: true });
      });
      b.setAttribute("aria-haspopup", "true");
      texto.append(tallas(clave, x.nombre, foto));
      return t;
    });
  }
  document.addEventListener("click", (e) => { if (abierta && !abierta.contains(e.target)) abrirTarjeta(null); });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !abierta) return;
    const b = abierta.querySelector(".tocar");
    abrirTarjeta(null);
    b.focus({ preventScroll: true });
  });

  function armar(v) {
    const hoja = crear("div", "tarjetas-hoja"), rejilla = (tarjetas, clase) => { const r = crear("div", "rejilla " + clase); r.append(...tarjetas); return r; };
    if (v.secciones[0].startsWith("sorbetes")) {
      for (const clave of v.secciones) hoja.append(crear("h3", "subtitulo", MENU[clave].nombre.replace(/^Sorbetes (.)/, (_, l) => l.toUpperCase())), rejilla(armarSorbetes(clave), "de-sabores"));
    } else if (v.secciones.length > 1) hoja.append(rejilla(armarPapas(v), "de-cuatro"));
    else {
      const clave = v.secciones[0];
      if (clave === "alitas") hoja.append(crear("p", "tablero-nota", `${MENU.alitas.nota}. Aderezos: ${MENU.alitas.aderezos.filter((a) => a.activo).map((a) => a.nombre).join(", ")}`));
      hoja.append(rejilla(armarOpciones(v, clave), clave === "alitas" ? "de-alitas" : "de-cuatro"));
    }
    return hoja;
  }

  /* ---------- Pestañas ---------- */
  const muestras = { hamburguesas: { seccion: "hamburguesas", opcion: "completa" }, alitas: { seccion: "alitas" } };
  const hojas = [], sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  let cual = 0, listo = false;
  const botones = VITRINA.map((v, i) => {
    const b = crear("button");
    b.append(crear("span", "", v.titulo));
    b.onclick = () => ver(i, true);
    pestanas.append(b);
    return b;
  });
  function ver(i, mover) {
    const antes = cual, v = VITRINA[i];
    cual = i;
    abrirTarjeta(null);
    seccion.style.setProperty("--fondo", v.fondo);
    seccion.style.setProperty("--tinta", v.tinta);
    botones.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    if (!listo) return;
    hojas[i] ||= armar(v);
    tablero.replaceChildren(hojas[i]);
    refrescar();
    if (!mover || antes === i || sinMovimiento.matches) return;
    const lado = i > antes ? 1 : -1;
    [...hojas[i].querySelectorAll(".tarjeta")].slice(0, 8).forEach((t, k) => t.animate([{ transform: `translateX(${lado * 46}px) rotate(${lado * 1.5}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, delay: k * 35, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
  }
  const refrescar = () => listo && cuentas.forEach((f) => f());
  PEDIDO.alCambiar(refrescar);
  // Las tarjetas se arman cuando el menú está cerca: la portada carga más liviana
  function preparar() {
    if (listo) return;
    listo = true;
    botones.forEach((b, i) => b.prepend(dibujada(muestras[VITRINA[i].secciones[0]] || { seccion: VITRINA[i].secciones[0] }, 220)));
    ver(cual);
  }
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); preparar(); } }, { rootMargin: "500px" }).observe(seccion);
  ver(0);
  seccion.querySelector(".ver-bebidas").onclick = () => abrirPedido(true);
  window.irAMenu = () => { preparar(); seccion.scrollIntoView(); };
})();
