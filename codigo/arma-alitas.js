/* ARMA TUS ALITAS
   El pedido (cuántas de cada aderezo) cambia al instante con cada toque.
   El dibujo lo sigue a su ritmo: por eso tocar rápido no pierde toques. */
(() => {
  const $ = (s) => document.querySelector(s);
  const seccion = $(".banar"), zona = $(".bandeja"), lienzo = $(".banar-lienzo"), g = lienzo.getContext("2d");
  const botonAgregar = $(".agregar-alitas"), botonCinco = $(".de-cinco");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const { opciones } = MENU.alitas;
  const aderezos = MENU.alitas.aderezos.filter((a) => a.activo);
  const dinero = (n) => "$" + n.toFixed(2);
  const DESDE_GRUPOS = 15; // con esta cantidad o más se baña de 5 en 5
  // Columnas y filas de la bandeja según cuántas alitas hay
  const REJILLA = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 10: [5, 2], 15: [5, 3], 20: [5, 4], 30: [6, 5] };

  /* ---------- Colores ---------- */
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mezclar = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const css = (c) => `rgb(${c.map(Math.round).join(" ")})`;
  const claro = ([r, v, a]) => r * 0.299 + v * 0.587 + a * 0.114 > 125;
  const FONDO = rgb("#fbd25f");
  aderezos.forEach((a) => {
    a.rgb = rgb(a.color);
    a.tinta = claro(a.rgb) ? "#2c1206" : "#fff6df";
  });

  /* ---------- Pedido ---------- */
  let opcion = null, total = 0, alitas = [], orden = [], ultimo = 0, deCinco = true, completo = false, visto = false;
  const cuantas = (k) => alitas.filter((a) => a.salsa === k).length;
  const faltan = () => alitas.filter((a) => a.salsa === null).length;
  const paso = () => (total >= DESDE_GRUPOS && deCinco ? 5 : 1);

  const quedaSalsa = (k) => STOCK.quedan("aderezos/" + aderezos[k].nombre) > 0;
  function sumar(k, n) {
    if (!quedaSalsa(k)) return 0;
    const libres = alitas.filter((a) => a.salsa === null).sort((a, b) => a.lugar - b.lugar).slice(0, n);
    libres.forEach((a) => { a.salsa = k; pomos[k].cola.push(a); });
    ultimo = k;
    return libres.length;
  }
  function restar(k, n) {
    alitas.filter((a) => a.salsa === k).sort((a, b) => b.lugar - a.lugar).slice(0, n).forEach((a) => {
      soltar(a);
      a.salsa = null;
    });
  }
  // El pomo se olvida de esta alita, esté en su fila o a medio bañar
  function soltar(a) {
    const p = pomos[a.salsa];
    if (!p) return;
    p.cola = p.cola.filter((x) => x !== a);
    if (p.actual === a) p.actual = p.chorro = null;
    if (p.hilo?.a === a) p.hilo = null;
  }
  function aplicar(metas) {
    metas.forEach((m, k) => restar(k, Math.max(0, cuantas(k) - m)));
    metas.forEach((m, k) => sumar(k, m - cuantas(k)));
    actualizar();
  }

  function elegir(o) {
    if (o === opcion) return;
    opcion = o;
    total = parseInt(o.id, 10);
    // Si ahora son menos, se conservan primero las que ya tienen salsa
    alitas.sort((a, b) => a.lugar - b.lugar);
    for (const a of alitas.splice(total)) {
      soltar(a);
      if (visto && !sinMovimiento.matches) saliendo.push(Object.assign(a, { sale: 0 }));
    }
    for (let nuevas = 0; alitas.length < total; nuevas++) {
      const i = alitas.length;
      alitas.push({ salsa: null, lugar: i, tipo: i % 3, giro: ((i * 47) % 50) - 25, capa: null, debajo: null, p: 0, sentido: 0,
        nueva: true, espera: nuevas * Math.min(TIEMPOS.entreAlitas, 0.7 / total), cae: 0, alto: 9999, aplasta: 0, vAplasta: 0, sacude: 0, brillo: 0, tiembla: 0 });
    }
    actualizar();
  }

  function actualizar() {
    // Cada aderezo ocupa lugares seguidos; las que faltan van al final
    orden = orden.filter((k) => cuantas(k));
    aderezos.forEach((_, k) => { if (cuantas(k) && !orden.includes(k)) orden.push(k); });
    const puesto = (a) => (a.salsa === null ? 99 : orden.indexOf(a.salsa));
    alitas.sort((a, b) => puesto(a) - puesto(b) || a.lugar - b.lugar).forEach((a, i) => (a.lugar = i));
    ubicar();

    const f = faltan(), listas = total - f;
    $(".faltan").textContent = f === 0 ? "¡Todas bañadas!" : f === 1 ? "Te falta 1 por bañar" : `Te faltan ${f} por bañar`;
    contarPrecio(opcion.precio);
    [...$(".cantidades").children].forEach((b, i) => b.setAttribute("aria-pressed", opciones[i] === opcion));
    $(".limpiar").hidden = !listas;
    botonCinco.hidden = total < DESDE_GRUPOS;
    botonCinco.textContent = deCinco ? "De 5 en 5" : "De 1 en 1";
    aderezos.forEach((a, k) => {
      const n = cuantas(k), p = pomos[k], de = paso();
      p.numero.textContent = n;
      p.mas.textContent = de > 1 ? "+" + de : "+";
      p.menos.textContent = de > 1 ? "−" + de : "−";
      p.mas.setAttribute("aria-label", `Bañar ${de} con ${a.nombre}`);
      p.menos.setAttribute("aria-label", `Quitar ${de} de ${a.nombre}`);
      const si = quedaSalsa(k);
      p.mas.setAttribute("aria-disabled", f === 0 || !si);
      p.caja.classList.toggle("acabado", !si);
      p.nombre.textContent = si ? a.corto : "Se acabó";
      p.menos.setAttribute("aria-disabled", n === 0);
    });
    if (alitas.some((a) => a.salsa === null || a.capa !== a.salsa)) terminar(false); // aún hay salsa por caer

    let tinte = FONDO;
    if (listas) {
      const media = [0, 1, 2].map((i) => aderezos.reduce((s, a, k) => s + a.rgb[i] * cuantas(k), 0) / listas);
      tinte = mezclar(FONDO, media, 0.2 + (0.3 * listas) / total);
    }
    seccion.style.setProperty("--fondo", css(tinte));
    etiquetar();
    arrancar();
  }

  // Alitas de un combo de Martes Loco: la cantidad queda fija y al terminar vuelven al combo
  let paraCombo = null;
  function terminar(si) {
    completo = si;
    const alcanzan = paraCombo || STOCK.quedan("alitas") >= total;
    botonAgregar.setAttribute("aria-disabled", !si || !alcanzan);
    botonAgregar.textContent = !alcanzan ? (STOCK.quedan("alitas") > 0 ? `Solo quedan ${STOCK.quedan("alitas")} alitas` : "Se acabaron las alitas") : si && paraCombo ? "Listo, volver a mi combo" : si ? `Agregar ${total} alitas · ${dinero(opcion.precio)}` : "Baña todas para agregar";
  }

  let precio = 0, cuadroPrecio = 0, metaPrecio = null;
  function contarPrecio(hasta) {
    if (hasta === metaPrecio) return;
    metaPrecio = hasta;
    cancelAnimationFrame(cuadroPrecio);
    const desde = precio, inicio = performance.now();
    const dar = (t) => {
      const k = sinMovimiento.matches ? 1 : Math.min(1, Math.max(0, (t - inicio) / 400));
      precio = desde + (hasta - desde) * (1 - (1 - k) ** 3);
      $(".banar-precio").textContent = dinero(precio);
      if (k < 1) cuadroPrecio = requestAnimationFrame(dar);
    };
    dar(inicio);
  }

  /* ---------- Botones ---------- */
  opciones.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = parseInt(o.id, 10);
    b.setAttribute("aria-label", `${o.nombre}, ${dinero(o.precio)}`);
    b.onclick = () => elegir(o);
    $(".cantidades").append(b);
  });

  // Un toque hace uno; dejar presionado repite
  function repetible(boton, accion) {
    let reloj = 0, repitio = false;
    const parar = () => { clearInterval(reloj); clearTimeout(reloj); reloj = 0; };
    boton.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      parar();
      repitio = false;
      reloj = setTimeout(() => {
        repitio = true;
        accion();
        reloj = setInterval(accion, TIEMPOS.repetirBano * 1000);
      }, 350);
    });
    for (const t of ["pointerup", "pointercancel", "pointerleave"]) boton.addEventListener(t, parar);
    boton.addEventListener("contextmenu", (e) => e.preventDefault());
    boton.addEventListener("click", () => { if (!repitio) accion(true); repitio = false; });
  }

  const pomos = aderezos.map((a, k) => {
    const caja = document.createElement("div");
    caja.className = "pomo";
    caja.style.setProperty("--salsa", a.color);
    caja.style.setProperty("--tinta", a.tinta);
    caja.innerHTML = '<canvas aria-hidden="true"></canvas><p><b></b></p><button type="button" class="mas"></button><button type="button" class="menos"></button>';
    const nombre = caja.querySelector("p").appendChild(document.createElement("span"));
    $(".pomos").append(caja);
    const p = { caja, nombre, numero: caja.querySelector("b"), mas: caja.querySelector(".mas"), menos: caja.querySelector(".menos"), quieto: caja.querySelector("canvas"),
      cola: [], actual: null, t: 0, libre: 0, fuera: false, x: 0, y: 0, giro: 0, talla: 64, hilo: null };
    repetible(p.mas, (toque) => {
      if (sumar(k, paso())) actualizar();
      else if (toque) avisar(!quedaSalsa(k) ? `Se acabó: ${a.nombre}` : `Ya están bañadas las ${total}. Quita una con − para cambiarla`);
    });
    repetible(p.menos, () => { if (cuantas(k)) { restar(k, paso()); actualizar(); } });
    return p;
  });

  $(".limpiar").onclick = () => aplicar(aderezos.map(() => 0));
  botonCinco.onclick = () => { deCinco = !deCinco; actualizar(); };

  const A = aderezos.length;
  const conStock = () => aderezos.map((_, k) => k).filter(quedaSalsa);
  const atajos = {
    // Si ya están todas iguales, pasa al siguiente aderezo
    iguales() {
      const hay = conStock();
      if (!hay.length) return;
      const k = hay.includes(ultimo) && cuantas(ultimo) !== total ? ultimo : hay.find((i) => i > ultimo) ?? hay[0];
      aplicar(aderezos.map((_, i) => (i === k ? total : 0)));
      ultimo = k;
    },
    parejo() {
      const hay = conStock(), n = hay.length;
      aplicar(aderezos.map((_, i) => { const j = hay.indexOf(i); return j < 0 ? 0 : Math.floor(total / n) + (j < total % n ? 1 : 0); }));
    },
    sorpresa() {
      if (!conStock().length) return;
      const antes = aderezos.map((_, k) => cuantas(k)).join();
      let metas, intentos = 0;
      do {
        metas = aderezos.map(() => 0);
        const peso = metas.map((_, k) => (quedaSalsa(k) ? Math.random() ** 2 + 0.05 : 0)), suma = peso.reduce((a, b) => a + b);
        for (let i = 0; i < total; i++) {
          let r = Math.random() * suma, k = 0;
          while (k < A - 1 && (r -= peso[k]) > 0) k++;
          while (!peso[k]) k--; // por redondeo, que no caiga en uno acabado
          metas[k]++;
        }
      } while (metas.join() === antes && ++intentos < 20);
      aplicar(metas);
    },
  };
  document.querySelectorAll("[data-atajo]").forEach((b) => (b.onclick = () => atajos[b.dataset.atajo]()));
  botonAgregar.onclick = () => {
    if (!completo) return avisar($(".faltan").textContent);
    const elegidos = Object.fromEntries(aderezos.map((a, k) => [a.nombre, cuantas(k)]).filter(([, n]) => n));
    if (paraCombo) {
      const { volver } = paraCombo;
      elegirAlitas(opcion.id);
      return volver(elegidos);
    }
    // Vuela una copia de la bandeja tal como quedó
    const y = zona.offsetTop, h = B.y + B.h - y, r = lienzo.getBoundingClientRect();
    const copia = lienzoDe(B.w * dpr, h * dpr, (c) => c.drawImage(lienzo, -B.x * dpr, -y * dpr));
    const producto = { seccion: "alitas", opcion: opcion.id, aderezos: elegidos };
    agregarAlPedido(producto, copia, { left: r.left + B.x, top: r.top + y, width: B.w, height: h });
  };

  /* ---------- Medidas ---------- */
  let W = 0, H = 0, dpr = 1, calidad = 1, lentos = 0, B = { x: 0, y: 0, w: 1, h: 1 };
  function medir() {
    if (!seccion.clientWidth) return; // está oculta
    if (!W) alitas.forEach((a) => (a.nueva = true));
    W = seccion.clientWidth; H = seccion.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, W > 600 ? 1.5 : 2) * calidad;
    lienzo.width = W * dpr; lienzo.height = H * dpr;
    lienzo.style.width = W + "px"; lienzo.style.height = H + "px";
    const alto = zona.clientHeight, h = Math.min((alto - 14) * 0.76, Math.min(W - 12, 560) * 0.74), w = Math.min(W - 12, 560, h / 0.4);
    B = { x: (W - w) / 2, y: zona.offsetTop + alto - 14 - h, w, h };
    for (const p of pomos) {
      p.casaX = p.caja.offsetLeft - $(".pomos").scrollLeft + p.quieto.offsetLeft - p.caja.offsetLeft + 13;
      p.casaY = p.caja.offsetTop;
      if (p.caja.offsetParent !== seccion) p.casaY += $(".pomos").offsetTop;
    }
    ubicar();
    etiquetar();
    arrancar();
  }

  const PISO = (v) => ({ y: 0.2 + 0.68 * v, medio: 0.365 + 0.085 * v });
  function ubicar() {
    const [C, F] = REJILLA[total] || [Math.ceil(Math.sqrt(total * 1.4)), Math.ceil(total / Math.ceil(Math.sqrt(total * 1.4)))];
    const talla = Math.min(((B.w * 0.82) / C) * 1.3, ((B.h * 0.68) / F) * (F > 3 ? 1.8 : 1.42), B.w * 0.33);
    for (const a of alitas) {
      const c = Math.floor(a.lugar / F), f = a.lugar % F, v = (f + 0.5) / F, piso = PISO(v);
      const corre = (f % 2 ? 0.12 : -0.12) / C; // filas alternadas, más natural
      a.metaX = B.x + B.w * (0.5 + (((c + 0.5) / C + corre) * 2 - 1) * piso.medio);
      a.metaY = B.y + B.h * piso.y - talla * 0.05;
      a.metaTalla = talla * (0.92 + 0.14 * v);
      if (a.nueva || sinMovimiento.matches) { a.x = a.metaX; a.y = a.metaY; a.talla = a.metaTalla; a.nueva = false; }
    }
  }

  const etiquetas = aderezos.map((a) => {
    const s = document.createElement("span");
    s.style.background = a.color;
    s.style.color = a.tinta;
    $(".etiquetas").append(s);
    return s;
  });
  function etiquetar() {
    const visibles = orden.map((k) => {
      const grupo = alitas.filter((a) => a.salsa === k), s = etiquetas[k];
      s.textContent = `${grupo.length} ${aderezos[k].corto}`;
      return { s, ancho: s.offsetWidth, x: grupo.reduce((t, a) => t + a.metaX, 0) / grupo.length };
    });
    // Que no se tapen entre sí ni se salgan de la pantalla
    let limite = 6;
    for (const e of visibles) { e.izq = Math.max(limite, e.x - e.ancho / 2); limite = e.izq + e.ancho + 5; }
    limite = W - 6;
    for (const e of [...visibles].reverse()) { e.izq = Math.min(e.izq, limite - e.ancho); limite = e.izq - 5; }
    const y = B.y + B.h - zona.offsetTop - 13;
    etiquetas.forEach((s, k) => (s.style.opacity = orden.includes(k) ? 1 : 0));
    visibles.forEach((e) => (e.s.style.transform = `translate(${e.izq - zona.offsetLeft}px,${y}px)`));
  }

  /* ---------- Fotos: se tiñen una sola vez ---------- */
  const fotos = {};
  const cargar = (nombre) => new Promise((listo) => {
    const img = new Image();
    img.onload = () => listo((fotos[nombre] = img));
    img.onerror = () => { console.warn("Falta la foto /fotos/" + nombre); listo(); };
    img.src = "fotos/" + nombre;
  });
  const lienzoDe = (w, h, dibujar) => {
    const l = document.createElement("canvas");
    l.width = w; l.height = h;
    dibujar(l.getContext("2d"), l);
    return l;
  };
  let crudas = [], banadas = [];
  function tenir() {
    const chica = (img) => lienzoDe(300, Math.round((300 * img.height) / img.width), (c, l) => c.drawImage(img, 0, 0, l.width, l.height));
    const ALITAS = [1, 2, 3].map((n) => fotos[`alita-${n}.webp`]).filter(Boolean);
    crudas = ALITAS.map(chica);
    banadas = aderezos.map((a) => ALITAS.map((f) => chica(banarAlita(f, a.color))));
    const pomo = fotos["pomo.webp"];
    if (pomo) aderezos.forEach((a, k) => {
      const l = (pomos[k].dibujo = lienzoDe(pomo.width, pomo.height, (c) => {
        c.drawImage(pomo, 0, 0);
        c.globalCompositeOperation = "multiply";
        c.fillStyle = css(mezclar(a.rgb, [255, 255, 255], 0.08));
        c.fillRect(0, 0, pomo.width, pomo.height);
        c.globalCompositeOperation = "destination-in";
        c.drawImage(pomo, 0, 0);
      }));
      const q = pomos[k].quieto;
      q.width = 78; q.height = 192;
      const h = Math.min(192, (78 * l.height) / l.width), w = (h * l.width) / l.height;
      q.getContext("2d").drawImage(l, (78 - w) / 2, 192 - h, w, h);
    });
  }
  const mancha = (color) => lienzoDe(64, 64, (c) => {
    const d = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgb(${color} / 1)`); d.addColorStop(0.5, `rgb(${color} / .5)`); d.addColorStop(1, `rgb(${color} / 0)`);
    c.fillStyle = d;
    c.fillRect(0, 0, 64, 64);
  });
  const SOMBRA = mancha("25 8 0"), HUMO = mancha("255 255 255");

  /* ---------- Movimiento ---------- */
  let cuadro = 0, antes = 0, saliendo = [], gotas = [], golpe = 0, vGolpe = 0, papas = 0, vPapas = 0, papasPuestas = false, cargado = false;
  function arrancar() {
    if (!cargado || !visto) return;
    if (sinMovimiento.matches) return quieto();
    if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(seguir); }
  }
  // Con "reducir movimiento" se ve directo el resultado
  function quieto() {
    pomos.forEach((p) => (p.cola = []));
    for (const a of alitas) { a.alto = 0; a.cae = 1; a.capa = a.salsa; a.p = a.salsa === null ? 0 : 1; }
    papasPuestas = faltan() === 0;
    papas = 0;
    if (papasPuestas && !completo) terminar(true);
    dibujar();
  }
  const acercar = (de, a, k, dt) => de + (a - de) * (1 - Math.exp(-k * dt));

  function empezarBano(a, k) {
    a.debajo = a.capa !== null && a.p > 0.5 ? a.capa : null;
    a.capa = k; a.p = 0; a.sentido = 1;
  }
  function alCubrir(a) {
    a.sacude = a.brillo = 1;
    const efecto = aderezos[a.capa].efecto, color = aderezos[a.capa].color, r = a.talla;
    if (gotas.length > 70) return; // tope para celulares modestos
    if (efecto === "humo") {
      a.tiembla = 1;
      for (let i = 0; i < 4; i++) gotas.push({ tipo: "humo", x: a.x + (Math.random() - 0.5) * r * 0.6, y: a.y - r * 0.15, vx: (Math.random() - 0.5) * 14, vy: -34 - Math.random() * 26, r: r * 0.16, vida: -i * 0.14, dura: 1.1 });
    } else if (efecto === "salpica") {
      for (let i = 0; i < 7; i++) {
        const d = Math.PI * (1.08 + (i / 6) * 0.84);
        gotas.push({ tipo: "gota", color, x: a.x, y: a.y - r * 0.2, vx: Math.cos(d) * (70 + Math.random() * 90), vy: Math.sin(d) * (90 + Math.random() * 110), g: 620, r: 1.8 + Math.random() * 2.6, vida: 0, dura: 0.6 });
      }
    } else if (efecto === "gotea") {
      for (let i = 0; i < 2; i++) gotas.push({ tipo: "cae", color, x: a.x + (i ? 0.2 : -0.17) * r, y: a.y + r * 0.27, vx: 0, vy: 12, g: 170, r: 2.6, vida: -i * 0.12, dura: 0.55 });
    }
  }

  function moverPomo(p, k, dt) {
    if (p.hilo && (p.hilo.t += dt * 2.2) >= 1) p.hilo = null;
    if (!p.actual && p.cola.length) {
      p.actual = p.cola.shift();
      p.t = 0;
      p.libre = 0;
      if (!p.fuera) {
        p.fuera = true;
        Object.assign(p, { x: p.casaX, y: p.casaY, giro: 0, talla: 64 });
        p.caja.classList.add("fuera");
      }
    }
    if (!p.fuera) return;
    const a = p.actual, prisa = p.cola.length;
    if (a) {
      const cima = a.y - a.talla * 0.4;
      const lado = a.x > W / 2 ? 1 : -1; // el pomo se inclina hacia el centro
      p.x = acercar(p.x, a.x + lado * 4, 17 + prisa * 3, dt);
      p.y = acercar(p.y, cima - 26, 17 + prisa * 3, dt);
      p.giro = acercar(p.giro, lado * 2.62, 15, dt);
      p.talla = acercar(p.talla, 122, 12, dt);
      p.t += dt;
      const cerca = Math.hypot(p.x - a.x, p.y - cima + 26) < 16;
      if (!p.chorro && a.alto <= 0 && (cerca || p.t > 0.3)) { p.chorro = a; p.t = 0; empezarBano(a, k); }
      // Con varias en fila, el pomo pasa de una a otra sin esperar
      if (p.chorro && p.t > Math.max(0.05, TIEMPOS.banoAlita / (1 + prisa * 0.7))) {
        if (aderezos[k].efecto === "hilo" && !prisa) p.hilo = { a, t: 0 };
        p.actual = p.chorro = null;
      }
    } else if ((p.libre += dt) > 0.16) {
      p.x = acercar(p.x, p.casaX, 11, dt);
      p.y = acercar(p.y, p.casaY, 11, dt);
      p.giro = acercar(p.giro, 0, 12, dt);
      p.talla = acercar(p.talla, 64, 11, dt);
      if (Math.hypot(p.x - p.casaX, p.y - p.casaY) < 2 && Math.abs(p.giro) < 0.04) { p.fuera = false; p.caja.classList.remove("fuera"); }
    }
  }

  function seguir(ahora) {
    const dt = Math.min(0.04, Math.max(0.001, (ahora - antes) / 1000));
    antes = ahora;
    let vivo = false;
    // Si el celular se queda corto, se dibuja con menos detalle para seguir fluido
    lentos = dt > 0.026 ? lentos + 1 : Math.max(0, lentos - 1);
    if (lentos > 14 && calidad > 0.6) { calidad *= 0.78; lentos = 0; medir(); }

    for (const a of alitas) {
      if (a.cae < 1) {
        vivo = true;
        if ((a.espera -= dt) <= 0) {
          a.cae = Math.min(1, a.cae + dt / TIEMPOS.caidaAlita);
          if (a.cae === 1) { vGolpe += 260 / Math.sqrt(total) + 20; a.vAplasta = 5; }
        }
        a.alto = (a.y + a.talla) * (1 - a.cae ** 2);
      }
      a.x = acercar(a.x, a.metaX, 13, dt);
      a.y = acercar(a.y, a.metaY, 13, dt);
      a.talla = acercar(a.talla, a.metaTalla, 11, dt);
      if (Math.abs(a.x - a.metaX) + Math.abs(a.y - a.metaY) + Math.abs(a.talla - a.metaTalla) > 0.3) vivo = true;
      // Perdió su salsa: se retira de abajo hacia arriba
      if (a.salsa === null && a.capa !== null && a.sentido >= 0) { a.sentido = -1; a.debajo = null; }
      if (a.sentido) {
        vivo = true;
        a.p += (a.sentido * dt) / (a.sentido > 0 ? TIEMPOS.banoAlita : 0.22);
        if (a.p >= 1) { a.p = 1; a.sentido = 0; a.debajo = null; alCubrir(a); }
        else if (a.p <= 0) { a.p = 0; a.sentido = 0; a.capa = null; }
      }
      a.vAplasta += (-a.aplasta * 420 - a.vAplasta * 17) * dt;
      a.aplasta += a.vAplasta * dt;
      a.sacude = Math.max(0, a.sacude - dt / 0.3);
      a.brillo = Math.max(0, a.brillo - dt / 0.45);
      a.tiembla = Math.max(0, a.tiembla - dt / 0.8);
      if (a.sacude || a.brillo || a.tiembla || Math.abs(a.aplasta) + Math.abs(a.vAplasta) > 0.01) vivo = true;
    }
    saliendo = saliendo.filter((a) => (a.sale += dt / 0.28) < 1);
    pomos.forEach((p, k) => { moverPomo(p, k, dt); if (p.fuera || p.hilo) vivo = true; });
    gotas = gotas.filter((o) => {
      if ((o.vida += dt) > 0) { o.vy += (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
      return o.vida < o.dura;
    });
    if (saliendo.length || gotas.length) vivo = true;

    // Todas cubiertas: caen las papas y la bandeja salta
    const listas = alitas.length > 0 && alitas.every((a) => a.salsa !== null && a.capa === a.salsa && a.p === 1);
    if (listas && !papasPuestas) { papasPuestas = true; papas = B.y + B.h; vPapas = 0; }
    if (!listas && papasPuestas && faltan()) { papasPuestas = false; }
    if (papasPuestas && papas > 0) {
      vivo = true;
      vPapas += 5200 * dt;
      if ((papas -= vPapas * dt) <= 0) {
        papas = 0;
        vGolpe = -430;
        alitas.forEach((a) => (a.vAplasta = 4));
        terminar(true);
      }
    }
    if (listas && papasPuestas && papas === 0 && !completo) terminar(true);

    vGolpe += (-golpe * 520 - vGolpe * 15) * dt;
    golpe += vGolpe * dt;
    if (Math.abs(golpe) + Math.abs(vGolpe) > 0.3) vivo = true; else golpe = vGolpe = 0;

    dibujar(ahora / 1000);
    cuadro = vivo ? requestAnimationFrame(seguir) : 0;
  }

  /* ---------- Dibujo ---------- */
  function dibujarAlita(a, t) {
    const s = a.talla, img = crudas[a.tipo % crudas.length];
    if (!img) return;
    const h = (s * img.height) / img.width, alto = a.alto, sale = a.sale || 0;
    if (alto > a.y + s) return;
    const y = a.y + golpe - alto + sale * sale * 160;
    g.globalAlpha = 1 - sale;
    if (alto < 150) {
      g.globalAlpha *= (1 - alto / 150) * 0.62;
      g.drawImage(SOMBRA, a.x - s * 0.56, a.y + golpe + h * 0.02, s * 1.14, h * 0.62);
      g.globalAlpha = 1 - sale;
    }
    g.save();
    g.translate(a.x + (a.tiembla ? Math.sin(t * 75 + a.lugar) * 1.6 * a.tiembla : 0), y);
    const giro = (a.giro * Math.PI) / 180 + (a.sacude ? Math.sin(a.sacude * 19) * 0.13 * a.sacude : 0) + (alto > 0 ? alto * 0.002 : 0);
    const forma = () => { g.scale(1 + a.aplasta * 0.7, 1 - a.aplasta); g.rotate(giro); };
    const pinta = (i) => g.drawImage(i, -s / 2, -h / 2, s, h);
    g.save();
    forma();
    pinta(a.capa !== null && a.p === 1 ? banadas[a.capa][a.tipo] : a.debajo !== null ? banadas[a.debajo][a.tipo] : img);
    if (a.brillo && a.capa !== null) {
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.4 * a.brillo;
      pinta(banadas[a.capa][a.tipo]);
    }
    g.restore();
    if (a.capa !== null && a.p < 1) {
      // La salsa baja con el borde ondulado
      const r = s * 0.72, borde = -r + 2 * r * a.p;
      g.beginPath();
      g.moveTo(-r, -r);
      g.lineTo(r, -r);
      for (let i = 0; i <= 8; i++) g.lineTo(r - (i / 4) * r, borde + Math.sin(i * 2.1 + a.lugar) * s * 0.07);
      g.closePath();
      g.clip();
      forma();
      pinta(banadas[a.capa][a.tipo]);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  function chorro(x1, y1, x2, y2, grosor, color, curva) {
    g.strokeStyle = color;
    g.lineWidth = grosor;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(x1 + curva, (y1 + y2) / 2, x2, y2);
    g.stroke();
  }

  function dibujar(t = 0) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const bandeja = fotos["bandeja.webp"], fritas = fotos["papas-sueltas.webp"];
    g.globalAlpha = 0.6;
    g.drawImage(SOMBRA, B.x - B.w * 0.04, B.y + B.h * 0.72, B.w * 1.08, B.h * 0.42);
    g.globalAlpha = 1;
    if (bandeja) g.drawImage(bandeja, B.x, B.y + golpe, B.w, B.h);
    if (papasPuestas && fritas) {
      const cabe = B.y + B.h * 0.42 - zona.offsetTop - 4; // sin tapar los botones de arriba
      const w = Math.min(B.w * 0.64, (cabe * fritas.width) / fritas.height), h = (w * fritas.height) / fritas.width;
      g.drawImage(fritas, B.x + (B.w - w) / 2, B.y + B.h * 0.42 - h + golpe * 1.3 - papas, w, h);
    }
    [...saliendo, ...alitas].sort((a, b) => a.y - b.y).forEach((a) => dibujarAlita(a, t));

    for (const o of gotas) {
      if (o.vida <= 0) continue;
      const k = o.vida / o.dura;
      if (o.tipo === "humo") {
        const r = o.r * (1 + k * 2.4);
        g.globalAlpha = 0.6 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.1));
        g.drawImage(HUMO, o.x - r + Math.sin(k * 6 + o.r) * 4, o.y - r, r * 2, r * 2);
      } else {
        g.globalAlpha = Math.min(1, (1 - k) * 3);
        g.fillStyle = o.color;
        g.beginPath();
        g.ellipse(o.x, o.y + golpe, o.r, o.tipo === "cae" ? o.r * 1.9 : o.r, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    pomos.forEach((p, k) => {
      if (!p.fuera || !p.dibujo) return;
      const { color } = aderezos[k], w = (p.talla * p.dibujo.width) / p.dibujo.height;
      if (p.chorro) chorro(p.x, p.y, p.chorro.x, p.chorro.y - p.chorro.talla * (0.3 - 0.4 * p.chorro.p), 7 + Math.sin(t * 40) * 1.2, color, Math.sin(t * 22) * 3);
      if (p.hilo) chorro(p.x, p.y, p.hilo.a.x, p.hilo.a.y - p.hilo.a.talla * 0.1, 4.5 * (1 - p.hilo.t) + 0.6, color, Math.sin(p.hilo.t * 5) * 16);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.giro);
      g.drawImage(p.dibujo, -w / 2, 0, w, p.talla);
      g.restore();
    });
  }

  /* ---------- Inicio ---------- */
  window.elegirAlitas = (id, combo = null) => {
    paraCombo = combo;
    seccion.classList.toggle("para-combo", !!combo);
    if (combo) $(".alitas-combo span").textContent = `Para tu combo ${combo.nombre}`;
    elegir(opciones.find((o) => o.id === id));
    terminar(completo);
    medir();
  };
  $(".alitas-combo button").onclick = () => { const { volver } = paraCombo; elegirAlitas(opcion.id); volver(null); };
  seccion.addEventListener("mostrar", medir);
  window.addEventListener("resize", () => { if (seccion.clientWidth !== W || seccion.clientHeight !== H) medir(); });
  STOCK.alCambiar(() => { const si = completo; actualizar(); terminar(si); });
  $(".pomos").addEventListener("scroll", medir, { passive: true });
  sinMovimiento.addEventListener("change", arrancar);
  elegir(opciones.find((o) => o.id === "6") || opciones[0]);
  medir();
  document.fonts.ready.then(medir);
  // Las alitas caen cuando la sección aparece
  const ojo = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return;
    ojo.disconnect();
    visto = true;
    arrancar();
  }, { threshold: 0.45 });
  ojo.observe(seccion);
  Promise.all(["alita-1.webp", "alita-2.webp", "alita-3.webp", "bandeja.webp", "papas-sueltas.webp", "pomo.webp"].map(cargar)).then(() => {
    tenir();
    cargado = true;
    if (visto) arrancar(); else dibujar();
  });
})();
