/* CÓMO SE VE CADA CAPA de la hamburguesa.
   Qué lleva cada versión se cambia en menu.js; esto casi nunca se toca.

     ancho    respecto a la pila completa (1 = todo el ancho)
     aplasta  1 = foto tal cual; menos = más de lado
     grosor   cuánto sube a la capa de encima
     cuelga   cuánto cae por delante de la capa de abajo
     giro     inclinación con la que cae */
const CAPAS = {
  base:    { nombre: "Pan",     foto: "base.webp",    ancho: 0.80, aplasta: 0.80, grosor: 0.150, cuelga: 0,     giro: -5 },
  carne:   { nombre: "Carne",   foto: "carne.webp",   ancho: 0.83, aplasta: 0.68, grosor: 0.150, cuelga: 0.02,  giro: 7 },
  queso:   { nombre: "Queso",   foto: "queso.webp",   ancho: 0.76, aplasta: 1,    grosor: 0.020, cuelga: 0.085, giro: -9 },
  huevo:   { nombre: "Huevo",   foto: "huevo.webp",   ancho: 0.82, aplasta: 0.52, grosor: 0.110, cuelga: 0.03,  giro: 8 },
  tocino:  { nombre: "Tocino",  foto: "tocino.webp",  ancho: 0.98, aplasta: 0.75, grosor: 0.040, cuelga: 0,     giro: -8 },
  tomate:  { nombre: "Tomate",  foto: "tomate.webp",  ancho: 0.82, aplasta: 0.62, grosor: 0.045, cuelga: 0,     giro: 7 },
  cebolla: { nombre: "Cebolla", foto: "cebolla.webp", ancho: 0.80, aplasta: 0.44, grosor: 0.030, cuelga: 0,     giro: 8 },
  lechuga: { nombre: "Lechuga", foto: "lechuga.webp", ancho: 0.94, aplasta: 0.48, grosor: 0.045, cuelga: 0.03,  giro: -7 },
  tapa:    { nombre: "Tapa",    foto: "tapa.webp",    ancho: 0.82, aplasta: 1,    grosor: 0.300, cuelga: 0,     giro: 6 },
};
