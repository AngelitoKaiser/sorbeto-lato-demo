/* ARMA TU SORBETE
   El vaso se queda en el centro. Al cambiar de sabor pasa el cuarto por
   detrás y el color nuevo sube dentro del vaso, al mismo ritmo que el dedo. */
(() => {
  const $ = (s) => seccion.querySelector(s);
  const seccion = document.querySelector(".sorber");
  const escena = $(".escena"), pisos = $(".pisos"), lienzo = $(".sorber-lienzo"), g = lienzo.getContext("2d"), panel = $(".sorber-panel");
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
    return { ...s, tipo, pared: s.fondo, piso: aHex(mezclar(f, [255, 255, 255], 0.13)), tinta: luz > 120 ? oscura : clara, claro: luz > 120 ? clara : oscura };
  }));
  const N = sabores.length, mod = (i) => ((i % N) + N) % N;

  /* ---------- Estado ---------- */
  // "actual" se ve; "otro" es el que está entrando, y "avance" va de 0 a 1
  let actual = Math.max(0, sabores.findIndex((s) => s.nombre === "Chocomenta")), otro = null, sentido = 1, avance = 0, siguiente = null;
  let tamano = "12oz", escrito = -1, tipoVisto = null;
  const TALLA = { "7oz": 0.74, "12oz": 0.87, "16oz": 1 };
  const elegido = () => (siguiente ?? (otro !== null && meta === 1 ? otro : actual));
  const opcionDe = (s) => s.tipo.menu.opciones.find((o) => o.id === tamano);

  /* ---------- Cuartos: solo hacen falta dos ---------- */
  const crear = (clase, padre, etiqueta = "div") => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    padre.append(el);
    return el;
  };
  const cuartos = [0, 1].map(() => {
    const pared = crear("pared", escena), piso = crear("piso", pisos), titulo = crear("titulo", escena);
    pared.style.zIndex = 1;
    titulo.style.zIndex = 2;
    crear("hojas", pared);
    crear("hojas", piso);
    return { pared, piso, titulo, lineas: [crear("", titulo, "span"), crear("", titulo, "span")], sabor: -1 };
  });

  function vestir(c, i) {
    if (c.sabor === i) return;
    c.sabor = i;
    const s = sabores[i];
    c.pared.style.setProperty("--c-pared", s.pared);
    c.piso.style.setProperty("--c-piso", s.piso);
    c.titulo.style.setProperty("--c-titulo", s.tinta);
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

  function moverCuartos() {
    const quieta = avance === 0 || otro === null;
    cuartos.forEach((c, i) => {
      const ver = i === 0 || !quieta;
      for (const el of [c.pared, c.piso, c.titulo]) el.classList.toggle("a-la-vista", ver);
      if (!ver) return;
      const lejos = (i ? sentido : 0) - sentido * avance;
      c.pared.style.transform = `translate3d(${lejos * W}px,0,0)`;
      c.piso.style.transform = `translate3d(${lejos * W}px,0,0) rotateX(90deg)`;
      c.titulo.style.transform = `translate3d(${lejos * W * 1.12}px,0,0)`;
    });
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
  function precios() {
    const s = sabores[elegido()];
    botonesTamano.forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === tamano));
    botonesTipo.forEach((b, k) => (b.textContent = `${TIPOS[k].titulo} ${dinero(TIPOS[k].menu.opciones.find((o) => o.id === tamano).precio)}`));
    $(".agregar-sorbete").textContent = `Agregar ${s.nombre} · ${dinero(opcionDe(s).precio)}`;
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
    bola.style.background = s.colores[1] ? `linear-gradient(125deg, ${s.colores[0]} 50%, ${s.colores[1]} 50%)` : s.extra ? `linear-gradient(125deg, ${s.colores[0]} 62%, #3a1d10 62%)` : s.colores[0];
    b.append(s.nombre);
    return b;
  });
  $(".agregar-sorbete").onclick = () => {
    const s = sabores[elegido()];
    avisar(`Sorbete ${s.tipo.uno.toLowerCase()} de ${tamano.replace("oz", " oz")}: ${s.nombre}. ${dinero(opcionDe(s).precio)}`);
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
    preparar(i, hacia || (i > actual ? 1 : -1));
    if (sinMovimiento.matches) { meta = 1; avance = 1; terminarPaso(); marcar(); arrancar(); return; }
    soltarHacia(1, TIEMPOS.cambioCuarto);
    marcar();
  }

  let dedo = null;
  escena.addEventListener("pointerdown", (e) => {
    if (dedo || e.button) return;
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
    const s = sabores[actual];
    clearTimeout(vistePortada.reloj);
    vistePortada.reloj = setTimeout(() => vestirSorbeto({ ...s, precio: dinero(opcionDe(s).precio), descripcion: `${s.tipo.uno} de ${tamano.replace("oz", " oz")}`, nota: "Sabor: " + s.nombre }), 350);
  }
  $(".tamanos").addEventListener("click", () => { if (cargado) vistePortada(); });

  /* ---------- Fotos y bebidas pintadas ---------- */
  const fotos = {};
  const cargar = (nombre) => new Promise((listo) => {
    const img = new Image();
    img.onload = () => listo((fotos[nombre] = img));
    img.onerror = () => { console.warn("Falta la foto /fotos/" + nombre); listo(); };
    img.src = "fotos/" + nombre;
  });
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
    const zocalo = BASE - F * 0.17;
    seccion.style.setProperty("--zocalo", zocalo + "px");
    seccion.style.setProperty("--ojo", zocalo * 0.5 + "px");
    dpr = Math.min(devicePixelRatio || 1, W > 600 ? 1.5 : 2) * calidad;
    altoLienzo = BASE + 40;
    lienzo.width = W * dpr; lienzo.height = altoLienzo * dpr;
    lienzo.style.width = W + "px"; lienzo.style.height = altoLienzo + "px";
    cuartos.forEach(nombrar);
    moverCuartos();
    arrancar();
  }

  /* ---------- Movimiento ---------- */
  let cuadro = 0, antes = 0, cargado = false, visto = false, servido = 0;
  let talla = TALLA[tamano], vTalla = 0, aplasta = 0, vAplasta = 0, tono = 0;
  const CHORRO = 0.16; // lo que tarda el chorro en tocar el fondo
  const FIN = () => CHORRO + TIEMPOS.llenado + TIEMPOS.remolino + TIEMPOS.caidaCanita;

  function arrancar() {
    if (!cargado || !visto) return;
    if (sinMovimiento.matches) {
      servido = 99; talla = TALLA[tamano]; aplasta = 0;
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
        if (meta === 1) vAplasta += 1.6;
        terminarPaso();
      }
      vivo = true;
    }
    if (otro !== null) moverCuartos();

    if (servido < FIN()) {
      const t0 = servido, canita = FIN();
      servido += dt;
      vivo = true;
      if (servido >= canita && t0 < canita) vAplasta += 3.4; // cae la cañita y el vaso rebota
    }
    vTalla += ((TALLA[tamano] - talla) * 330 - vTalla * 17) * dt;
    talla += vTalla * dt;
    vAplasta += (-aplasta * 400 - vAplasta * 15) * dt;
    aplasta += vAplasta * dt;
    tono += dt;
    if (Math.abs(vTalla) + Math.abs(TALLA[tamano] - talla) > 0.002 || Math.abs(vAplasta) + Math.abs(aplasta) > 0.004) vivo = true;
    dibujar();
    cuadro = vivo ? requestAnimationFrame(seguir) : 0;
  }

  /* ---------- Dibujo (en coordenadas de la foto: 0 a 900) ---------- */
  const FONDO = 838, BORDE = 226; // fondo del vaso y nivel del borde
  function onda(y, alto, arriba) {
    // Recorte con el borde ondulado: de "y" hacia abajo, o hacia arriba
    g.beginPath();
    g.moveTo(180, arriba ? -200 : 920);
    for (let x = 180; x <= 720; x += 30) g.lineTo(x, y + Math.sin(x * 0.019 + tono * 9) * alto + Math.sin(x * 0.043 - tono * 6) * alto * 0.4);
    g.lineTo(720, arriba ? -200 : 920);
    g.closePath();
    g.clip();
  }
  function chorro(s, y1, y2) {
    if (y2 <= y1) return;
    const [a, b = null] = s.colores;
    const tira = (color, ancho, corre) => {
      g.strokeStyle = color;
      g.lineWidth = ancho;
      g.lineCap = "round";
      g.beginPath();
      for (let y = y1; y <= y2; y += 24) g.lineTo(450 + Math.sin(y * 0.014 - tono * 11 + corre) * (b ? 13 : 5), y);
      g.lineTo(450, y2);
      g.stroke();
    };
    tira(a, b ? 88 : 72, 0);
    if (b) tira(b, 40, Math.PI);
    g.globalAlpha = 0.35;
    g.translate(-14, 0);
    tira("#ffffff", 7, 0);
    g.translate(14, 0);
    g.globalAlpha = 1;
  }

  function dibujar() {
    const foto = fotos["sorbete.webp"], vaso = fotos["vaso.webp"], canita = fotos["canita.webp"];
    const e = (F / 900) * talla;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, altoLienzo);
    // Sombra en el piso
    g.save();
    g.translate(CX + 14 * e, BASE - 6 * e);
    g.scale(1, 0.2);
    const r = 250 * e, d = g.createRadialGradient(0, 0, 0, 0, 0, r);
    d.addColorStop(0, "rgb(20 6 0 / .62)"); d.addColorStop(0.55, "rgb(20 6 0 / .3)"); d.addColorStop(1, "rgb(20 6 0 / 0)");
    g.fillStyle = d;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();

    g.translate(CX, BASE);
    g.scale(e * (1 + aplasta * 0.5), e * (1 - aplasta));
    g.translate(-450, -FONDO + 8);
    if (foto) {
      const lleno = Math.min(1, Math.max(0, (servido - CHORRO) / TIEMPOS.llenado));
      const punta = Math.min(1, Math.max(0, (servido - CHORRO - TIEMPOS.llenado) / TIEMPOS.remolino));
      if (lleno < 1 || punta < 1) {
        const nivel = FONDO - (FONDO - BORDE) * lleno, techo = -(BASE / e);
        const l = bebida(actual);
        // El chorro llega al fondo, llena y al final se corta desde arriba
        const cae = Math.min(1, servido / CHORRO), corte = Math.max(0, (lleno - 0.86) / 0.14) + (punta > 0 ? 1 : 0);
        if (corte < 1) chorro(sabores[actual], techo + (nivel - techo) * corte ** 2, techo + (nivel + 20 - techo) * cae ** 2);
        if (lleno > 0) {
          g.save();
          onda(nivel, lleno < 1 ? 15 : 3);
          g.drawImage(l, 0, 0, 900, 900);
          g.restore();
        }
        if (punta > 0) {
          // El remolino crece desde el borde, girando un poco
          const k = 1 + 0.12 * Math.sin(punta * Math.PI) - (1 - punta) ** 2, corre = Math.sin(punta * 9) * 0.12 * (1 - punta);
          g.save();
          g.transform(1, 0, corre, k, -corre * 236, 236 * (1 - k));
          g.beginPath();
          g.rect(150, 0, 600, 238);
          g.clip();
          g.drawImage(l, 0, 0, 900, 900);
          g.restore();
        }
      } else if (otro !== null && avance > 0) {
        // El sabor nuevo sube y empuja al anterior
        const nivel = 860 - avance * 790, alto = 17 * Math.sin(Math.PI * Math.min(1, avance * 1.02)) + 2;
        g.save();
        onda(nivel, alto, true);
        g.drawImage(bebida(actual), 0, -34 * Math.sin(Math.PI * avance), 900, 900);
        g.restore();
        g.save();
        onda(nivel - 2, alto);
        g.drawImage(bebida(otro), 0, 0, 900, 900);
        g.restore();
      } else g.drawImage(bebida(actual), 0, 0, 900, 900);
    }
    if (vaso) g.drawImage(vaso, 0, 0, 900, 900);
    if (canita) {
      const k = Math.min(1, Math.max(0, (servido - (FIN() - TIEMPOS.caidaCanita)) / TIEMPOS.caidaCanita));
      if (k > 0) {
        g.save();
        g.translate(556, 176);
        g.rotate(0.157);
        g.beginPath();
        g.rect(-60, -3000, 120, 3000);
        g.clip();
        g.drawImage(canita, -20, -150 - (1 - k * k) * (BASE / e), 40, 753);
        g.restore();
      }
    }
  }

  /* ---------- Inicio ---------- */
  vestir(cuartos[0], actual);
  marcar();
  escribir(actual);
  seccion.addEventListener("mostrar", () => { medir(); marcar(); escribir(actual, true); });
  addEventListener("resize", () => { if (!seccion.hidden && (seccion.clientWidth !== W || seccion.clientHeight !== H)) medir(); });
  document.fonts.ready.then(medir);
  // Se sirve cuando la sección aparece; fuera de pantalla las hojas descansan
  new IntersectionObserver(([e]) => {
    cuartos.forEach((c) => { c.pared.classList.toggle("quieta", !e.isIntersecting); c.piso.classList.toggle("quieta", !e.isIntersecting); });
    if (e.intersectionRatio >= 0.45 && !visto) { visto = true; arrancar(); }
  }, { threshold: [0, 0.45] }).observe(seccion);
  Promise.all(["sorbete.webp", "vaso.webp", "canita.webp"].map(cargar)).then(() => {
    cargado = true;
    if (visto) arrancar();
  });
})();
