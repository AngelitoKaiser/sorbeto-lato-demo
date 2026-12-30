/* Cubre las alitas con el color de un aderezo y las acomoda en un montón.
   Se dibuja una sola vez, así que moverlas no cuesta nada. */
function banarAlita(foto, color) {
  const l = document.createElement("canvas");
  l.width = foto.naturalWidth;
  l.height = foto.naturalHeight;
  const c = l.getContext("2d");
  const capa = (modo, alfa, dibujo) => {
    c.globalCompositeOperation = modo;
    c.globalAlpha = alfa;
    dibujo();
  };
  const alita = () => c.drawImage(foto, 0, 0);
  const salsa = () => { c.fillStyle = color; c.fillRect(0, 0, l.width, l.height); };
  capa("source-over", 1, alita);
  capa("multiply", 0.8, salsa);
  capa("color", 0.4, salsa);
  capa("overlay", 0.35, alita);        // relieve
  capa("color-dodge", 0.22, alita);    // brillo de la salsa
  capa("destination-in", 1, alita);   // solo sobre la alita
  return l;
}

function pintarAlitas(lienzo, fotos, { alitas, salsa, ancho, alto }) {
  const w = (lienzo.width = 1000), h = (lienzo.height = Math.round((1000 * alto) / ancho));
  const c = lienzo.getContext("2d");
  alitas.forEach((a, i) => {
    const img = salsa ? banarAlita(fotos[i], salsa) : fotos[i];
    const aw = a.ancho * w, ah = (aw * fotos[i].naturalHeight) / fotos[i].naturalWidth;
    c.save();
    c.translate(a.x * w, a.y * h);
    c.rotate((a.giro * Math.PI) / 180);
    c.shadowColor = "rgb(40 10 0 / .8)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 9;
    c.drawImage(img, -aw / 2, -ah / 2, aw, ah);
    c.restore();
  });
}

// Plato con la cantidad real de alitas, sobre sus papas
const alitasBanadas = {};
function platoDeAlitas(n, turno = Promise.resolve()) {
  const l = document.createElement("canvas"), W = (l.width = 520), H = (l.height = 400), c = l.getContext("2d");
  const pintar = async () => {
    const [papas, ...alas] = await Promise.all(["papas-sueltas.webp", "alita-1.webp", "alita-2.webp", "alita-3.webp"].map(fotoSuelta));
    if (papas) { const w = W * 0.78; c.drawImage(papas, (W - w) / 2, 0, w, (w * papas.height) / papas.width); }
    const salsas = MENU.alitas.aderezos.filter((a) => a.activo), filas = Math.max(2, Math.round(Math.sqrt(n / 2.4)));
    const lado = W * Math.max(0.2, 0.4 - n * 0.011);
    for (let f = 0; f < filas; f++) {
      const en = Math.floor(n / filas) + (f >= filas - (n % filas) ? 1 : 0); // las de adelante llevan más
      for (let i = 0; i < en; i++) {
        const cual = (i + f) % 3, a = alas[cual], color = salsas[(i + f * 2) % salsas.length].color;
        if (!a) continue;
        const b = (alitasBanadas[cual + color] ||= banarAlita(a, color)), h = (lado * a.height) / a.width;
        const x = W / 2 + (i - (en - 1) / 2 + (n > 8 ? (f % 2 ? 0.2 : -0.2) : 0)) * Math.min(lado * 0.86, (W - lado * 1.3) / Math.max(1, en - 1)), y = H * 0.46 + ((H * 0.54 - lado * 0.5) * (f + 0.35)) / (filas - 0.35);
        c.save();
        c.translate(x, Math.min(y, H - h / 2 - 8)); c.rotate((((i * 17 + f * 29) % 44) - 22) * Math.PI / 180);
        c.shadowColor = "rgb(40 10 0 / .55)"; c.shadowBlur = 12; c.shadowOffsetY = 5;
        c.drawImage(b, -lado / 2, -h / 2, lado, h);
        c.restore();
      }
    }
  };
  l.lista = turno.then(pintar);
  return l;
}
