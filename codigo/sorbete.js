/* Pinta la bebida con los colores del sabor. El vaso no se tiñe.
   Se dibuja una sola vez en un lienzo: al moverse no cuesta nada. */
function pintarBebida(lienzo, foto, [base, veta], extra, n = 900) {
  lienzo.width = lienzo.height = n;
  const c = lienzo.getContext("2d");
  c.scale(n / 900, n / 900);
  c.fillStyle = base;
  c.fillRect(0, 0, 900, 900);
  // Siempre el mismo azar: el dibujo no cambia entre una vez y otra
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  if (veta) {
    // Espiral: franjas que dan la vuelta al vaso, con el borde difuminado
    c.strokeStyle = veta;
    c.lineCap = "round";
    for (let y = 60; y < 1100; y += 165) {
      for (let capa = 0; capa < 9; capa++) {
        c.globalAlpha = 0.17;
        c.lineWidth = 74 - capa * 7;
        c.beginPath();
        c.moveTo(150, y - 120);
        c.bezierCurveTo(330, y + 70, 480, y - 40, 770, y - 215);
        c.stroke();
      }
    }
  }
  if (extra === "hilos") {
    c.strokeStyle = "#3f1c0d";
    c.lineCap = "round";
    // Chorreados por dentro del vaso: nacen gruesos y terminan en hilo
    for (let i = 0; i < 8; i++) {
      const x = 238 + i * 58 + azar() * 26, largo = 150 + azar() * 430, grueso = 13 + azar() * 17, fase = azar() * 6;
      const y = (q) => 200 + largo * q, medio = (q) => x + (450 - x) * 0.22 * q + Math.sin(q * 4 + fase) * 9;
      const ancho = (q) => (grueso * (1 - q) ** 0.7 + 4) / 2;
      c.globalAlpha = 0.72;
      c.fillStyle = "#3f1c0d";
      c.beginPath();
      for (let k = 0; k <= 20; k++) c.lineTo(medio(k / 20) - ancho(k / 20), y(k / 20));
      c.arc(medio(1), y(1), 6, Math.PI, 0, true); // gota al final
      for (let k = 20; k >= 0; k--) c.lineTo(medio(k / 20) + ancho(k / 20), y(k / 20));
      c.fill();
    }
    c.lineCap = "round";
    c.globalAlpha = 0.75;
    // Remolino de arriba
    c.lineWidth = 9;
    for (const y of [130, 165, 196]) {
      c.beginPath();
      c.moveTo(450 - (y - 80) * 1.3, y + 12);
      c.quadraticCurveTo(450, y + 34, 450 + (y - 80) * 1.2, y - 14);
      c.stroke();
    }
  }
  if (extra === "trocitos") {
    for (let i = 0; i < 230; i++) {
      const x = 225 + azar() * 450, y = 105 + azar() * 720, r = 2 + azar() ** 3 * 13;
      c.globalAlpha = 0.72 + azar() * 0.28;
      c.fillStyle = i % 4 ? "#2a1d1a" : "#4a3630";
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const d = (k / 6) * Math.PI * 2, q = r * (0.6 + azar() * 0.6);
        c.lineTo(x + Math.cos(d) * q, y + Math.sin(d) * q);
      }
      c.fill();
    }
  }
  c.globalAlpha = 1;

  const capa = () => c.drawImage(foto, 0, 0, 900, 900);
  c.globalCompositeOperation = "multiply";       // luces y sombras de la foto
  capa();
  c.globalCompositeOperation = "soft-light";     // recupera el brillo
  c.globalAlpha = 0.45;
  capa();
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-in"; // recorta a la bebida
  capa();
  c.globalCompositeOperation = "source-over";
}

/* Bolita de color de un sabor, para los botones */
const colorDeBola = (s) => s.colores[1] ? `linear-gradient(125deg, ${s.colores[0]} 50%, ${s.colores[1]} 50%)` : s.extra ? `linear-gradient(125deg, ${s.colores[0]} 62%, #3a1d10 62%)` : s.colores[0];
