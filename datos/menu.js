/* MENÚ Y PRECIOS (USD)
   Cambia aquí un precio y cambia en toda la página.
   Usa punto para los centavos: 3.50 */
const MENU = {
  hamburguesas: {
    nombre: "Hamburguesas",
    uno: "Hamburguesa",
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
    foto: "papi-carne-grande.webp",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 2.50 },
      { id: "grande",  nombre: "Grande",  precio: 3.50 },
    ],
  },
  papasBacon: {
    nombre: "Papas bacon",
    foto: "papas-bacon.webp",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 1.50 },
      { id: "grande",  nombre: "Grande",  precio: 3.50 },
    ],
  },
  popCorn: {
    nombre: "Pop corn chicken",
    foto: "popcorn-grande.webp",
    opciones: [
      { id: "pequena", nombre: "Pequeña", precio: 3.00 },
      { id: "grande",  nombre: "Grande",  precio: 5.00 },
    ],
  },
  gaseosa: {
    nombre: "Gaseosa",
    foto: "", // cuando exista: "gaseosa.webp"
    opciones: [{ id: "personal", nombre: "Personal", precio: 0.50 }],
  },
  sorbetesSencillos: {
    nombre: "Sorbetes sencillos",
    uno: "Sorbete sencillo",
    opciones: [
      { id: "7oz",  nombre: "7 oz",  precio: 1.00 },
      { id: "12oz", nombre: "12 oz", precio: 1.50 },
      { id: "16oz", nombre: "16 oz", precio: 2.00 },
    ],
    /* foto          vaso de ese sabor; sin foto se usa el vaso pintado
       ingredientes  los que flotan alrededor: "fresa" usa las fotos
                     ingrediente-fresa-1.webp a ingrediente-fresa-5.webp
       colores  de la bebida; con dos, suben en espiral
       extra    "trocitos" (Oreo) o "hilos" (Nutella); se puede omitir
       fondo    color de la pantalla
       activo   false = no aparece */
    sabores: [
      { nombre: "Mango", colores: ["#ff9d1c"], foto: "sorbete-mango.webp", ingredientes: ["mango"], fondo: "#f6b42e", activo: true },
      { nombre: "Coco", colores: ["#fffaf0"], fondo: "#d3a87c", activo: true },
      { nombre: "Fresa", colores: ["#f4536f"], foto: "sorbete-fresa.webp", ingredientes: ["fresa"], fondo: "#fba3b3", activo: true },
      { nombre: "Chocolate", colores: ["#74412a"], fondo: "#c9915f", activo: true },
      { nombre: "Piña", colores: ["#ffdf4a"], fondo: "#fff2ad", activo: true },
      { nombre: "Ron pasa", colores: ["#e2c293"], fondo: "#93513f", activo: true },
      { nombre: "Menta", colores: ["#62d1a4"], fondo: "#c0f0dc", activo: true },
      { nombre: "Chicle", colores: ["#ff86c3"], fondo: "#ffd0e8", activo: true },
      { nombre: "Mora", colores: ["#8a2f78"], fondo: "#cf95c6", activo: true },
      { nombre: "Maracuyá", colores: ["#ffb914"], fondo: "#ffe37c", activo: true },
      { nombre: "Durazno", colores: ["#ffa67c"], fondo: "#ffd8c2", activo: true },
    ],
  },
  sorbetesEspeciales: {
    nombre: "Sorbetes especiales",
    uno: "Sorbete especial",
    opciones: [
      { id: "7oz",  nombre: "7 oz",  precio: 1.25 },
      { id: "12oz", nombre: "12 oz", precio: 1.75 },
      { id: "16oz", nombre: "16 oz", precio: 2.25 },
    ],
    sabores: [
      { nombre: "Chocomenta", colores: ["#58c9a2", "#5b2f20"], fondo: "#8bd9bf", activo: true },
      { nombre: "Nutella", colores: ["#b57a4e"], extra: "hilos", fondo: "#e2b888", activo: true },
      { nombre: "Galak", colores: ["#fff2d2"], fondo: "#e3b968", activo: true },
      { nombre: "Oreo", colores: ["#efe9e2"], extra: "trocitos", fondo: "#4b5263", activo: true },
      { nombre: "Piña coco", colores: ["#ffdf4a", "#fffaf0"], fondo: "#f3bf3a", activo: true },
      { nombre: "Chocomora", colores: ["#9a3f88", "#4f2a1c"], fondo: "#cfa0c7", activo: true },
      { nombre: "Frutichicle", colores: ["#ff7fae"], fondo: "#ffb9a6", activo: true },
      { nombre: "Maracumango", colores: ["#ffc21a", "#ff7f1a"], ingredientes: ["mango"], fondo: "#ffdb70", activo: true },
      { nombre: "Mango coco", colores: ["#ff9d1c", "#fffaf0"], ingredientes: ["mango"], fondo: "#ffb65a", activo: true },
      { nombre: "Caramel salad", colores: ["#cf8a3e"], fondo: "#f1cd9c", activo: true },
      { nombre: "Maracucoco", colores: ["#ffb914", "#fffaf0"], fondo: "#f7ce57", activo: true },
    ],
  },
};

/* POR CONFIRMAR con el dueño: ingredientes de las hamburguesas.
   El recargo para llevar y el WhatsApp están en datos/local.js. */
