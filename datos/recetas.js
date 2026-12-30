/* RECETAS: qué ingrediente gasta cada producto.
   Si un ingrediente se acaba, deja de venderse todo lo que lo lleva,
   también dentro de los combos.

   Las hamburguesas ya están confirmadas (sus capas, en datos/menu.js).
   POR CONFIRMAR con el dueño: cuántas porciones gasta cada tamaño (por ahora, 1 todos). */
const INGREDIENTES = [
  { id: "papas",     nombre: "Papas" },
  { id: "huevo",     nombre: "Huevo" },
  { id: "tocino",    nombre: "Tocino" },
  { id: "queso",     nombre: "Queso" },
  { id: "carne",     nombre: "Carne de hamburguesa" },
  { id: "carnePapi", nombre: "Carne de papi carne" },
  { id: "pan",       nombre: "Pan" },
  { id: "tomate",    nombre: "Tomate" },
  { id: "lechuga",   nombre: "Lechuga" },
  { id: "cebolla",   nombre: "Cebolla" },
];

/* El número es cuántas porciones gasta. Para un tamaño distinto, agrega
   su renglón:  "papas/grande": { papas: 2 }
   Las hamburguesas no van aquí: usan sus "capas" de datos/menu.js. */
const RECETAS = {
  alitas:     { papas: 1 },
  papas:      { papas: 1 },
  papiCarne:  { papas: 1, carnePapi: 1, queso: 1, huevo: 1 },
  papasBacon: { papas: 1, tocino: 1, queso: 1 },
};
