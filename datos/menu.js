/* MENÚ Y PRECIOS (USD)
   Cambia aquí un precio y cambia en toda la página.
   Usa punto para los centavos: 3.50 */
const MENU = {
  hamburguesas: {
    nombre: "Hamburguesas",
    /* "capas" va de abajo hacia arriba, con los nombres de datos/capas.js.
       POR CONFIRMAR con el dueño: están armadas según las fotos de prueba.
       Cuando estén confirmadas, cambia capasConfirmadas a true. */
    capasConfirmadas: false,
    opciones: [
      { id: "sencilla", nombre: "Sencilla", precio: 1.50,
        capas: ["base", "carne", "queso", "tomate", "lechuga", "tapa"] },
      { id: "con-huevo", nombre: "Sencilla con huevo", precio: 1.75,
        capas: ["base", "carne", "queso", "huevo", "tomate", "lechuga", "tapa"] },
      { id: "doble", nombre: "Doble carne", precio: 2.25,
        capas: ["base", "carne", "queso", "carne", "queso", "tomate", "lechuga", "tapa"] },
      { id: "completa", nombre: "Completa", precio: 3.50,
        capas: ["base", "lechuga", "carne", "queso", "huevo", "tocino", "tomate", "lechuga", "tapa"] },
    ],
  },
  alitas: {
    nombre: "Combos alitas",
    nota: "Incluyen papas",
    opciones: [
      { id: "4",  nombre: "4 alitas",  precio: 3.00 },
      { id: "6",  nombre: "6 alitas",  precio: 5.00 },
      { id: "8",  nombre: "8 alitas",  precio: 6.00 },
      { id: "10", nombre: "10 alitas", precio: 8.00 },
      { id: "15", nombre: "15 alitas", precio: 10.00 },
      { id: "20", nombre: "20 alitas", precio: 15.00 },
      { id: "30", nombre: "30 alitas", precio: 20.00 },
    ],
    /* Aderezos de "Arma tus alitas".
       corto   nombre para las etiquetas y botones
       color   de la salsa, el pomo y el fondo
       efecto  "gotea", "hilo", "humo", "salpica" o "" (ninguno)
       activo  false = no aparece (por ejemplo, si se acabó) */
    aderezos: [
      { nombre: "BBQ",           corto: "BBQ",      color: "#682110", efecto: "gotea",   activo: true },
      { nombre: "Honey mustard", corto: "Honey",    color: "#efb118", efecto: "hilo",    activo: true },
      { nombre: "Picante",       corto: "Picante",  color: "#d8260b", efecto: "humo",    activo: true },
      { nombre: "Maracuyá",      corto: "Maracuyá", color: "#ff8412", efecto: "salpica", activo: true },
    ],
  },
  papiCarne: {
    nombre: "Papi carne",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 2.50 },
      { id: "grande",  nombre: "Grande",  precio: 3.50 },
    ],
  },
  papasBacon: {
    nombre: "Papas bacon",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 1.50 },
      { id: "grande",  nombre: "Grande",  precio: 3.50 },
    ],
  },
  popCorn: {
    nombre: "Pop corn chicken",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 3.00 },
      { id: "grande",  nombre: "Grande",  precio: 5.00 },
    ],
  },
  gaseosa: {
    nombre: "Gaseosa",
    opciones: [{ id: "personal", nombre: "Personal", precio: 0.50 }],
  },
  sorbetesSencillos: {
    nombre: "Sorbetes sencillos",
    opciones: [
      { id: "7oz",  nombre: "7 oz",  precio: 1.00 },
      { id: "12oz", nombre: "12 oz", precio: 1.50 },
      { id: "16oz", nombre: "16 oz", precio: 2.00 },
    ],
    sabores: ["Mango", "Coco", "Fresa", "Chocolate", "Piña", "Ron pasa",
      "Menta", "Chicle", "Mora", "Maracuyá", "Durazno"],
  },
  sorbetesEspeciales: {
    nombre: "Sorbetes especiales",
    opciones: [
      { id: "7oz",  nombre: "7 oz",  precio: 1.25 },
      { id: "12oz", nombre: "12 oz", precio: 1.75 },
      { id: "16oz", nombre: "16 oz", precio: 2.25 },
    ],
    sabores: ["Chocomenta", "Nutella", "Galak", "Oreo", "Piña coco",
      "Chocomora", "Frutichicle", "Maracumango", "Mango coco",
      "Caramel salad", "Maracucoco"],
  },
};

/* POR CONFIRMAR con el dueño: ingredientes y recargo para llevar. */
