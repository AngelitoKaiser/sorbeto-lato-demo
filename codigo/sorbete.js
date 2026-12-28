/* Pinta la bebida con el color del sabor. El vaso no se tiñe.
   Se dibuja una sola vez en un lienzo: al moverse no cuesta nada. */
function pintarBebida(lienzo, foto, [base, veta]) {
  const n = (lienzo.width = lienzo.height = 900);
  const c = lienzo.getContext("2d");
  c.fillStyle = base;
  c.fillRect(0, 0, n, n);

  if (veta) {
    // Espiral: franjas que dan la vuelta al vaso, con el borde difuminado
    c.strokeStyle = veta;
    c.lineCap = "round";
    for (let y = 60; y < n + 200; y += 165) {
      for (let capa = 0; capa < 9; capa++) {
        c.globalAlpha = 0.17;
        c.lineWidth = 74 - capa * 7;
        c.beginPath();
        c.moveTo(150, y - 120);
        c.bezierCurveTo(330, y + 70, 480, y - 40, 770, y - 215);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  c.globalCompositeOperation = "multiply";       // luces y sombras de la foto
  c.drawImage(foto, 0, 0, n, n);
  c.globalCompositeOperation = "soft-light";     // recupera el brillo
  c.globalAlpha = 0.45;
  c.drawImage(foto, 0, 0, n, n);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-in"; // recorta a la bebida
  c.drawImage(foto, 0, 0, n, n);
  c.globalCompositeOperation = "source-over";
}
