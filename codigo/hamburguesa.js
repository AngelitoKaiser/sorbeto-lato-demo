(() => {
  const $ = (s) => document.querySelector(s);
  const seccion = $(".armar"), contenido = $(".armar .contenido"), pila = $(".pila"), lista = $(".lista");
  const numero = $(".numero"), digitos = $(".numero span"), apoyo = $(".apoyo");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const { capasConfirmadas } = MENU.hamburguesas, opciones = MENU.hamburguesas.opciones.filter((o) => o.capas);
  const dinero = (n) => "$" + n.toFixed(2);
  const maximo = Math.max(...opciones.map((o) => o.capas.length));

  let version = opciones[0], capas = [], puestas = 0, meta = 0, reloj = 0, W = 0, H = 0;

  // El largo de la sección no cambia con la versión: así la página nunca salta
  seccion.style.height = `calc(100lvh + ${(maximo + 1.5) * TIEMPOS.scrollPorCapa * 100}svh)`;
  $(".armar .nota").textContent = capasConfirmadas ? "" : "Ingredientes por confirmar";

  /* ---------- Versiones ---------- */
  const botones = opciones.map((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(o.nombre, Object.assign(document.createElement("b"), { textContent: dinero(o.precio) }));
    b.onclick = () => { if (o !== version) elegir(o); };
    $(".versiones").append(b);
    return b;
  });

  function verStock() {
    const hay = STOCK.hay({ seccion: "hamburguesas", opcion: version.id }), b = $(".agregar-hamburguesa");
    b.textContent = hay ? `Agregar ${version.nombre.toLowerCase()} · ${dinero(version.precio)}` : `Se acabó la ${version.nombre.toLowerCase()}`;
    b.setAttribute("aria-disabled", !hay);
  }
  STOCK.alCambiar(verStock);
  function elegir(o) {
    version = o;
    botones.forEach((b, i) => b.setAttribute("aria-pressed", opciones[i] === o));
    verStock();

    clearTimeout(reloj);
    reloj = puestas = 0;
    capas.forEach((c) => { c.anim?.cancel(); c.el.remove(); });
    capas = o.capas.map((id, i) => {
      const el = document.createElement("div"), img = new Image();
      el.className = "capa";
      el.style.zIndex = i + 1;
      img.alt = "";
      img.src = rutaFoto(CAPAS[id].foto);
      img.onload = colocar;
      el.append(img);
      pila.append(el);
      return { ...CAPAS[id], el, img };
    });
    lista.replaceChildren(...capas.map((c) => (c.renglon = Object.assign(document.createElement("li"), { textContent: c.nombre }))).reverse());
    medir();
    alBajar();
  }

  /* ---------- Medidas ---------- */
  function medir() {
    W = contenido.clientWidth; H = contenido.clientHeight;
    const ancha = W >= 760, bajo = $(".ficha-armar").offsetHeight;
    const piso = ancha ? H * 0.8 : H - bajo - Math.max(18, H * 0.035);
    const w = ancha ? Math.min(H * 0.56, W * 0.4) : Math.min(W * 0.70, (piso - 84) * 0.74);
    pila.style.setProperty("--w", w + "px");
    Object.assign(pila.style, { width: w + "px", height: w + "px", left: (ancha ? W * 0.52 - w / 2 : (W - 106 - w) / 2 + 4) + "px", top: piso - w + "px" });
    lista.style.bottom = H - piso + "px";

    const alto = Math.min(H * (H < 700 ? 0.21 : 0.27), W * 0.56);
    numero.style.fontSize = alto / 0.86 + "px";
    digitos.style.transform = "none";
    digitos.textContent = dinero(8.88);
    const n = digitos.offsetWidth, fx = Math.min((W * 0.92) / n, 1.25);
    digitos.style.transform = `translate(${(W - n * fx) / 2}px, ${-alto * 0.17}px) scaleX(${fx})`;
    escribirNumero(valor);
    colocar();
  }

  function colocar() {
    const w = parseFloat(pila.style.width);
    let y = 0;
    for (const c of capas) {
      const { img } = c, aw = c.ancho * w;
      img.style.width = aw + "px";
      img.style.left = (w - aw) / 2 + "px";
      if (img.naturalWidth) img.style.height = (aw * img.naturalHeight * c.aplasta) / img.naturalWidth + "px";
      c.el.style.bottom = (y - c.cuelga) * w + "px";
      y += c.grosor;
    }
  }

  /* ---------- Número gigante ---------- */
  let valor = 0, cuadro = 0;
  function escribirNumero(v) { valor = v; digitos.textContent = dinero(v); }
  function contar() {
    cancelAnimationFrame(cuadro);
    const desde = valor, hasta = (version.precio * puestas) / capas.length;
    if (sinMovimiento.matches) return escribirNumero(hasta);
    const inicio = performance.now();
    const paso = (t) => {
      const k = Math.min(1, Math.max(0, (t - inicio) / 380));
      escribirNumero(desde + (hasta - desde) * (1 - (1 - k) ** 3));
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  }

  /* ---------- Capas: caen al bajar, se van al subir ---------- */
  function mover(c, poner) {
    if (sinMovimiento.matches) return void c.el.classList.toggle("puesta", poner);
    if (!c.anim) {
      const arriba = -(pila.offsetTop + pila.offsetHeight), g = c.giro;
      c.anim = c.el.animate([
        { transform: `translateY(${arriba}px) rotate(${g}deg)`, easing: "cubic-bezier(.4,0,.85,.65)" },
        { offset: 0.62, transform: `translateY(0) rotate(${g * 0.35}deg)`, easing: "ease-out" },
        { offset: 0.78, transform: "scale(1.035,.9)", easing: "ease-in-out" },
        { transform: "none" },
      ], { duration: TIEMPOS.caidaCapa * 1000, fill: "both" });
      c.anim.onfinish = () => {
        if (c.anim.playbackRate < 0) c.el.classList.remove("puesta");
      };
    } else {
      c.anim.playbackRate = poner ? 1 : -1.6;
      c.anim.play();
    }
    if (!poner) c.anim.playbackRate = -1.6;
    c.el.classList.add("puesta");
  }

  function avanzar() {
    reloj = 0;
    if (puestas === meta) return;
    const poner = meta > puestas;
    mover(capas[poner ? puestas++ : --puestas], poner);
    apoyo.classList.toggle("lista-sombra", puestas > 0);
    capas.forEach((c, i) => {
      c.renglon.classList.toggle("puesta", i < puestas);
      c.renglon.classList.toggle("actual", i === puestas - 1);
    });
    contar();
    if (puestas !== meta) reloj = setTimeout(avanzar, TIEMPOS.entreCapas * 1000);
  }

  $(".agregar-hamburguesa").onclick = () => {
    const copia = pila.cloneNode(true);
    copia.querySelectorAll(".capa").forEach((c) => c.classList.add("puesta"));
    agregarAlPedido({ seccion: "hamburguesas", opcion: version.id }, copia, pila.getBoundingClientRect());
  };

  let pedido = 0;
  function alBajar() {
    pedido = 0;
    if (seccion.hidden) return;
    const r = seccion.getBoundingClientRect();
    const recorrido = maximo * TIEMPOS.scrollPorCapa * H;
    // La primera capa cae apenas la sección llena la pantalla
    const f = (-r.top + H * 0.12) / recorrido;
    meta = Math.max(0, Math.min(capas.length, Math.ceil(f * capas.length)));
    if (!reloj && meta !== puestas) avanzar();
  }
  addEventListener("scroll", () => { pedido ||= requestAnimationFrame(alBajar); }, { passive: true });
  seccion.addEventListener("mostrar", () => { medir(); alBajar(); });
  addEventListener("resize", () => {
    if (seccion.hidden) return;
    if (contenido.clientWidth === W && contenido.clientHeight === H) return;
    capas.forEach((c) => { if (c.anim?.playState === "finished" && c.anim.playbackRate < 0) { c.anim.cancel(); c.anim = null; } });
    medir();
    alBajar();
  });

  // Fuera de la pantalla no se anima nada
  const ojo = new IntersectionObserver((e) => e.forEach((x) => x.target.classList.toggle("quieta", !x.isIntersecting)));
  ojo.observe($(".fondo"));
  ojo.observe($(".portada"));

  elegir(version);
  document.fonts.load("100px Anton").then(medir);
})();
