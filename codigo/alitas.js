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
