/* Cubre las alitas con el color de un aderezo.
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

// Foto del plato de cada tamaño, para los afiches
function platoDeAlitas(id) {
  const l = document.createElement("canvas");
  l.lista = fotoSuelta(MENU.alitas.opciones.find((o) => o.id === id).foto).then((f) => {
    if (!f) return;
    l.width = 620; l.height = Math.round((620 * f.height) / f.width);
    l.getContext("2d").drawImage(f, 0, 0, l.width, l.height);
  });
  return l;
}
