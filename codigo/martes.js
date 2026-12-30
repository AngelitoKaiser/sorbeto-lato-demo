/* MARTES LOCO
   Cada afiche se dibuja entero en un lienzo. Para rasgarlo, dos copias
   recortadas por la orilla de la foto del papel se separan, giran y caen:
   debajo ya está el siguiente. Las reglas del día están en combos.js. */
(() => {
  const $ = (s) => document.querySelector(s);
  const seccion = $("#martes"), caja = $(".afiches"), pie = $(".martes-pie"), combos = COMBOS.lista, N = combos.length;
  window.irAMartes = () => seccion.scrollIntoView();
  if (!N) return seccion.remove();
  const { dinero } = PEDIDO;
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };
  const claro = (hex) => [1, 3, 5].reduce((t, i, k) => t + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 145;
  // Con el color del afiche se eligen solos los demás
  const tintas = combos.map((c) => (claro(c.color)
    ? { letra: "#2b0f07", circulo: "#d3281a", numero: "#fff6df" }
    : { letra: "#fff3d6", circulo: "#ffcb2e", numero: "#2b0f07" }));

  /* ---------- Lugar en la página ---------- */
  let hoy = COMBOS.esHoy(), actual = 0;
  if (hoy) {
    $("main").prepend(seccion);
    const baja = crear("a", "martes-baja", "Baja y mira todo el menú ");
    baja.href = "#";
    baja.append($(".asoma svg").cloneNode(true));
    baja.onclick = (e) => { e.preventDefault(); $(".portada").scrollIntoView({ behavior: sinMovimiento.matches ? "auto" : "smooth" }); };
    seccion.append(baja);
    seccion.classList.add("primera");
  }
  const tenir = () => {
    const r = seccion.getBoundingClientRect();
    $(".barra").classList.toggle("sobre-martes", r.top < 40 && r.bottom > 40);
  };
  addEventListener("scroll", tenir, { passive: true });

  /* ---------- Afiches ---------- */
  let W = 0, H = 0, dpr = 1, vez = 0, cerca = false;
  const afiches = combos.map((c) => { const l = crear("canvas", "afiche"); l.style.background = c.color; caja.append(l); return l; });
  const mitades = [crear("canvas", "mitad"), crear("canvas", "mitad")], tapa = crear("canvas", "tapa");
  caja.append(...mitades, tapa);

  // Escribe una línea estirada hasta el ancho pedido; devuelve cuánto ocupó
  function estirar(c, texto, x, y, ancho, alto, tope = 1.9) {
    c.save();
    c.font = "100px Anton, Impact, sans-serif";
    const m = c.measureText(texto), fy = alto / m.actualBoundingBoxAscent, fx = Math.min(fy * tope, ancho / m.width);
    c.translate(x + (ancho - m.width * fx) / 2, y + alto);
    c.scale(fx, fy);
    c.fillText(texto, 0, 0);
    c.restore();
  }
  // Agranda la letra hasta llenar el ancho, sin pasar de "max"
  function letra(c, texto, ancho, max) {
    c.font = "100px Anton, Impact, sans-serif";
    const t = Math.min(max, (ancho / c.measureText(texto).width) * 100);
    c.font = `${t}px Anton, Impact, sans-serif`;
    return t;
  }

  function productos(c, fotos, x, y, w, h) {
    const alto = (u) => u.seccion === "gaseosa" || u.seccion === "colaLitro" || u.seccion.startsWith("sorbetes");
    const atras = fotos.filter((f) => alto(f.u)), frente = fotos.filter((f) => !alto(f.u)), f = frente.length, b = atras.length;
    const lugar = (i, n) => (i + 0.5) / n;
    const poner = (img, cx, lado, base, giro) => {
      c.save();
      c.translate(x + cx * w, base);
      const s = c.createRadialGradient(0, 0, 0, 0, 0, lado * 0.42);
      s.addColorStop(0, "rgb(0 0 0 / .42)"); s.addColorStop(1, "transparent");
      c.save(); c.scale(1, 0.16); c.fillStyle = s; c.fillRect(-lado, -lado, lado * 2, lado * 2); c.restore();
      c.rotate((giro * Math.PI) / 180);
      const h = (lado * img.height) / img.width;
      c.drawImage(img, -lado / 2, -h * 0.96, lado, h);
      c.restore();
    };
    if (!b && f === 3) { // tres platos: el primero grande atrás, los otros dos adelante
      poner(frente[0].img, 0.5, Math.min(w * 0.66, h * 1.05), y + h * 0.7, -2);
      poner(frente[1].img, 0.24, Math.min(w * 0.46, h * 0.72), y + h, -4);
      return poner(frente[2].img, 0.76, Math.min(w * 0.46, h * 0.72), y + h, 4);
    }
    if (b > 2 && f === 1) { // muchos vasos: se asoman en fila detrás del plato
      const lado = Math.min(w * 0.46, h * 0.86);
      atras.forEach((p, i) => poner(p.img, 0.5 + (i - (b - 1) / 2) * (0.78 / (b - 1)), lado, y + h * 0.68, (i - (b - 1) / 2) * 4));
      return poner(frente[0].img, 0.5, Math.min(w * 0.72, h * 0.9), y + h, -3);
    }
    const grande = Math.min(h * (b ? 0.95 : 1.05), (w * (b && f === 1 ? 0.72 : 1.08)) / Math.max(1, f)); // los de adelante
    const largo = Math.min(h * 1.12, (w * 1.2) / Math.max(1, b));
    atras.forEach((p, i) => {
      const cx = !f ? lugar(i, b) : f === 1 ? (b === 1 ? 0.76 : i / (b - 1) * 0.68 + 0.16) : 0.5 + (i - (b - 1) / 2) * 0.22;
      const lado = Math.min(largo, p.u.seccion === "gaseosa" ? h * 1.04 : h * 1.12);
      poner(p.img, cx, lado, y + h * (f ? 0.93 : 1), (i % 2 ? 1 : -1) * (b > 1 || f ? 6 : 0) * (f === 1 && b === 1 ? -1 : 1));
    });
    frente.forEach((p, i) => poner(p.img, f === 1 ? (b === 1 ? 0.34 : 0.5) : lugar(i, f), grande, y + h, f > 1 ? (i % 2 ? 4 : -4) : -3));
  }

  async function pintarAfiche(i, esta) {
    const combo = combos[i], tinta = tintas[i], l = afiches[i];
    const unidades = COMBOS.unidades(combo), turnos = {};
    const fotos = unidades.slice(0, 7).map((u) => {
      // Se ven distintos sabores; el cliente elige los suyos
      const t = (turnos[u.seccion] = (turnos[u.seccion] ?? -1) + 1), sabores = MENU[u.seccion].sabores?.filter((s) => s.activo);
      const p = { ...u, ...(sabores && { sabor: sabores[((t % (COMBOS.productoDe(combo, u).sabores || 99)) + (u.seccion === "sorbetesSencillos" ? 2 : 0)) % sabores.length].nombre }) };
      if (u.seccion === "alitas") p.aderezos = Object.fromEntries(MENU.alitas.aderezos.filter((a) => a.activo).slice(0, 3).map((a) => [a.nombre, 1]));
      return { u, img: u.seccion === "alitas" ? platoDeAlitas(parseInt(u.opcion, 10)) : miniatura(p, null, Math.round(Math.min(620, H * 0.34 * dpr))) };
    });
    const [papel] = await Promise.all([fotoSuelta("papel.webp"), ...fotos.map((f) => f.img.lista)]);
    if (esta !== vez) return;
    l.width = W * dpr; l.height = H * dpr;
    const c = l.getContext("2d");
    c.scale(dpr, dpr);
    c.fillStyle = combo.color; c.fillRect(0, 0, W, H);
    // Rayos suaves detrás de los productos
    const ancha = W > H * 0.8, arriba = Math.min(H * 0.3, Math.max(altoBarra(), H * 0.1)), abajo = H - pie.offsetHeight - (hoy ? 34 : 0), A = abajo - arriba, M = ancha ? 32 : 16;
    const cx = ancha ? W * 0.3 : W / 2, cy = arriba + A * 0.6;
    c.fillStyle = tinta.letra; c.globalAlpha = 0.07;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, R = W + H;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a + 0.22) * R, cy + Math.sin(a + 0.22) * R); c.fill();
    }
    c.globalAlpha = 1;
    let zona, texto, d;
    if (ancha) {
      estirar(c, "MARTES LOCO", M, arriba, W - M * 2, A * 0.34, 1.5);
      zona = [M, arriba + A * 0.36, W * 0.52, A * 0.62];
      texto = [W * 0.6, arriba + A * 0.47, W * 0.36];
      d = Math.min(A * 0.5, W * 0.17);
    } else {
      const t = A * 0.4;
      estirar(c, "MARTES", M, arriba, W - M * 2, t * 0.41);
      estirar(c, "LOCO", M, arriba + t * 0.46, W - M * 2, t * 0.54);
      // Si el combo trae más de dos cosas, la lista sube y la comida le cede sitio
      const mas = Math.max(0, combo.productos.length - 2) * Math.min(17, A * 0.034) * 1.32;
      zona = [M - 6, arriba + A * 0.36, W - M * 2 + 12, A * 0.41 - mas];
      texto = [M, arriba + A * 0.81 - mas, W - M * 2];
      d = Math.min(W * 0.33, A * 0.22);
    }
    productos(c, fotos, ...zona);
    // Nombre y lo que incluye; a la derecha queda sitio para el círculo
    const [tx, ty, tw] = texto, libre = tw - d * 1.1;
    c.fillStyle = tinta.letra;
    const talla = letra(c, combo.nombre.toUpperCase(), libre, ancha ? A * 0.2 : A * 0.085);
    c.fillText(combo.nombre.toUpperCase(), tx, ty + talla * 0.86);
    const renglones = combo.productos.map((p) => `${p.cantidad > 1 ? p.cantidad + " x " : ""}${COMBOS.nombreDe(combo, { ...p, opcion: String(p.opcion) })}`);
    let chica = ancha ? 24 : Math.min(17, A * 0.034), y = ty + talla * 0.9;
    c.font = `700 ${chica}px Bricolage, sans-serif`;
    const larga = Math.max(...renglones.map((r) => c.measureText(r).width));
    if (larga > libre) c.font = `700 ${(chica *= libre / larga)}px Bricolage, sans-serif`;
    renglones.forEach((r) => c.fillText(r, tx, (y += chica * 1.32)));
    // Precio
    const r = d / 2, px = W - M - r + 4, py = ty + r * (ancha ? 0.75 : 0.62);
    c.save();
    c.translate(px, py); c.rotate(-0.12);
    c.fillStyle = tinta.circulo;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = tinta.numero; c.textAlign = "center";
    const normal = COMBOS.normal(combo), precio = dinero(combo.precio);
    if (normal > combo.precio) {
      const antes = dinero(normal);
      const ta = letra(c, antes, d * 0.42, d * 0.21), m = c.measureText(antes).width / 2;
      c.fillText(antes, 0, -r * 0.36);
      c.strokeStyle = tinta.numero; c.lineWidth = Math.max(2.5, d * 0.026);
      c.beginPath(); c.moveTo(-m - 5, -r * 0.36 - ta * 0.28); c.lineTo(m + 5, -r * 0.36 - ta * 0.56); c.stroke();
    } else { c.font = `700 ${d * 0.135}px Bricolage, sans-serif`; c.fillText("A tan solo", 0, -r * 0.4); }
    const tp = letra(c, precio, d * 0.82, d * 0.42);
    c.fillText(precio, 0, r * 0.3 + tp * 0.18);
    c.restore();
    if (papel) { c.globalCompositeOperation = "multiply"; c.drawImage(papel, 0, 0, W, H); }
    l.listo = true;
    if (i === actual) prepararMitades();
  }

  async function pintarTodo() {
    const esta = ++vez;
    await Promise.all([document.fonts.load("100px Anton"), document.fonts.load("700 20px Bricolage")]);
    for (let k = 0; k < N && esta === vez; k++) {
      await pintarAfiche((actual + k) % N, esta);
      await new Promise((r) => setTimeout(r, 40)); // de a uno, para no trabar
    }
  }
  function medir(forzar) {
    const w = caja.clientWidth, h = caja.clientHeight;
    if (!w || (!forzar && w === W && h === H)) return;
    W = w; H = h;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H)));
    afiches.forEach((l) => (l.listo = false));
    if (cerca) pintarTodo();
  }

  /* ---------- Rasgado ---------- */
  // Por dónde pasa cada orilla en rasgado-izq/der.webp (lo mide recortar.py)
  const ORILLAS = [
    [19, 18, 23, 18, 16, 13, 16, 19, 22, 28, 29, 32, 33, 27, 24, 22, 20, 15, 18, 15, 16, 20, 24, 24, 25, 28, 31, 35, 32, 28, 27, 25, 24, 17, 21, 20, 18, 16, 16, 16, 19, 18, 18, 21, 24, 28, 28, 27, 29, 32, 37, 40, 34, 32, 31, 24, 24, 22, 22, 23, 16, 13, 14, 17, 23, 27, 25, 26, 30, 27, 24, 26, 30, 33, 31, 27, 24, 21, 22, 23, 20],
    [35, 36, 36, 36, 30, 25, 24, 26, 30, 30, 35, 37, 38, 38, 33, 31, 30, 26, 21, 16, 19, 24, 28, 31, 33, 34, 38, 40, 41, 39, 38, 36, 33, 27, 28, 28, 26, 21, 15, 16, 18, 24, 27, 27, 27, 30, 32, 30, 35, 41, 42, 42, 42, 40, 35, 28, 26, 29, 29, 22, 15, 16, 18, 25, 26, 27, 31, 36, 38, 37, 36, 34, 37, 38, 39, 37, 32, 28, 30, 33, 30],
  ];
  const AIRE = 16; // margen para la sombra
  let lista = -1; // afiche que ya tiene hechas sus mitades
  async function prepararMitades() {
    const i = actual, esta = vez, orillas = await Promise.all([fotoSuelta("rasgado-izq.webp"), fotoSuelta("rasgado-der.webp")]);
    if (i !== actual || esta !== vez || !afiches[i].listo || rasgando) return;
    const k = H / 1000, x = [W / 2 - 25 * k, 0];
    // La derecha entra debajo de la izquierda lo justo: cerradas no dejan hueco
    x[1] = x[0] - Math.max(...ORILLAS[1].map((v, j) => v - ORILLAS[0][j] - 10)) * k;
    const respiro = () => new Promise((r) => setTimeout(r, 30)), sigue = () => i === actual && esta === vez && !rasgando;
    for (const [n, m] of mitades.entries()) {
      const desde = n ? x[1] - AIRE : 0, ancho = n ? W - desde : x[0] + 60 * k + AIRE, c = m.getContext("2d");
      m.width = ancho * dpr; m.height = H * dpr;
      Object.assign(m.style, { left: desde + "px", width: ancho + "px" });
      c.scale(dpr, dpr); c.translate(-desde, 0);
      c.save();
      c.beginPath(); c.moveTo(n ? W : 0, 0);
      ORILLAS[n].forEach((v, j) => c.lineTo(x[n] + v * k, (j / 80) * H));
      c.lineTo(n ? W : 0, H); c.clip();
      c.drawImage(afiches[i], 0, 0, W, H);
      c.restore();
      if (orillas[n]) c.drawImage(orillas[n], x[n], 0, orillas[n].width * k, H);
      c.globalCompositeOperation = "destination-over";
      c.shadowColor = "rgb(0 0 0 / .45)"; c.shadowBlur = 12 * dpr;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(m, 0, 0);
      await respiro(); // una por vez, para no trabar
      if (!sigue()) return;
    }
    // Tira del afiche entero: tapa la grieta y se va recogiendo hacia abajo
    const de = x[1] - 24, w = 60 * k + x[0] - x[1] + 48;
    tapa.width = w * dpr; tapa.height = H * dpr;
    Object.assign(tapa.style, { left: de + "px", width: w + "px" });
    tapa.getContext("2d").drawImage(afiches[i], de * dpr, 0, w * dpr, H * dpr, 0, 0, w * dpr, H * dpr);
    lista = i;
  }

  let rasgando = null;
  function mostrar(espera = 0) {
    afiches.forEach((l, i) => l.classList.toggle("visible", i === actual));
    escribir();
    clearTimeout(mostrar.reloj);
    // Los colores de los botones cambian cuando el papel ya se abrió
    if (espera) mostrar.reloj = setTimeout(vestir, espera); else vestir();
  }
  function rasgar(paso) {
    if (N < 2) return;
    rasgando?.acabar(); // si tocan muy rápido, el anterior termina de una vez
    const de = actual;
    actual = (actual + paso + N) % N;
    const quieto = sinMovimiento.matches || lista !== de;
    mostrar(quieto ? 0 : TIEMPOS.rasgar * 550);
    if (quieto) { // sin mitades listas o con "reducir movimiento": solo aparece
      afiches[actual].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      afiches[de].classList.add("debajo");
      setTimeout(() => afiches[de].classList.remove("debajo"), 160);
      return void prepararMitades();
    }
    const T = TIEMPOS.rasgar * 1000, GRIETA = 0.45;
    const caer = (el, s) => el.animate([
      { transform: "none", easing: "cubic-bezier(.6,0,.9,.7)" },
      { offset: GRIETA, transform: `rotate(${-s * 1.5}deg)`, easing: "cubic-bezier(.45,.05,.85,.6)" },
      { transform: `translate(${-s * W * 0.34}px,${H * 1.12}px) rotate(${-s * 27}deg)` },
    ], { duration: T, fill: "both" });
    caja.classList.add("rasgando");
    const animaciones = [
      caer(mitades[0], 1), caer(mitades[1], -1),
      tapa.animate([{ clipPath: "inset(0 0 0 0)", easing: "cubic-bezier(.4,0,.7,1)" }, { offset: GRIETA, clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }], { duration: T, fill: "both" }),
    ];
    const esta = (rasgando = { acabar() {
      if (rasgando !== esta) return;
      rasgando = null; lista = -1;
      caja.classList.remove("rasgando");
      animaciones.forEach((a) => a.cancel());
    } });
    animaciones[0].onfinish = () => { esta.acabar(); setTimeout(prepararMitades, 60); };
  }

  /* ---------- Textos y botones ---------- */
  const puntos = combos.map((c, i) => {
    const b = crear("button", "punto");
    b.setAttribute("aria-label", "Combo " + c.nombre);
    b.onclick = () => i !== actual && rasgar(i - actual);
    $(".martes-puntos").append(b);
    return b;
  });
  const cifras = ["días", "horas", "min", "seg"].map((t) => {
    const p = crear("p"), b = crear("b");
    p.append(b, t);
    $(".cuenta-atras").append(p);
    return b;
  });
  function escribir() {
    const c = combos[actual], normal = COMBOS.normal(c);
    puntos.forEach((p, i) => p.setAttribute("aria-current", i === actual));
    const hay = STOCK.hay({ seccion: "combo", opcion: c.nombre });
    $(".martes-pedir").textContent = hay ? `Pedir ${c.nombre} · ${dinero(c.precio)}` : `Se acabó ${c.nombre}`;
    $(".martes-pedir").setAttribute("aria-disabled", !hay);
    $(".martes-texto").textContent = `Combo ${c.nombre}: ${c.productos.map((p) => `${p.cantidad > 1 ? p.cantidad + " x " : ""}${COMBOS.nombreDe(c, { ...p, opcion: String(p.opcion) })}`).join(", ")}. ${normal > c.precio ? `Precio normal ${dinero(normal)}, ` : ""}Martes Loco ${dinero(c.precio)}`;
  }
  function vestir() {
    seccion.style.setProperty("--afiche", combos[actual].color);
    document.documentElement.style.setProperty("--martes", tintas[actual].letra);
  }
  function verDia() {
    seccion.classList.toggle("hoy", hoy);
    $(".martes-dia").textContent = hoy ? "Solo por hoy" : "Vuelve el martes";
    $(".martes-pedir").hidden = !hoy;
    $(".cuenta-atras").hidden = hoy;
  }
  function tic() {
    if (COMBOS.esHoy() !== hoy) { // cambió el día con la página abierta
      hoy = !hoy;
      verDia();
      medir(true);
      PEDIDO.refrescar();
      if (!hoy && dialogo.open) { dialogo.close(); avisar("Se acabó Martes Loco: vuelve el martes"); }
    }
    if (hoy) return;
    const s = COMBOS.segundosQueFaltan();
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => {
      const t = String(n).padStart(i ? 2 : 1, "0");
      if (cifras[i].textContent !== t) cifras[i].textContent = t;
    });
  }

  document.querySelectorAll("[data-rasga]").forEach((b) => (b.onclick = () => rasgar(+b.dataset.rasga)));
  addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]") || Math.abs(seccion.getBoundingClientRect().top) > innerHeight / 2) return;
    if (e.key === "ArrowRight") rasgar(1);
    if (e.key === "ArrowLeft") rasgar(-1);
  });
  let dedo = null;
  caja.addEventListener("pointerdown", (e) => { if (!e.button) { dedo = e.clientX; caja.setPointerCapture(e.pointerId); } });
  caja.addEventListener("pointermove", (e) => {
    if (dedo === null || Math.abs(e.clientX - dedo) < 36) return;
    rasgar(e.clientX < dedo ? 1 : -1);
    dedo = null; // un arrastre rasga un solo afiche
  });
  for (const t of ["pointerup", "pointercancel"]) caja.addEventListener(t, () => (dedo = null));

  /* ---------- Armar el combo: gaseosas, sabores y aderezos ---------- */
  const dialogo = $(".ventana-combo"), cuerpo = dialogo.querySelector(".ventana-cuerpo"), agregar = $(".agregar-combo");
  let borrador = null; // { combo, unidades }
  const faltaElegir = (u) => (u.seccion === "alitas" ? !u.aderezos : MENU[u.seccion].sabores ? !u.sabor : false);
  dialogo.querySelector(".cerrar").onclick = () => dialogo.close();
  dialogo.addEventListener("click", (e) => e.target === dialogo && dialogo.close());

  // Los que comparten sabores ("2 sabores a elegir") se eligen juntos y cuentan como uno
  const juntas = (u) => { const p = COMBOS.productoDe(borrador.combo, u); return p.sabores ? borrador.unidades.filter((x) => COMBOS.productoDe(borrador.combo, x) === p) : [u]; };
  function revisar() {
    const n = borrador.unidades.filter((u) => faltaElegir(u) && juntas(u)[0] === u).length;
    agregar.setAttribute("aria-disabled", n > 0);
    agregar.textContent = n ? (n === 1 ? "Te falta elegir 1" : `Te falta elegir ${n}`) : `Agregar combo · ${dinero(borrador.combo.precio)}`;
  }
  function irAlQueFalta() {
    const i = borrador.unidades.findIndex(faltaElegir);
    if (i >= 0) cuerpo.querySelector(`[data-unidad="${i}"]`).scrollIntoView({ block: "nearest", behavior: sinMovimiento.matches ? "auto" : "smooth" });
  }
  // Varios sorbetes con pocos sabores: se marcan los sabores y se reparte cuántos de cada uno
  function compartidos(g, u, grupo, limite, sabores) {
    const N = grupo.length, titulo = COMBOS.nombreDe(borrador.combo, u);
    const fila = crear("div", "chips"), reparto = crear("div", "reparto");
    let elegidos = [...new Set(grupo.map((x) => x.sabor).filter(Boolean))].map((s) => [s, grupo.filter((x) => x.sabor === s).length]);
    const partes = () => elegidos.forEach((e, i) => (e[1] = Math.floor(N / elegidos.length) + (i < N % elegidos.length ? 1 : 0)));
    function aplicar() {
      const lista = elegidos.flatMap(([s, n]) => Array(n).fill(s));
      grupo.forEach((x, i) => { if (lista[i]) x.sabor = lista[i]; else delete x.sabor; });
      [...fila.children].forEach((b) => b.setAttribute("aria-pressed", elegidos.some(([s]) => s === b.textContent)));
      reparto.replaceChildren(...(elegidos.length < 2 ? [] : elegidos.map((e, i) => {
        const otro = elegidos[(i + 1) % elegidos.length], r = crear("div", "reparto-fila"), pasos = crear("div", "pasos");
        const boton = (signo, texto, de, a) => {
          const b = crear("button", "", signo);
          b.setAttribute("aria-label", `${texto} ${e[0]}`);
          b.disabled = de[1] < 2; // al menos uno de cada sabor elegido
          b.onclick = () => { de[1]--; a[1]++; aplicar(); reparto.children[i].querySelectorAll("button")[signo === "+" ? 1 : 0].focus(); };
          return b;
        };
        pasos.append(boton("−", "Uno menos de", e, otro), crear("output", "", e[1]), boton("+", "Uno más de", otro, e));
        r.append(crear("span", "", e[0]), pasos);
        return r;
      })));
      revisar();
    }
    g.append(crear("h3", "", `${N} x ${titulo}`), crear("p", "nota", limite === 1 ? "Elige 1 sabor para todos" : `Elige hasta ${limite} sabores`));
    fila.setAttribute("role", "group");
    fila.setAttribute("aria-label", `Sabores: ${titulo}`);
    sabores.filter((s) => s.activo).forEach((s) => {
      const hay = STOCK.hay({ seccion: u.seccion, sabor: s.nombre }), b = crear("button", hay ? "" : "acabado"), bola = crear("i");
      bola.style.background = colorDeBola(s);
      b.append(bola, crear("span", "", s.nombre));
      b.setAttribute("aria-disabled", !hay);
      b.onclick = () => {
        if (!hay && !elegidos.some(([x]) => x === s.nombre)) return avisar(`Se acabó: ${s.nombre}`);
        if (elegidos.some(([x]) => x === s.nombre)) elegidos = elegidos.filter(([x]) => x !== s.nombre);
        else elegidos = [...elegidos.slice(0, limite - 1), [s.nombre, 0]]; // ya completo: cambia el último
        partes();
        aplicar();
      };
      fila.append(b);
    });
    g.append(reparto, fila);
    aplicar();
    return g;
  }
  function armar() {
    const { combo, unidades } = borrador;
    $("#combo-titulo").textContent = combo.nombre;
    cuerpo.replaceChildren();
    const fijos = unidades.filter((u) => u.seccion !== "alitas" && !MENU[u.seccion].sabores).map((u) => COMBOS.nombreDe(combo, u));
    if (fijos.length) cuerpo.append(crear("p", "combo-trae", "Trae " + [...new Set(fijos)].map((n) => { const k = fijos.filter((x) => x === n).length; return (k > 1 ? k + " x " : "") + n; }).join(", ")));
    if (combo.productos.some((p) => p.porConfirmar)) cuerpo.append(crear("p", "nota combo-duda", "Tamaño de lo que va gratis: por confirmar"));
    unidades.forEach((u, i) => {
      const { sabores } = MENU[u.seccion];
      if (u.seccion !== "alitas" && !sabores) return;
      const g = crear("section", "combo-grupo"), iguales = unidades.filter((x) => x.seccion === u.seccion && x.opcion === u.opcion);
      g.dataset.unidad = i;
      const limite = COMBOS.productoDe(combo, u).sabores;
      if (limite) return void (juntas(u)[0] === u && cuerpo.append(compartidos(g, u, juntas(u), limite, sabores)));
      g.append(crear("h3", "", COMBOS.nombreDe(combo, u) + (iguales.length > 1 ? ` (${iguales.indexOf(u) + 1} de ${iguales.length})` : "")));
      if (u.seccion === "alitas") {
        g.append(crear("p", "nota", u.aderezos ? PEDIDO.detalle(u) : "Elige con qué aderezos las quieres"));
        const b = crear("button", "boton-grande banar-combo", u.aderezos ? "Cambiar aderezos" : "Arma tus alitas");
        b.onclick = () => {
          dialogo.close();
          irASeccion("alitas");
          elegirAlitas(u.opcion, { nombre: combo.nombre, volver(aderezos) {
            if (aderezos) u.aderezos = aderezos;
            irAMartes();
            if (hoy) abrir();
          } });
        };
        g.append(b);
      } else {
        const fila = crear("div", u.seccion === "gaseosa" ? "botellas" : "chips");
        fila.setAttribute("role", "group");
        fila.setAttribute("aria-label", g.firstChild.textContent);
        sabores.filter((s) => s.activo).forEach((s) => {
          const hay = STOCK.hay({ ...u, sabor: s.nombre }), b = crear("button", (u.seccion === "gaseosa" ? "botella" : "") + (hay ? "" : " acabado"));
          if (u.seccion === "gaseosa") b.append(miniatura({ ...u, sabor: s.nombre }));
          else { const bola = crear("i"); bola.style.background = colorDeBola(s); b.append(bola); }
          b.append(crear("span", "", hay || u.seccion !== "gaseosa" ? s.nombre : "Se acabó"));
          b.setAttribute("aria-pressed", u.sabor === s.nombre);
          b.setAttribute("aria-disabled", !hay);
          b.onclick = () => {
            if (!hay) return avisar(`Se acabó: ${s.nombre}`);
            const primera = !u.sabor;
            u.sabor = s.nombre;
            [...fila.children].forEach((x) => x.setAttribute("aria-pressed", x === b));
            revisar();
            if (primera) irAlQueFalta();
          };
          fila.append(b);
        });
        g.append(fila);
      }
      cuerpo.append(g);
    });
    revisar();
  }
  function abrir() { armar(); dialogo.showModal(); cuerpo.scrollTop = 0; }
  $(".martes-pedir").onclick = () => {
    if (!COMBOS.esHoy()) return tic();
    const combo = combos[actual];
    if (!STOCK.hay({ seccion: "combo", opcion: combo.nombre })) return avisar(`Hoy ya no queda para el combo ${combo.nombre}`);
    if (borrador?.combo !== combo) borrador = { combo, unidades: COMBOS.unidades(combo) };
    if (borrador.unidades.some((u) => u.seccion === "alitas" || MENU[u.seccion].sabores)) return abrir();
    sumar();
  };
  function sumar() {
    const p = { seccion: "combo", opcion: borrador.combo.nombre, elegidos: borrador.unidades }, lado = Math.min(W * 0.6, 260);
    if (!alcanza(p)) return;
    borrador = null;
    if (dialogo.open) dialogo.close();
    agregarAlPedido(p, miniatura(p), { left: innerWidth / 2 - lado / 2, top: innerHeight * 0.42 - lado / 2, width: lado, height: lado });
  }
  agregar.onclick = () => (borrador.unidades.some(faltaElegir) ? irAlQueFalta() : COMBOS.esHoy() ? sumar() : tic());

  /* ---------- Inicio ---------- */
  STOCK.alCambiar(() => { escribir(); if (dialogo.open && borrador) armar(); });
  verDia();
  mostrar();
  tic();
  setInterval(tic, 1000);
  medir();
  tenir();
  new ResizeObserver(() => { medir(); tenir(); }).observe(caja);
  // Se dibuja cuando falta poco para verla
  const ojo = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return;
    ojo.disconnect();
    cerca = true;
    pintarTodo();
  }, { rootMargin: "120% 0px" });
  ojo.observe(seccion);
})();
