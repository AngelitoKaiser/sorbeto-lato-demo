/* PANEL, vista Stock: contar porciones y marcar lo que hay o se acabó */
(() => {
  const $ = (s) => document.querySelector(s);
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };
  const TOPE = 9999;

  /* ---------- Pedidos o Stock ---------- */
  const vistas = [...document.querySelectorAll("[data-vista]")];
  function verVista(cual) {
    vistas.forEach((b) => { b.setAttribute("aria-pressed", b.dataset.vista === cual); $("#" + b.dataset.vista).hidden = b.dataset.vista !== cual; });
    scrollTo(0, 0);
  }
  vistas.forEach((b) => (b.onclick = () => verVista(b.dataset.vista)));

  /* ---------- Un renglón por cosa ---------- */
  let filas = [], abierto = 0;
  function fila(c) {
    const li = crear("li"), que = crear("div", "que"), nota = crear("span"), marca = crear("div", "marca");
    que.append(crear("b", "", c.corto), nota);
    marca.setAttribute("role", "group");
    marca.setAttribute("aria-label", c.nombre);
    const si = crear("button", "si", "Hay"), no = crear("button", "no", "Se acabó");
    si.onclick = () => STOCK.marcar(c.clave, true);
    no.onclick = () => STOCK.marcar(c.clave, false);
    marca.append(si, no);
    li.append(que);
    if (c.ingrediente) {
      const quien = STOCK.loLlevan(c.clave.split("/")[1]).join(", ");
      li.append(crear("p", "llevan", quien));
    }
    li.append(marca);
    let campo, menos;
    if (!c.soloMarca) {
      const cuenta = crear("div", "cuenta"), paso = c.paso || 1, mas = crear("button", "", "+");
      const mover = (d) => STOCK.contar(c.clave, Math.min(TOPE, Math.max(0, (STOCK.estado(c.clave).quedan ?? 0) + d)));
      menos = crear("button", "", "−");
      campo = crear("input");
      Object.assign(campo, { type: "text", inputMode: "numeric", autocomplete: "off", placeholder: "–", maxLength: 4 });
      campo.setAttribute("aria-label", `Quedan, ${c.nombre}`);
      menos.setAttribute("aria-label", `${paso} menos, ${c.nombre}`);
      mas.setAttribute("aria-label", `${paso} más, ${c.nombre}`);
      menos.onclick = () => mover(-paso);
      mas.onclick = () => mover(paso);
      campo.onfocus = () => campo.select();
      // Vacío = dejar de contar; si no es un número, vuelve a lo que estaba
      campo.onchange = () => {
        const t = campo.value.trim();
        if (!t) STOCK.contar(c.clave, null);
        else if (/^\d{1,4}$/.test(t)) STOCK.contar(c.clave, +t);
        pintar(true);
      };
      campo.onkeydown = (e) => { if (e.key === "Enter") campo.blur(); }; // con llaves: devolver false bloquearía las teclas
      cuenta.append(menos, campo, mas);
      li.append(cuenta);
    }
    return { li, pintar(forzar) {
      const { hay, quedan } = STOCK.estado(c.clave), queda = STOCK.quedan(c.clave) > 0;
      li.classList.toggle("acabada", !queda);
      si.setAttribute("aria-pressed", queda);
      no.setAttribute("aria-pressed", !queda);
      const pocas = queda && quedan !== null && quedan <= c.pocas;
      const sin = !c.ingrediente ? STOCK.sinQue(c.clave) : [];
      li.classList.toggle("sin-algo", queda && sin.length > 0);
      nota.textContent = sin.length ? `No se vende: falta ${sin.join(", ").toLowerCase()}` : c.soloMarca ? "" : !hay && quedan ? "Marcado a mano" : !queda ? "" : quedan === null ? "Sin contar" : pocas ? "Quedan pocas" : "";
      nota.classList.toggle("pocas", pocas);
      if (!campo) return;
      if (forzar || document.activeElement !== campo) campo.value = quedan ?? "";
      menos.disabled = !quedan;
    } };
  }
  const chips = STOCK.GRUPOS.map((g, i) => {
    const b = crear("button", "", g.titulo);
    b.onclick = () => abrir(i);
    $("#stock .grupos").append(b);
    return b;
  });
  function abrir(i) {
    abierto = i;
    chips.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    filas = [];
    $("#stock .partes").replaceChildren(...STOCK.GRUPOS[i].partes.map((p) => {
      const caja = crear("section"), lista = crear("ul");
      if (p.titulo) caja.append(crear("h3", "", p.titulo));
      if (p.nota) caja.append(crear("p", "parte-nota", p.nota));
      p.cosas.forEach((c) => { const f = fila(c); filas.push(f); lista.append(f.li); });
      caja.append(lista);
      return caja;
    }));
    filas.forEach((f) => f.pintar(true));
  }

  /* ---------- Resumen: lo que hay que mirar ya ---------- */
  function pintar(forzar) {
    filas.forEach((f) => f.pintar(forzar === true));
    const todas = STOCK.GRUPOS.flatMap((g, i) => g.partes.flatMap((p) => p.cosas.map((c) => ({ c, i, q: STOCK.quedan(c.clave) }))));
    const cero = todas.filter((x) => x.q === 0), pocas = todas.filter((x) => x.q > 0 && x.q <= x.c.pocas);
    const lista = (titulo, clase, xs, texto) => {
      const caja = crear("div", clase);
      caja.append(crear("h3", "", titulo), ...xs.map((x) => { const b = crear("button", "", texto(x)); b.onclick = () => { abrir(x.i); chips[x.i].scrollIntoView({ block: "start", inline: "nearest" }); }; return b; }));
      return caja;
    };
    $(".resumen").replaceChildren(...[
      cero.length && lista("Se acabó", "cero", cero, (x) => x.c.nombre),
      pocas.length && lista("Quedan pocas", "pocas", pocas, (x) => `${x.c.nombre}: ${x.q}`),
    ].filter(Boolean));
    const globo = $("[data-vista=stock] b");
    globo.hidden = !cero.length;
    globo.textContent = cero.length;
    globo.setAttribute("aria-label", `${cero.length} acabados`);
  }
  STOCK.alCambiar(pintar);
  CAMBIOS.alCambiar(() => { abrir(abierto); pintar(); });

  // Borrar todo pide un segundo toque
  const vaciar = $(".vaciar"), texto = vaciar.textContent;
  let reloj = 0;
  vaciar.onclick = () => {
    clearTimeout(reloj);
    if (vaciar.classList.toggle("seguro")) { vaciar.textContent = "Toca otra vez para borrar todo"; reloj = setTimeout(calmar, 4000); return; }
    calmar();
    STOCK.borrar();
  };
  function calmar() { vaciar.classList.remove("seguro"); vaciar.textContent = texto; }

  abrir(abierto);
  pintar();
  verVista("pedidos");
})();
