/* FORMAS DE PAGO: los datos están en datos/local.js */
(() => {
  const caja = document.querySelector(".pago"), botonera = caja.querySelector(".formas"), hoja = caja.querySelector(".pago-datos");
  const { formas, dinero } = PEDIDO, { transferencia: banco, deuna, datosDeEjemplo } = LOCAL.pago;
  if (!formas.length) return caja.remove();
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };

  /* ---------- Copiar ---------- */
  // Si el navegador no deja copiar directo, se usa el modo antiguo
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* sigue abajo */ }
    const t = crear("textarea", "solo-lector");
    t.value = texto;
    t.readOnly = true;
    caja.append(t); // dentro de la ventana: afuera no se puede seleccionar
    t.select();
    let bien = false;
    try { bien = document.execCommand("copy"); } catch { /* no se pudo */ }
    t.remove();
    return bien;
  }
  const dicho = crear("p", "solo-lector");
  dicho.setAttribute("role", "status");
  caja.append(dicho);
  function botonCopiar(clase, nombre, que, texto) {
    const b = crear("button", clase, texto);
    let reloj;
    if (nombre) b.setAttribute("aria-label", `Copiar ${nombre}`);
    b.onclick = async () => {
      const bien = await copiar(que());
      b.focus({ preventScroll: true });
      b.textContent = bien ? "Copiado" : "No se pudo";
      dicho.textContent = bien ? `Copiado: ${nombre || "todos los datos"}` : "No se pudo copiar. Mantén presionado el dato para copiarlo.";
      b.classList.toggle("listo", bien);
      clearTimeout(reloj);
      reloj = setTimeout(() => { b.textContent = texto; b.classList.remove("listo"); dicho.textContent = ""; }, 1800);
    };
    return b;
  }

  /* ---------- Hojas ---------- */
  const monto = () => PEDIDO.total().toFixed(2);
  const montos = []; // lo que cambia si cambia el total
  function dato(nombre, valor, copia) {
    const d = crear("div", "dato"), texto = crear("div"), v = crear("b");
    texto.append(crear("span", "", nombre), v);
    d.append(texto);
    if (typeof valor === "function") montos.push(() => (v.textContent = valor())); else v.textContent = valor;
    if (copia) d.append(botonCopiar("copiar", nombre.toLowerCase(), typeof copia === "function" ? copia : () => copia, "Copiar"));
    return d;
  }
  const ejemplo = (texto) => (datosDeEjemplo ? [crear("p", "pago-ejemplo", texto)] : []);
  // Mientras no se sepa el recargo para llevar, el monto puede cambiar
  function porConfirmar() {
    const p = crear("p", "nota", "Para llevar tiene un valor adicional por confirmar. Envía primero el ticket y espera el monto final antes de pagar.");
    montos.push(() => (p.hidden = !(PEDIDO.modo === "llevar" && LOCAL.paraLlevar.recargo === null)));
    return p;
  }
  const armar = {
    efectivo: () => [],
    transferencia: () => [
      ...ejemplo("Datos de ejemplo: no transfieras a esta cuenta"),
      dato("Monto", () => dinero(PEDIDO.total()), monto),
      porConfirmar(),
      dato("Banco", `${banco.banco}, ${banco.tipo.toLowerCase()}`),
      dato("Número de cuenta", banco.cuenta, banco.cuenta),
      dato("Titular", banco.titular, banco.titular),
      dato("Cédula o RUC", banco.cedula, banco.cedula),
      botonCopiar("copiar-todo", "", () => `${banco.banco}\n${banco.tipo}: ${banco.cuenta}\nTitular: ${banco.titular}\nCédula o RUC: ${banco.cedula}\nMonto: ${dinero(PEDIDO.total())}`, "Copiar todos los datos"),
      crear("p", "nota", "Transfiere desde la app de tu banco. Luego envía el ticket y adjunta el comprobante en el mismo chat."),
    ],
    deuna: () => {
      const enlace = /^https:\/\//.test(deuna.enlace) ? deuna.enlace : "";
      const qr = crear(enlace ? "a" : "div", "qr"), img = crear("img"), nombre = deuna.qr;
      img.alt = datosDeEjemplo ? "QR de ejemplo, no sirve para pagar" : "QR de DeUna del local";
      img.src = "fotos/" + nombre;
      img.onerror = () => qr.remove();
      qr.append(img);
      if (datosDeEjemplo) qr.append(crear("span", "", "Ejemplo"));
      const abrir = crear(enlace ? "a" : "p", enlace ? "abrir-deuna" : "nota", enlace ? "Abrir DeUna" : "Aquí irá el botón para abrir DeUna. Falta el enlace del local.");
      for (const a of enlace ? [qr, abrir] : []) { a.href = enlace; a.target = "_blank"; a.rel = "noopener"; }
      if (enlace) qr.setAttribute("aria-label", "Abrir DeUna");
      return [
        ...ejemplo("Datos de ejemplo: este QR no sirve para pagar"),
        dato("Monto", () => dinero(PEDIDO.total()), monto),
        porConfirmar(),
        abrir, qr,
        crear("p", "nota", `${enlace ? "Toca el QR desde este celular o escanéalo desde otro" : "Escanéalo desde otro celular"}. Luego envía el ticket y adjunta el comprobante en el mismo chat.`),
      ];
    },
  };

  /* ---------- Elegir ---------- */
  const hechas = {}, NOMBRES = { efectivo: "Efectivo", transferencia: "Transferencia", deuna: "DeUna" };
  const botones = formas.map((f) => {
    const b = crear("button", "", NOMBRES[f]);
    b.onclick = () => (PEDIDO.pago = f);
    botonera.append(b);
    return b;
  });
  let vista;
  function pintar() {
    const f = PEDIDO.pago;
    botones.forEach((b, i) => b.setAttribute("aria-pressed", formas[i] === f));
    if (f !== vista) {
      vista = f;
      if (f) hechas[f] ||= armar[f]();
      hoja.replaceChildren(...(f ? hechas[f] : []));
    }
    montos.forEach((m) => m());
  }
  PEDIDO.alCambiar(pintar);
  pintar();
})();
