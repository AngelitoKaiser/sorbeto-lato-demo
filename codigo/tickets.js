/* TICKETS de arriba: saltan a cada producto, a Martes Loco y al menú */
(() => {
  const fila = document.querySelector(".tickets"), portada = document.querySelector(".portada");
  const martes = document.querySelector("#martes"), menu = document.querySelector("#menu");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const hechos = [];
  function ticket(nombre, clave, alTocar) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ticket";
    b.textContent = nombre;
    b.onclick = alTocar;
    fila.append(b);
    hechos.push({ b, clave });
  }
  ticket("Menú", "menu", () => irAMenu());
  if (martes) ticket("Martes Loco", "martes", () => irAMartes());
  PORTADA.forEach((p, i) => ticket(p.ticket, i, () => verCuarto(i)));

  let activo;
  function marcar() {
    const linea = innerHeight * 0.4, dentro = (el) => { const r = el?.getBoundingClientRect(); return r && r.top <= linea && r.bottom > linea; };
    const ahora = dentro(menu) ? "menu" : dentro(martes) ? "martes" : cuartoVisto();
    if (ahora === activo) return;
    activo = ahora;
    for (const { b, clave } of hechos) {
      const si = clave === ahora;
      if (si) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      if (si) fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: sinMovimiento.matches ? "auto" : "smooth" });
    }
  }
  addEventListener("scroll", marcar, { passive: true });
  addEventListener("resize", marcar);
  window.alCambiarCuarto = marcar;
  marcar();
})();
