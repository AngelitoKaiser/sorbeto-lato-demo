/* TICKET: el recibo del pedido, dibujado como imagen */
const TICKET = (() => {
  const W = 1080, X = 60, M = 128, ANCHO = W - M * 2; // X: orilla del papel; M: orilla del texto
  const ROJO = "#cf2a1e", PAPEL = "#fffaf0", TINTA = "#35130d", SUAVE = "#6d3d2c";
  const fechaLarga = (f) => new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(f).replace(/ /g, " ");
  const PAGOS = { efectivo: "Efectivo", transferencia: "Transferencia", deuna: "DeUna" };

  function codigo(texto) {
    qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];
    // Menos corrección en pedidos largos: así los cuadritos salen más grandes
    const q = qrcode(0, texto.length > 420 ? "L" : "M");
    q.addData(texto, "Byte");
    q.make();
    return q;
  }

  // Escribe todo y devuelve el alto. Se llama dos veces: para medir y para dibujar
  function componer(c, t, q) {
    const { dinero } = PEDIDO;
    let y = 0;
    const letra = (tam, peso = 400, familia = "Bricolage, sans-serif") => (c.font = `${peso} ${tam}px ${familia}`);
    const titulo = (tam) => letra(tam, 400, "Anton, Impact, sans-serif");
    const texto = (s, x, lado = "left", color = TINTA) => { c.textAlign = lado; c.fillStyle = color; c.fillText(s, x, y); };
    const cortar = (s, ancho) => {
      const lineas = [];
      for (const parte of s.split("\n")) {
        let l = "";
        for (const palabra of parte.split(" ")) {
          if (l && c.measureText(`${l} ${palabra}`).width > ancho) { lineas.push(l); l = palabra; } else l = l ? `${l} ${palabra}` : palabra;
        }
        lineas.push(l);
      }
      return lineas;
    };
    const raya = () => { y += 34; c.strokeStyle = "rgb(53 19 13 / .4)"; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(M, y); c.lineTo(W - M, y); c.stroke(); c.setLineDash([]); };
    const par = (a, b, peso = 400) => { y += 52; letra(34, peso); texto(a, M); texto(b, W - M, "right"); };

    y = 210; titulo(104); texto(LOCAL.nombre, W / 2, "center", ROJO);
    y += 54; letra(34, 700); texto("Así tal cual", W / 2, "center");
    y += 24; raya();
    y += 62; letra(32); texto("Pedido", M, "left", SUAVE); texto(fechaLarga(t.fecha), W - M, "right", SUAVE);
    y += 92; titulo(92); texto(t.numero, M);
    letra(32, 700);
    const sello = "Pendiente de confirmar", sw = c.measureText(sello).width + 44;
    c.fillStyle = "#ffc42e"; c.beginPath(); c.roundRect(W - M - sw, y - 66, sw, 62, 14); c.fill();
    y -= 24; texto(sello, W - M - 22, "right"); y += 24;
    raya();
    y += 14;
    for (const p of t.productos) {
      const precio = dinero(PEDIDO.precio(p) * p.cantidad);
      y += 60; letra(38, 700); texto(String(p.cantidad), M); texto(precio, W - M, "right");
      cortar(PEDIDO.nombre(p) + (p.seccion === "combo" ? " (Martes Loco)" : ""), ANCHO - 70 - 170).forEach((l, i) => { if (i) y += 46; texto(l, M + 70); });
      const d = PEDIDO.detalle(p);
      if (d) { letra(32); cortar(d, ANCHO - 70 - 60).forEach((l) => { y += 42; texto(l, M + 70, "left", SUAVE); }); }
      y += 8;
    }
    raya();
    y += 10;
    par(t.modo === "llevar" ? "Para llevar" : "Para comer en el local", t.modo !== "llevar" ? "" : LOCAL.paraLlevar.recargo === null ? "Recargo por confirmar" : t.recargo ? "+" + dinero(t.recargo) : "");
    par("Forma de pago", PAGOS[t.pago] || "Por elegir", 700);
    y += 116; titulo(64); texto("TOTAL", M); titulo(108); texto(dinero(t.total), W - M, "right");
    y += 12; raya();
    // Código con el pedido original
    const n = q.getModuleCount(), lado = Math.floor(Math.min(620 + Math.max(0, n - 60) * 5, ANCHO) / n) * n, qx = Math.round((W - lado) / 2), qy = y + 48, k = lado / n;
    c.fillStyle = "#fff"; c.fillRect(qx - k * 4, qy - k * 4 + 10, lado + k * 8, lado + k * 8 - 20);
    c.fillStyle = "#000";
    for (let f = 0; f < n; f++) for (let j = 0; j < n; j++) if (q.isDark(f, j)) c.fillRect(qx + j * k, qy + f * k, k, k);
    y = qy + lado + 66; letra(30); texto("El local revisa tu pedido con este código", W / 2, "center", SUAVE);
    return y + 60;
  }

  function dibujar(t) {
    const l = document.createElement("canvas"), c = l.getContext("2d"), q = codigo(CODIGO.escribir(t));
    l.width = l.height = 8;
    const alto = componer(c, t, q); // medir
    l.width = W; l.height = alto + 60;
    c.fillStyle = ROJO; c.fillRect(0, 0, W, l.height);
    // Papel con las dos orillas picadas
    const D = 24, arriba = 56, N = Math.round((W - X * 2) / D / 2) * 2, paso = (W - X * 2) / N;
    c.beginPath(); c.moveTo(X, arriba + 14);
    for (let i = 1; i <= N; i++) c.lineTo(X + i * paso, arriba + (i % 2 ? 0 : 14));
    for (let i = N; i >= 0; i--) c.lineTo(X + i * paso, alto + (i % 2 ? 14 : 0));
    c.closePath();
    c.save(); c.shadowColor = "rgb(50 5 0 / .45)"; c.shadowBlur = 34; c.shadowOffsetY = 12; c.fillStyle = PAPEL; c.fill(); c.restore();
    componer(c, t, q);
    return l;
  }
  // La imagen lista para compartir o guardar
  async function archivo(t) {
    await Promise.all([document.fonts.load("100px Anton"), document.fonts.load("400 30px Bricolage"), document.fonts.load("700 30px Bricolage")]).catch(() => {});
    const l = dibujar(t), blob = await new Promise((r) => l.toBlob(r, "image/png"));
    return new File([blob], `pedido-${t.numero}.png`, { type: "image/png" });
  }
  return { archivo, fechaLarga, PAGOS };
})();
