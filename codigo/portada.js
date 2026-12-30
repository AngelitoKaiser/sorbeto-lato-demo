/* Nombre gigante: cada línea se estira o se angosta hasta caber a lo ancho */
function ajustarNombre(lineas, partes, alto, hueco, W) {
  lineas.forEach((l, i) => {
    l.textContent = partes[i] || "";
    l.style.transform = "none";
    const ancho = l.offsetWidth || 1, ideal = (W * 0.94) / ancho;
    const fx = Math.min(ideal, partes.length > 1 ? 1.7 : 1.25);
    // Una palabra muy larga baja un poco de altura para no quedar flaquísima
    const fy = Math.min(1, Math.max(0.72, ideal / 0.72));
    l.style.top = i * (alto + hueco) + alto * (1 - fy) * 0.6 - alto * 0.17 * fy + "px";
    l.style.transform = `translateX(${(W - ancho * fx) / 2}px) scale(${fx},${fy})`;
  });
}

(() => {
  const $ = (s) => document.querySelector(s);
  const escena = $(".escena"), pisos = $(".pisos"), raiz = document.documentElement;
  const datos = $(".datos"), textoBoton = $(".pedir span");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const N = PORTADA.length;
  const mod = (i) => ((i % N) + N) % N;

  // Encuadre, como fracción del alto de la pantalla
  const OJO = 0.27;
  let ZOCALO = 0.55; // donde la pared se junta con el piso (sube en pantallas bajas)
  // Cuánto se mueve el nombre respecto a la pared (la comida usa su "cerca")
  const CERCA_TITULO = 1.12;

  const crear = (clase, padre, etiqueta = "div") => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    padre.append(el);
    return el;
  };

  /* ---------- Fotos ---------- */
  const cargas = [];
  function foto(nombre, padre) {
    const img = crear("", padre, "img");
    img.alt = "";
    img.draggable = false;
    cargas.push(new Promise((listo) => {
      img.onload = () => listo();
      img.onerror = () => {
        // Falta la foto: ilustración simple en su lugar
        console.warn("Falta la foto /fotos/" + nombre);
        img.onerror = listo;
        img.src = "data:image/svg+xml," + encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><ellipse cx="200" cy="160" rx="180" ry="130" fill="#fff4dd" stroke="#35130d" stroke-width="10"/><text x="200" y="175" font-family="sans-serif" font-size="34" text-anchor="middle" fill="#35130d">Falta foto</text></svg>');
      };
    }));
    img.src = "fotos/" + nombre;
    return img;
  }

  /* ---------- Construir los cuartos ---------- */
  const cuartos = PORTADA.map((p) => {
    const pared = crear("pared", escena), piso = crear("piso", pisos), titulo = crear("titulo", escena);
    pared.style.setProperty("--c-pared", p.colores.pared);
    piso.style.setProperty("--c-piso", p.colores.piso);
    titulo.style.setProperty("--c-titulo", p.colores.titulo);
    pared.style.zIndex = 1;
    titulo.style.zIndex = 2;
    crear("hojas", pared);
    crear("hojas", piso);
    const lineas = p.titulo.map(() => crear("", titulo, "span"));
    titulo.setAttribute("aria-hidden", "true");

    const inicio = cargas.length;
    const cosas = p.cosas.map((c) => {
      const caja = crear("cosa", escena), sombra = crear("sombra", caja), cae = crear("cae", caja);
      caja.style.zIndex = Math.round(c.cerca * 100); // lo cercano tapa a lo lejano
      let canita, lienzo, bebida;
      if (c.sorbete) {
        const vaso = crear("vaso", cae);
        foto("vaso.webp", vaso);
        lienzo = crear("", vaso, "canvas");
        bebida = foto("sorbete.webp", document.createElement("div"));
        cargas.push(cargas.at(-1).then(() => pintarBebida(lienzo, bebida, c.sorbete)));
        canita = foto("canita.webp", crear("ventana", vaso));
      } else if (c.alitas) {
        const lienzo = crear("", cae, "canvas"), aparte = document.createElement("div");
        const desde = cargas.length;
        const fotos = c.alitas.map((a) => foto(a.foto, aparte));
        cargas.push(Promise.all(cargas.slice(desde)).then(() => pintarAlitas(lienzo, fotos, c)));
      } else foto(c.foto, cae);
      return { ...c, caja, sombra, cae, canita, lienzo, bebida };
    });
    const listo = Promise.all(cargas.slice(inicio));
    const opcion = MENU[p.seccion].opciones.find((o) => o.id === p.opcion);
    return { ...p, titulo_: p.titulo, pared, piso, titulo, lineas, cosas, listo, precio: "$" + opcion.precio.toFixed(2) };
  });

  const puntos = cuartos.map((c, i) => {
    const b = crear("punto", $(".puntos"), "button");
    b.type = "button";
    b.setAttribute("aria-label", c.descripcion);
    b.onclick = () => irA(destino + (i - mod(destino)));
    return b;
  });

  /* ---------- Medidas ---------- */
  // Hasta dónde llegan los tickets y el nombre del local
  window.altoBarra = () => {
    const m = $(".marca").getBoundingClientRect(), enFila = m.top < 40; // junto a los tickets
    return enFila ? m.bottom + 38 : m.bottom + 8;
  };
  let W = 0, H = 0;
  function medir() {
    W = escena.clientWidth; H = escena.clientHeight;
    const u = Math.min(W, H * 0.62) * (H < 700 ? 0.9 : 1), zocalo = H * (ZOCALO = H < 700 ? 0.52 : 0.55);
    raiz.style.setProperty("--ojo", H * OJO + "px");
    raiz.style.setProperty("--zocalo", zocalo + "px");
    raiz.style.setProperty("--t-hojas", TIEMPOS.hojas + "s");

    for (const c of cuartos) {
      // Nombre: altura fija, y cada línea se ajusta a lo ancho hasta caber
      const partes = W < H * 0.8 ? c.titulo_ : [c.titulo_.join(" ")];
      const total = Math.min(H * 0.265, W * 0.55), hueco = partes.length > 1 ? total * 0.06 : 0;
      const alto = (total - hueco) / partes.length;
      c.titulo.style.fontSize = alto / 0.86 + "px";
      c.titulo.style.width = W + "px";
      c.titulo.style.top = Math.max(H * 0.105, altoBarra()) + "px";
      ajustarNombre(c.lineas, partes, alto, hueco, W);

      for (const k of c.cosas) {
        const w = k.ancho * u, esVaso = !!k.sorbete;
        // Punto del piso donde se apoya, según lo cerca que está
        const apoyo = H * (OJO + (ZOCALO - OJO) * k.cerca);
        Object.assign(k.caja.style, { width: w + "px", height: w + "px", left: W / 2 + k.x * u - w / 2 + "px", top: apoyo - w + "px" });
        k.cae.style.width = "100%";
        k.cae.style.bottom = esVaso ? -w * 0.08 + "px" : "0";
        const sw = w * (esVaso ? 0.52 : 1.06), sh = w * (esVaso ? 0.104 : 0.212) * (k.sombraAlta || 1);
        Object.assign(k.sombra.style, { width: sw + "px", height: sh + "px", left: w / 2 - sw * 0.46 + "px", bottom: -sh * 0.42 + "px" });
      }
    }
    pintar();
  }

  // Debajo de la portada va solo la sección del cuarto que se está viendo
  function mostrarSeccion(c) {
    document.querySelectorAll(".seccion").forEach((s) => {
      const oculta = s.id !== c.ir;
      if (s.hidden === oculta) return;
      s.hidden = oculta;
      if (!oculta) s.dispatchEvent(new Event("mostrar"));
    });
    if (c.ir !== "sorbetes") raiz.style.removeProperty("--barra");
    const a = $(".asoma");
    a.href = "#" + (c.ir || "menu");
    a.querySelector("span").textContent = c.ir ? c.asoma : "Ver el menú completo";
    // Sin cambiar la dirección: dentro de demo.html un enlace interno recarga la página
    a.onclick = (e) => { e.preventDefault(); if (c.ir) document.getElementById(c.ir).scrollIntoView(); else irAMenu(); };
  }
  // Los textos de la barra se oscurecen al salir de la portada
  const tenirBarra = () => $(".barra").classList.toggle("sobre-claro", scrollY > $(".asoma").offsetTop - 40);
  addEventListener("scroll", tenirBarra, { passive: true });

  /* ---------- Cámara ---------- */
  let pos = 0, destino = 0, visto = -1, cuadro = 0;

  function pintar() {
    cuartos.forEach((c, i) => {
      // Cada cuarto usa su copia más cercana: así del último se pasa al primero
      const lejos = i + N * Math.round((pos - i) / N) - pos;
      // Los vecinos quedan listos fuera de la pantalla: así el primer deslizado no se traba
      const visible = Math.abs(lejos) < 1.6, enPantalla = Math.abs(lejos) < 1;
      if (enPantalla !== c.enPantalla) {
        c.enPantalla = enPantalla;
        c.pared.classList.toggle("quieta", !enPantalla);
        c.piso.classList.toggle("quieta", !enPantalla);
      }
      if (visible !== c.visible) {
        c.visible = visible;
        for (const el of [c.pared, c.piso, c.titulo, ...c.cosas.map((k) => k.caja)]) el.classList.toggle("a-la-vista", visible);
      }
      if (!visible) return;
      const aparte = enPantalla ? 0 : 6 * Math.sign(lejos); // que el vecino no asome por el borde
      const mover = (el, cerca, extra = "") => (el.style.transform = `translate3d(${lejos * W * cerca + aparte}px,0,0)${extra}`);
      mover(c.pared, 1);
      mover(c.piso, 1, " rotateX(90deg)");
      mover(c.titulo, CERCA_TITULO);
      for (const k of c.cosas) mover(k.caja, k.cerca);
    });
    // Precio y descripción: se apagan hacia la mitad, cambian y vuelven
    const mitad = Math.abs(pos - Math.floor(pos) - 0.5);
    datos.style.opacity = textoBoton.style.opacity = Math.min(1, Math.max(0, (mitad - 0.08) / 0.3));
    const i = mod(Math.round(pos));
    if (i !== visto) escribir((visto = i));
  }

  function escribir(i) {
    const c = cuartos[i];
    $(".precio").textContent = c.precio;
    $(".descripcion").textContent = c.descripcion;
    $(".nota").textContent = c.nota;
    textoBoton.textContent = !c.seccion || c.botonBaja || STOCK.hay(c) ? c.boton : "Se acabó";
    const v = { pared: c.colores.pared, piso: c.colores.piso, texto: c.colores.texto, boton: c.colores.boton, "texto-boton": c.colores.textoBoton };
    for (const k in v) raiz.style.setProperty("--" + k, v[k]);
    $("meta[name=theme-color]").content = c.colores.pared;
    puntos.forEach((p, j) => p.setAttribute("aria-current", i === j));
    window.alCambiarCuarto?.();
  }

  function anunciar() {
    const c = cuartos[mod(destino)];
    mostrarSeccion(c);
    $(".solo-lector").textContent = `${c.descripcion}, ${c.precio}`;
  }

  function irA(n, segundos = TIEMPOS.cambioCuarto) {
    cancelAnimationFrame(cuadro);
    destino = n;
    if (sinMovimiento.matches) {
      if (n === pos) return;
      escena.classList.add("cambiando");
      return void setTimeout(() => {
        pos = destino; pintar(); anunciar();
        escena.classList.remove("cambiando");
      }, 150);
    }
    const desde = pos, inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, Math.max(0, (ahora - inicio) / (segundos * 1000)));
      pos = t === 1 ? n : desde + (n - desde) * (1 - Math.pow(1 - t, 3.2)); // arranca rápido, frena suave
      pintar();
      if (t < 1) cuadro = requestAnimationFrame(paso);
      else anunciar();
    };
    cuadro = requestAnimationFrame(paso);
  }

  /* ---------- Dedo ---------- */
  let dedo = null;
  escena.addEventListener("pointerdown", (e) => {
    if (dedo || e.button) return;
    cancelAnimationFrame(cuadro);
    dedo = { t0: e.timeStamp, id: e.pointerId, x0: e.clientX, pos0: pos, base: Math.round(pos), x: e.clientX, t: e.timeStamp, v: 0 };
    escena.setPointerCapture(e.pointerId);
  });
  escena.addEventListener("pointermove", (e) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dt = e.timeStamp - dedo.t;
    if (dt > 0) dedo.v = 0.6 * ((e.clientX - dedo.x) / dt) + 0.4 * dedo.v;
    dedo.x = e.clientX; dedo.t = e.timeStamp;
    if (sinMovimiento.matches) return;
    pos = Math.min(dedo.base + 1, Math.max(dedo.base - 1, dedo.pos0 - (e.clientX - dedo.x0) / W));
    cancelAnimationFrame(cuadro);
    cuadro = requestAnimationFrame(pintar);
  });
  function soltar(e) {
    if (!dedo || e.pointerId !== dedo.id) return;
    const { base, x0, x, v, t, t0 } = dedo;
    dedo = null;
    const avance = sinMovimiento.matches ? (x0 - x) / W : pos - base;
    // Gesto rápido (px por ms): por cómo terminó o por el promedio de todo el gesto
    const media = (x - x0) / (e.timeStamp - t0);
    const rapido = Math.abs(x - x0) > 12 && ((e.timeStamp - t < 80 && Math.abs(v) > 0.35) || Math.abs(media) > 0.3);
    const sentido = rapido && Math.abs(media) > 0.3 ? media : v;
    let n = base;
    if (e.type !== "pointercancel") {
      if (rapido) n = sentido < 0 ? (avance > 0 ? base + 1 : base) : (avance < 0 ? base - 1 : base);
      else if (Math.abs(avance) > TIEMPOS.soltarParaCambiar) n = base + Math.sign(avance);
    }
    irA(n, n === base ? TIEMPOS.regreso : TIEMPOS.cambioCuarto);
  }
  escena.addEventListener("pointerup", soltar);
  escena.addEventListener("pointercancel", soltar);

  document.querySelectorAll("[data-paso]").forEach((b) => (b.onclick = () => irA(destino + +b.dataset.paso)));
  addEventListener("keydown", (e) => {
    if (Math.abs(escena.getBoundingClientRect().top) > innerHeight / 2) return; // no está a la vista
    if (e.key === "ArrowRight") irA(destino + 1);
    if (e.key === "ArrowLeft") irA(destino - 1);
  });

  /* ---------- Avisos ---------- */
  let reloj;
  function avisar(texto) {
    const a = $(".aviso");
    a.textContent = texto;
    a.classList.add("visible");
    clearTimeout(reloj);
    reloj = setTimeout(() => a.classList.remove("visible"), 2200);
  }
  // Lleva al cuarto y a la sección de abajo sin pasar por los demás
  window.irASeccion = (ir) => {
    cancelAnimationFrame(cuadro);
    pos = destino = PORTADA.findIndex((p) => p.ir === ir);
    pintar();
    anunciar();
    document.getElementById(ir).scrollIntoView();
  };
  // Tickets: si la portada está a la vista se desliza; si no, salta
  window.cuartoVisto = () => visto;
  window.verCuarto = (i) => {
    const salto = mod(i - destino), n = destino + (salto > N / 2 ? salto - N : salto), aqui = Math.abs(escena.getBoundingClientRect().top) < innerHeight / 2;
    if (aqui) irA(n);
    else { cancelAnimationFrame(cuadro); pos = destino = n; pintar(); anunciar(); }
    $(".portada").scrollIntoView({ behavior: aqui && !sinMovimiento.matches ? "smooth" : "auto" });
  };
  window.avisar = avisar;
  $(".pedir").onclick = () => {
    const c = cuartos[mod(destino)];
    if (!c.botonBaja) {
      const k = c.cosas[0];
      return agregarAlPedido({ seccion: c.seccion, opcion: c.opcion }, k.cae.cloneNode(true), k.cae.getBoundingClientRect());
    }
    mostrarSeccion(c);
    if (c.ir === "alitas") elegirAlitas(c.opcion);
    document.getElementById(c.ir).scrollIntoView();
  };

  // El cuarto Sorbeto toma el sabor y el tamaño que se eligieron abajo
  window.vestirSorbeto = ({ pared, piso, tinta, claro, colores, extra, imagen, precio, descripcion, nota }) => {
    const c = cuartos.find((x) => x.ir === "sorbetes"), k = c.cosas.find((x) => x.sorbete);
    Object.assign(c, { precio, descripcion, nota, colores: { pared, piso, titulo: tinta, texto: tinta, boton: tinta, textoBoton: claro } });
    c.pared.style.setProperty("--c-pared", pared);
    c.piso.style.setProperty("--c-piso", piso);
    c.titulo.style.setProperty("--c-titulo", tinta);
    k.lienzo.parentNode.classList.toggle("con-foto", !!imagen);
    c.listo.then(() => {
      if (!imagen) return pintarBebida(k.lienzo, k.bebida, colores, extra);
      k.lienzo.width = k.lienzo.height = 900;
      k.lienzo.getContext("2d").drawImage(imagen, -26, -57, 952, 952);
    });
    if (cuartos[visto] === c) escribir(visto);
  };

  STOCK.alCambiar(() => escribir(visto));

  /* ---------- A. Entrada ---------- */
  function preparar() {
    const animaciones = [];
    if (sinMovimiento.matches) return animaciones;
    const { caida, acomodo, entreProductos, esperaComida } = TIEMPOS;
    const total = caida + acomodo, piso = caida / total, r = (f) => piso + (1 - piso) * f;
    const primero = cuartos[0];
    let turno = 0;
    const opciones = () => ({ duration: total * 1000, delay: (esperaComida + turno * entreProductos) * 1000, fill: "backwards" });
    const animar = (el, cuadros) => {
      const a = el.animate(cuadros, opciones());
      a.pause();
      animaciones.push(a);
    };
    const caer = (el, giro, aplasta) => animar(el, [
      { transform: `translateY(${-H}px) rotate(${giro}deg)`, easing: "cubic-bezier(.45,0,.9,.6)" },
      { offset: piso, transform: `translateY(0) rotate(${giro * 0.25}deg)`, easing: "ease-out" },
      { offset: r(0.22), transform: `scale(${1 + aplasta * 0.6},${1 - aplasta})`, easing: "ease-in-out" },
      { offset: r(0.55), transform: `translateY(-${H * 0.007}px) scale(${1 - aplasta * 0.2},${1 + aplasta * 0.3})`, easing: "ease-in-out" },
      { transform: "none" },
    ]);
    for (const k of primero.cosas) {
      caer(k.cae, k.giro, 0.07);
      animar(k.sombra, [
        { transform: "scale(.35)", opacity: 0, easing: "cubic-bezier(.45,0,.9,.6)" },
        { offset: piso, transform: "scale(1)", opacity: 1, easing: "ease-out" },
        { offset: r(0.22), transform: "scale(1.06)", opacity: 1 },
        { transform: "none", opacity: 1 },
      ]);
      turno++;
      if (k.canita) { caer(k.canita, 0, 0.02); turno++; }
    }
    primero.titulo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    return animaciones;
  }

  mostrarSeccion(cuartos[0]);
  medir();
  addEventListener("resize", medir);
  const tope = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([document.fonts.load("100px Anton"), tope(3000)]).then(async () => {
    medir();
    const animaciones = preparar();
    await Promise.race([cuartos[0].listo, tope(8000)]);
    // Los martes va debajo de Martes Loco: la comida cae cuando se llega a ella
    await new Promise((r) => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); r(); } }, { threshold: 0.3 }).observe(escena));
    requestAnimationFrame(() => animaciones.forEach((a) => a.play()));
  });
  document.fonts.ready.then(medir);
})();
