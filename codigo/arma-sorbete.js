/* ARMA TU SORBETE
   Al cambiar de sabor el vaso nuevo entra de lado, el anterior sale, y el
   color sube desde abajo. Todo sigue al dedo. Los ingredientes flotan a
   distinta profundidad. Un sabor sin foto usa el vaso pintado por código. */
(() => {
  const $ = (s) => seccion.querySelector(s);
  const seccion = document.querySelector(".sorber");
  const escena = $(".sorber-escena"), subida = $(".subida"), lienzo = $(".sorber-lienzo"), g = lienzo.getContext("2d"), panel = $(".sorber-panel");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const dinero = (n) => "$" + n.toFixed(2);

  /* ---------- Colores ---------- */
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mezclar = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const aHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  const TIPOS = [
    { menu: MENU.sorbetesSencillos, titulo: "Sencillos", uno: "Sencillo" },
    { menu: MENU.sorbetesEspeciales, titulo: "Especiales", uno: "Especial" },
  ];
  const sabores = TIPOS.flatMap((tipo) => tipo.menu.sabores.filter((s) => s.activo).map((s) => {
    const f = rgb(s.fondo), luz = f[0] * 0.299 + f[1] * 0.587 + f[2] * 0.114;
    const oscura = aHex(mezclar(f, [38, 12, 4], 0.86)), clara = "#fff6df";
    return { ...s, tipo, pared: s.fondo, piso: aHex(mezclar(f, [255, 255, 255], 0.13)), suave: aHex(mezclar(f, [255, 255, 255], luz > 120 ? 0.42 : 0.2)), tinta: luz > 120 ? oscura : clara, claro: luz > 120 ? clara : oscura };
  }));
  const N = sabores.length, mod = (i) => ((i % N) + N) % N;

  /* ---------- Estado ---------- */
  // "actual" se ve; "otro" es el que está entrando, y "avance" va de 0 a 1
  let actual = Math.max(0, sabores.findIndex((s) => s.nombre === "Fresa")), otro = null, sentido = 1, avance = 0, siguiente = null;
  let tamano = "12oz", escrito = -1, tipoVisto = null;
  const TALLA = { "7oz": 0.74, "12oz": 0.87, "16oz": 1 };
  const elegido = () => (siguiente ?? (otro !== null && meta === 1 ? otro : actual));
  const opcionDe = (s) => s.tipo.menu.opciones.find((o) => o.id === tamano);

  /* ---------- Escenas: solo hacen falta dos, la que está y la que entra ---------- */
  const crear = (clase, padre, etiqueta = "div") => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    padre.append(el);
    return el;
  };
  // Dónde flota cada ingrediente. x: fracción del ancho; y: del alto libre;
  // cerca: lo que está más adelante se mueve más
  const LUGARES = [
    { x: 0.89, y: 0.60, ancho: 0.21, cerca: 1.5, giro: 12 },
    { x: 0.10, y: 0.80, ancho: 0.18, cerca: 1.35, giro: -14 },
    { x: 0.86, y: 0.27, ancho: 0.16, cerca: 1.15, giro: 24 },
    { x: 0.13, y: 0.13, ancho: 0.11, cerca: 0.75, giro: -30, clase: " atras lejos" },
    { x: 0.70, y: 0.93, ancho: 0.12, cerca: 0.85, giro: 40, clase: " atras lejos" },
  ];
  const cuartos = [0, 1].map(() => {
    const titulo = crear("titulo", escena);
    return { titulo, lineas: [crear("", titulo, "span"), crear("", titulo, "span")], sabor: -1,
      piezas: LUGARES.map((l, i) => {
        const caja = crear("pieza" + (l.clase || ""), escena), img = crear("", caja, "img");
        img.alt = "";
        img.draggable = false;
        img.style.setProperty("--t", TIEMPOS.flotar * (0.8 + i * 0.13) + "s");
        img.style.animationDelay = -i * 1.7 + "s";
        img.onload = () => (caja.hidden = false);
        img.onerror = () => (caja.hidden = true);
        caja.hidden = true;
        return { ...l, caja, img };
      }) };
  });

  function vestir(c, i) {
    if (c.sabor === i) return;
    c.sabor = i;
    const s = sabores[i], de = s.ingredientes || [];
    c.titulo.style.setProperty("--c-titulo", s.suave);
    c.piezas.forEach((p, k) => {
      p.caja.hidden = true;
      p.img.removeAttribute("src");
      if (de.length) p.img.src = ruta(`ingrediente-${de[k % de.length]}-${k + 1}.webp`);
    });
    nombrar(c);
  }
  function nombrar(c) {
    if (c.sabor < 0) return;
    const nombre = sabores[c.sabor].nombre.toUpperCase(), partes = W < H * 0.8 ? nombre.split(" ") : [nombre];
    const total = Math.min(H * 0.235, W * 0.47), hueco = partes.length > 1 ? total * 0.06 : 0, alto = (total - hueco) / partes.length;
    c.titulo.style.fontSize = alto / 0.86 + "px";
    c.titulo.style.width = W + "px";
    c.titulo.style.top = Math.max(H * 0.1, 72) + (partes[0].includes("Ñ") ? alto * 0.14 : 0) + "px"; // lugar para la tilde de la Ñ
    ajustarNombre(c.lineas, partes, alto, hueco, W);
  }

  // brote: 0 = los ingredientes están dentro del vaso, 1 = en su lugar
  let brote = 0;
  function moverCuartos() {
    const quieta = avance === 0 || otro === null, arriba = Math.max(H * 0.1, 72), libre = BASE - arriba;
    cuartos.forEach((c, i) => {
      const lejos = quieta ? i : (i ? sentido : 0) - sentido * avance, ver = i === 0 || !quieta;
      c.titulo.style.opacity = ver ? Math.max(0, 1 - Math.abs(lejos) * 1.4) : 0;
      c.titulo.style.transform = `translate3d(${lejos * W * 0.55}px,0,0)`;
      const sale = 1 - (1 - (i ? 1 : brote)) ** 3;
      for (const p of c.piezas) {
        const ancho = p.ancho * Math.min(W, libre), cx = W / 2 + (p.x - 0.5) * Math.min(W, libre * 1.5);
        const x = CX + (cx - CX) * sale + lejos * W * p.cerca, y = BASE - F * 0.55 + (arriba + libre * p.y - BASE + F * 0.55) * sale;
        p.caja.style.width = ancho + "px";
        p.caja.style.opacity = ver ? Math.min(1, sale * 1.5) * Math.max(0, 1 - Math.abs(lejos) * 0.8) : 0;
        p.caja.style.transform = `translate3d(${x - ancho / 2}px,${y - ancho / 2}px,0) rotate(${p.giro + lejos * 60 + (1 - sale) * 120}deg) scale(${0.3 + 0.7 * sale})`;
      }
    });
    seccion.style.setProperty("--fondo-a", sabores[actual].pared);
    if (!quieta) seccion.style.setProperty("--fondo-b", sabores[otro].pared);
    // 74% de su propio alto = justo fuera de la pantalla, por abajo
    subida.style.transform = `translate3d(0,${quieta ? 100 : 74.1 - 100 * avance}%,0)`;
    const mitad = Math.abs(avance - 0.5);
    $(".sorber-datos").style.opacity = quieta ? 1 : Math.min(1, Math.max(0, (mitad - 0.08) / 0.3));
    escribir(!quieta && avance > 0.5 ? otro : actual);
  }

  /* ---------- Textos y botones ---------- */
  function escribir(i, forzar) {
    if (i === escrito && !forzar) return;
    escrito = i;
    const s = sabores[i];
    $("h2").textContent = s.nombre;
    $(".nota").textContent = `${s.tipo.uno} de ${tamano.replace("oz", " oz")}`;
    contarPrecio(opcionDe(s).precio);
    document.documentElement.style.setProperty("--barra", s.tinta);
    seccion.style.setProperty("--tinta", s.tinta);
    seccion.style.setProperty("--piso-sabor", s.piso);
  }
  function marcar() {
    const i = elegido(), s = sabores[i];
    if (tipoVisto !== s.tipo) verTipo(s.tipo);
    botones.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    const b = botones[i], fila = $(".sabores");
    fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: sinMovimiento.matches ? "auto" : "smooth" });
    precios();
  }
  const quedaDe = (s) => STOCK.hay({ seccion: claveDe(s), sabor: s.nombre });
  function precios() {
    const s = sabores[elegido()];
    botonesTamano.forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === tamano));
    botonesTipo.forEach((b, k) => (b.textContent = `${TIPOS[k].titulo} ${dinero(TIPOS[k].menu.opciones.find((o) => o.id === tamano).precio)}`));
    const hay = quedaDe(s), b = $(".agregar-sorbete");
    b.textContent = hay ? `Agregar ${s.nombre} · ${dinero(opcionDe(s).precio)}` : `Se acabó: ${s.nombre}`;
    b.setAttribute("aria-disabled", !hay);
    botones.forEach((x, i) => { const si = quedaDe(sabores[i]); x.classList.toggle("acabado", !si); if (si) x.removeAttribute("aria-label"); else x.setAttribute("aria-label", `${sabores[i].nombre}, se acabó`); });
  }
  function verTipo(t) {
    tipoVisto = t;
    botonesTipo.forEach((b, k) => b.setAttribute("aria-pressed", TIPOS[k] === t));
    botones.forEach((b, i) => (b.hidden = sabores[i].tipo !== t));
    $(".sabores").scrollLeft = 0;
  }

  let precio = 0, cuadroPrecio = 0, metaPrecio = null;
  function contarPrecio(hasta) {
    if (hasta === metaPrecio) return;
    metaPrecio = hasta;
    cancelAnimationFrame(cuadroPrecio);
    const desde = precio, inicio = performance.now();
    const dar = (t) => {
      const k = sinMovimiento.matches ? 1 : Math.min(1, Math.max(0, (t - inicio) / 380));
      precio = desde + (hasta - desde) * (1 - (1 - k) ** 3);
      $(".sorber-precio").textContent = dinero(precio);
      if (k < 1) cuadroPrecio = requestAnimationFrame(dar);
    };
    dar(inicio);
  }

  const boton = (padre, texto, alTocar) => {
    const b = crear("", $(padre), "button");
    b.type = "button";
    b.textContent = texto;
    b.onclick = alTocar;
    return b;
  };
  const botonesTamano = TIPOS[0].menu.opciones.map((o) => {
    const b = boton(".tamanos", o.nombre, () => {
      if (tamano === o.id) return;
      tamano = o.id;
      escribir(escrito, true);
      precios();
      arrancar();
    });
    b.dataset.id = o.id;
    return b;
  });
  const botonesTipo = TIPOS.map((t) => boton(".tipos", "", () => verTipo(t)));
  const botones = sabores.map((s, i) => {
    const b = boton(".sabores", "", () => irA(i)), bola = crear("", b, "i");
    bola.style.background = colorDeBola(s);
    b.append(s.nombre);
    return b;
  });
  const claveDe = (s) => (s.tipo === TIPOS[0] ? "sorbetesSencillos" : "sorbetesEspeciales");
  STOCK.alCambiar(precios);
  $(".agregar-sorbete").onclick = () => {
    const s = sabores[elegido()], p = { seccion: claveDe(s), opcion: tamano, sabor: s.nombre };
    const r = lienzo.getBoundingClientRect(), lado = F * talla;
    // Vuela una copia del vaso
    const copia = document.createElement("canvas");
    copia.width = copia.height = lado * dpr;
    copia.getContext("2d").drawImage(lienzo, -(CX - lado / 2) * dpr, -(BASE - lado) * dpr);
    agregarAlPedido(p, copia, { left: r.left + CX - lado / 2, top: r.top + BASE - lado, width: lado, height: lado });
  };
  // Desde el menú: abre con ese tipo y ese tamaño
  window.elegirSorbete = (clave, id) => {
    tamano = id;
    if (claveDe(sabores[elegido()]) !== clave) irA(sabores.findIndex((s) => claveDe(s) === clave));
    escribir(escrito, true);
    marcar();
    arrancar();
    vistePortada();
  };

  /* ---------- Cambio de sabor ---------- */
  let meta = 0, desde = 0, inicioPaso = 0, dura = 0; // dura > 0: el cuarto se está moviendo solo
  function preparar(i, hacia) {
    otro = i;
    sentido = hacia;
    vestir(cuartos[1], i);
  }
  function soltarHacia(m, segundos) {
    meta = m; desde = avance; dura = segundos; inicioPaso = 0;
    arrancar();
  }
  function terminarPaso() {
    if (otro !== null && meta === 1) { actual = otro; cuartos.reverse(); }
    vecinos();
    otro = null; avance = 0; dura = 0; meta = 0;
    moverCuartos();
    if (siguiente !== null) {
      const s = siguiente;
      siguiente = null;
      if (s !== actual) irA(s);
    } else vistePortada();
  }
  function irA(i, hacia) {
    if (dedo) return;
    if (otro !== null) {
      // Ya hay un cambio en marcha: se apura y luego pasa al último que se tocó
      siguiente = i;
      marcar();
      if (dura > 0.2) soltarHacia(meta, 0.16);
      return;
    }
    if (i === actual) return;
    if (!listaLa(i)) {
      // Su foto aún no llega: se espera un momento y se cambia
      pendiente = i;
      return void traer(i).then(() => { if (pendiente === i) { pendiente = null; irA(i, hacia); } });
    }
    pendiente = null;
    preparar(i, hacia || (i > actual ? 1 : -1));
    if (sinMovimiento.matches) { meta = 1; avance = 1; terminarPaso(); marcar(); arrancar(); return; }
    soltarHacia(1, TIEMPOS.cambioCuarto);
    marcar();
  }

  let dedo = null, pendiente = null;
  escena.addEventListener("pointerdown", (e) => {
    if (dedo || e.button) return;
    pendiente = null;
    if (otro !== null) { siguiente = null; terminarPaso(); marcar(); }
    dedo = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: e.timeStamp, t0: e.timeStamp, v: 0 };
    escena.setPointerCapture(e.pointerId);
  });
  escena.addEventListener("pointermove", (e) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dt = e.timeStamp - dedo.t;
    if (dt > 0) dedo.v = 0.6 * ((e.clientX - dedo.x) / dt) + 0.4 * dedo.v;
    dedo.x = e.clientX; dedo.t = e.timeStamp;
    if (sinMovimiento.matches) return;
    const d = (dedo.x0 - e.clientX) / W, hacia = d < 0 ? -1 : 1;
    if (d && (otro === null || hacia !== sentido)) preparar(mod(actual + hacia), hacia);
    avance = Math.min(1, Math.abs(d));
    arrancar();
  });
  function soltar(e) {
    if (!dedo || e.pointerId !== dedo.id) return;
    const { x0, x, v, t, t0 } = dedo;
    dedo = null;
    const media = (x - x0) / Math.max(1, e.timeStamp - t0), vel = Math.abs(media) > 0.3 ? media : v, hacia = x < x0 ? 1 : -1;
    const rapido = Math.abs(x - x0) > 12 && (Math.abs(media) > 0.3 || (e.timeStamp - t < 80 && Math.abs(v) > 0.35));
    const pasa = e.type === "pointerup" && (rapido ? Math.sign(-vel) === hacia : Math.abs(x - x0) / W > TIEMPOS.soltarParaCambiar);
    if (sinMovimiento.matches) { if (pasa) irA(mod(actual + hacia), hacia); return; }
    if (otro === null) return;
    soltarHacia(pasa ? 1 : 0, pasa ? TIEMPOS.cambioCuarto : TIEMPOS.regreso);
    marcar();
  }
  escena.addEventListener("pointerup", soltar);
  escena.addEventListener("pointercancel", soltar);

  // El cuarto Sorbeto de la portada queda con lo último que se eligió
  function vistePortada() {
    const s = { ...sabores[actual], imagen: fotos[sabores[actual].foto] };
    clearTimeout(vistePortada.reloj);
    vistePortada.reloj = setTimeout(() => vestirSorbeto({ ...s, precio: dinero(opcionDe(s).precio), descripcion: `${s.tipo.uno} de ${tamano.replace("oz", " oz")}`, nota: "Sabor: " + s.nombre }), 350);
  }
  $(".tamanos").addEventListener("click", () => { if (cargado) vistePortada(); });

  /* ---------- Fotos y bebidas pintadas ---------- */
  const fotos = {};
  function ruta(nombre) { return "fotos/" + nombre; }
  const cargas = {};
  const cargar = (nombre) => (cargas[nombre] ||= new Promise((listo) => {
    const img = new Image();
    // decode: que no se trabe la primera vez que se dibuja
    img.onload = () => img.decode().catch(() => {}).then(() => listo((fotos[nombre] = img)));
    img.onerror = () => { console.warn("Falta la foto /fotos/" + nombre); listo((fotos[nombre] = null)); };
    img.src = ruta(nombre);
  }));
  // Las fotos de cada sabor se piden solo cuando están por verse
  const listaLa = (i) => !sabores[i].foto || sabores[i].foto in fotos;
  const traer = (i) => (sabores[i].foto ? cargar(sabores[i].foto) : Promise.resolve());
  function vecinos() {
    for (const d of [0, 1, -1]) {
      const i = mod(actual + d);
      traer(i).then(arrancar);
      (sabores[i].ingredientes || []).forEach((n) => LUGARES.forEach((_, k) => cargar(`ingrediente-${n}-${k + 1}.webp`)));
    }
  }
  const pintadas = new Map(); // solo se guardan las últimas, para no llenar la memoria
  function bebida(i) {
    let l = pintadas.get(i);
    if (l) { pintadas.delete(i); pintadas.set(i, l); return l; }
    l = pintadas.size >= 6 ? pintadas.values().next().value : document.createElement("canvas");
    for (const [k, v] of pintadas) if (v === l) pintadas.delete(k);
    pintarBebida(l, fotos["sorbete.webp"], sabores[i].colores, sabores[i].extra, 680);
    pintadas.set(i, l);
    return l;
  }

  /* ---------- Medidas ---------- */
  let W = 0, H = 0, altoLienzo = 0, dpr = 1, calidad = 1, lentos = 0, F = 1, BASE = 0, CX = 0;
  function medir() {
    if (!seccion.clientWidth) return; // está oculta
    W = seccion.clientWidth; H = seccion.clientHeight;
    const ancha = W >= 760, arriba = Math.max(H * 0.1, 72);
    BASE = ancha ? H * 0.86 : H - panel.offsetHeight - 14;
    F = Math.min((BASE - arriba - 22) / 0.92, W * 1.02);
    CX = W / 2;
    dpr = Math.min(devicePixelRatio || 1, W > 600 ? 1.5 : 2) * calidad;
    altoLienzo = BASE + 40;
    lienzo.width = W * dpr; lienzo.height = altoLienzo * dpr;
    lienzo.style.width = W + "px"; lienzo.style.height = altoLienzo + "px";
    cuartos.forEach(nombrar);
    moverCuartos();
    arrancar();
  }

  /* ---------- Movimiento ---------- */
  let cuadro = 0, antes = 0, cargado = false, visto = false, entrada = 0;
  let talla = TALLA[tamano], vTalla = 0, aplasta = 0, vAplasta = 0;
  function arrancar() {
    if (!cargado || !visto) return;
    if (sinMovimiento.matches) {
      entrada = brote = 1; talla = TALLA[tamano]; aplasta = 0;
      moverCuartos();
      return dibujar();
    }
    if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(seguir); }
  }
  function seguir(ahora) {
    const dt = Math.min(0.04, Math.max(0.001, (ahora - antes) / 1000));
    antes = ahora;
    let vivo = !!dedo && otro !== null;
    lentos = dt > 0.026 ? lentos + 1 : Math.max(0, lentos - 1);
    if (lentos > 14 && calidad > 0.6) { calidad *= 0.78; lentos = 0; medir(); }

    if (dura) {
      inicioPaso ||= ahora - 16;
      const t = Math.min(1, (ahora - inicioPaso) / (dura * 1000));
      avance = t === 1 ? meta : desde + (meta - desde) * (1 - (1 - t) ** 3.2);
      if (t === 1) {
        if (meta === 1) vAplasta += 2;
        terminarPaso();
      }
      vivo = true;
    }
    if (otro !== null) moverCuartos();

    if (entrada < 1) {
      // Cae el vaso, se aplasta y salpica
      vivo = true;
      entrada = Math.min(1, entrada + dt / TIEMPOS.entradaVaso);
      if (entrada === 1) vAplasta += 4.2;
    } else if (brote < 1) {
      vivo = true;
      brote = Math.min(1, brote + dt / TIEMPOS.brote);
      moverCuartos();
    }
    vTalla += ((TALLA[tamano] - talla) * 330 - vTalla * 17) * dt;
    talla += vTalla * dt;
    vAplasta += (-aplasta * 400 - vAplasta * 15) * dt;
    aplasta += vAplasta * dt;
    if (Math.abs(vTalla) + Math.abs(TALLA[tamano] - talla) > 0.002 || Math.abs(vAplasta) + Math.abs(aplasta) > 0.004) vivo = true;
    dibujar();
    cuadro = vivo ? requestAnimationFrame(seguir) : 0;
  }

  /* ---------- Dibujo ---------- */
  // En las fotos (1024 x 1024) la salpicadura está a la izquierda de esta línea.
  // Se dibuja aparte para que pueda salir disparada.
  const LADO = [[372, 0], [372, 205], [335, 300], [318, 380], [318, 1024]];
  function vasoDeFoto(img, salpica) {
    const parte = (izquierda) => {
      g.beginPath();
      g.moveTo(izquierda ? 0 : 1024, 0);
      for (const [x, y] of LADO) g.lineTo(x, y);
      g.lineTo(izquierda ? 0 : 1024, 1024);
      g.closePath();
      g.clip();
      g.drawImage(img, 0, 0, 1024, 1024);
    };
    if (salpica >= 0.999 && salpica <= 1.001) return g.drawImage(img, 0, 0, 1024, 1024);
    g.save(); parte(false); g.restore();
    if (salpica <= 0.02) return;
    g.save();
    g.translate(350, 395); g.scale(salpica, salpica); g.translate(-350, -395);
    parte(true);
    g.restore();
  }
  function vasoPintado(i) {
    const vaso = fotos["vaso.webp"], canita = fotos["canita.webp"];
    if (fotos["sorbete.webp"]) g.drawImage(bebida(i), 0, 0, 900, 900);
    if (vaso) g.drawImage(vaso, 0, 0, 900, 900);
    if (!canita) return;
    g.save();
    g.translate(556, 176);
    g.rotate(0.157);
    g.beginPath();
    g.rect(-60, -3000, 120, 3000);
    g.clip();
    g.drawImage(canita, -20, -150, 40, 753);
    g.restore();
  }

  // lejos: 0 = en el centro, 1 = salió por la derecha, -1 = por la izquierda
  function dibujarVaso(i, lejos, alto, salpica) {
    if (!listaLa(i)) return;
    const img = fotos[sabores[i].foto], x = CX + lejos * W * 0.72, k = Math.abs(lejos);
    const alfa = Math.max(0, Math.min(1, 1.7 - k * 1.9)), cerca = Math.max(0, 1 - alto / (H * 0.5));
    if (alfa <= 0) return;
    g.save();
    g.globalAlpha = alfa * cerca;
    g.translate(x, BASE - 4);
    g.scale(F * 0.27 * talla * (1.3 - 0.3 * cerca), F * 0.05 * talla);
    g.fillStyle = sombra;
    g.fillRect(-1, -1, 2, 2);
    g.restore();

    g.save();
    g.globalAlpha = alfa;
    g.translate(x, BASE - alto);
    g.rotate(lejos * 0.2);
    const e = talla * (1 - k * 0.1);
    g.scale(e * (1 + aplasta * 0.5), e * (1 - aplasta));
    if (img) {
      g.scale((F * 0.93) / 894, (F * 0.93) / 894);
      g.translate(-512, -957);
      vasoDeFoto(img, salpica);
    } else {
      g.scale(F / 900, F / 900);
      g.translate(-450, -830);
      vasoPintado(i);
    }
    g.restore();
  }
  // Sale rápido, se pasa un poquito y vuelve
  const estallar = (t) => { t = Math.min(1, Math.max(0, t)); return t === 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };
  const sombra = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  sombra.addColorStop(0, "rgb(30 8 0 / .55)"); sombra.addColorStop(0.55, "rgb(30 8 0 / .25)"); sombra.addColorStop(1, "rgb(30 8 0 / 0)");

  function dibujar() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, altoLienzo);
    if (entrada < 1 || brote < 1) dibujarVaso(actual, 0, BASE * 1.1 * (1 - entrada ** 2), estallar(brote * 1.6));
    else if (otro === null || !avance) dibujarVaso(actual, 0, 0, 1);
    else {
      dibujarVaso(actual, -sentido * avance, 0, 1);
      dibujarVaso(otro, sentido * (1 - avance), 0, estallar((avance - 0.45) / 0.55));
    }
  }

  /* ---------- Inicio ---------- */
  vestir(cuartos[0], actual);
  marcar();
  escribir(actual);
  seccion.addEventListener("mostrar", () => { medir(); marcar(); escribir(actual, true); });
  addEventListener("resize", () => { if (!seccion.hidden && (seccion.clientWidth !== W || seccion.clientHeight !== H)) medir(); });
  document.fonts.ready.then(medir);
  // El vaso cae cuando la sección aparece; fuera de pantalla nada se mueve
  new IntersectionObserver(([e]) => {
    escena.classList.toggle("descansa", !e.isIntersecting);
    if (e.intersectionRatio >= 0.45 && !visto) { visto = true; arrancar(); }
  }, { threshold: [0, 0.45] }).observe(seccion);
  Promise.all([...["sorbete.webp", "vaso.webp", "canita.webp"].map(cargar), traer(actual)]).then(() => {
    cargado = true;
    vecinos();
    vistePortada();
    if (visto) arrancar();
  });
})();
