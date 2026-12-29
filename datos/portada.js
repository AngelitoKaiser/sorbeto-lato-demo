/* CUARTOS DE LA PORTADA, en orden.
   El precio sale solo de menu.js: seccion + opcion.

   Cada cosa que se ve en el cuarto:
     foto   archivo dentro de /fotos/
     ancho  tamaño (1 = casi todo el ancho del celular)
     x      posición: negativo izquierda, positivo derecha
     cerca  1.3 = al fondo, 1.7 = adelante (lo de adelante se mueve más)
   Caen en el orden en que están escritas.

   "ir" es la sección que aparece debajo de ese cuarto (hamburguesa,
   alitas o sorbetes) y "asoma", el texto que invita a bajar.

   "ticket" es el nombre en los tickets de arriba.
   "titulo" puede ir en dos palabras: en el celular salen en dos líneas. */
const PORTADA = [
  {
    id: "completa", ticket: "Hamburguesa",
    titulo: ["HAMBURGUESA"],
    seccion: "hamburguesas", opcion: "completa",
    descripcion: "Hamburguesa completa",
    nota: "Ingredientes por confirmar",
    ir: "hamburguesa", asoma: "Baja y arma tu hamburguesa",
    boton: "Agregar",
    colores: { pared: "#cf2a1e", piso: "#dc3526", titulo: "#ffc42e", texto: "#fff4dd", boton: "#ffc42e", textoBoton: "#4a0d08" },
    cosas: [
      { foto: "completa.webp", ancho: 0.85, x: 0,     cerca: 1.50, giro: -5 },
      { foto: "lechuga.webp",  ancho: 0.34, x: -0.36, cerca: 1.57, giro: 9 },
      { foto: "tomate.webp",   ancho: 0.38, x: 0.29,  cerca: 1.63, giro: -8 },
    ],
  },
  {
    id: "alitas", ticket: "Alitas",
    titulo: ["ALITAS"],
    seccion: "alitas", opcion: "6",
    descripcion: "6 alitas con papas",
    nota: "Con el aderezo que elijas",
    ir: "alitas", asoma: "Baja y arma tus alitas", botonBaja: true,
    boton: "Elegir aderezo",
    colores: { pared: "#f4b41a", piso: "#f9c036", titulo: "#1d5136", texto: "#123523", boton: "#1d5136", textoBoton: "#fff4d2" },
    cosas: [
      { foto: "papas.webp", ancho: 0.80, x: 0.09, cerca: 1.27, giro: 6 },
      {
        // Las 6 alitas: foto, posición (0 a 1), tamaño y giro en grados
        salsa: "#8a3514", ancho: 0.96, alto: 0.62, x: -0.02, cerca: 1.60, giro: -4,
        alitas: [
          { foto: "alita-3.webp", x: 0.47, y: 0.31, ancho: 0.34, giro: 6 },
          { foto: "alita-2.webp", x: 0.72, y: 0.46, ancho: 0.28, giro: 20 },
          { foto: "alita-1.webp", x: 0.23, y: 0.44, ancho: 0.33, giro: -4 },
          { foto: "alita-3.webp", x: 0.80, y: 0.72, ancho: 0.34, giro: -8 },
          { foto: "alita-2.webp", x: 0.20, y: 0.74, ancho: 0.29, giro: 30 },
          { foto: "alita-1.webp", x: 0.50, y: 0.73, ancho: 0.35, giro: 14 },
        ],
      },
    ],
  },
  {
    id: "papi-carne", ticket: "Papi carne",
    titulo: ["PAPI", "CARNE"],
    seccion: "papiCarne", opcion: "grande",
    descripcion: "Papi carne grande",
    nota: "Papas, carne, queso, huevo y salsas",
    boton: "Agregar",
    colores: { pared: "#ee7420", piso: "#f58331", titulo: "#fff0d0", texto: "#3a1405", boton: "#3a1405", textoBoton: "#ffe9c7" },
    cosas: [{ foto: "papi-carne-grande.webp", ancho: 0.95, x: 0, cerca: 1.55, giro: 4 }],
  },
  {
    id: "pop-corn", ticket: "Pop corn",
    titulo: ["POP", "CORN"],
    seccion: "popCorn", opcion: "grande",
    descripcion: "Pop corn chicken grande",
    nota: "",
    boton: "Agregar",
    colores: { pared: "#1f5fbf", piso: "#2b6fd0", titulo: "#ffd75e", texto: "#ffffff", boton: "#ffd75e", textoBoton: "#0c2a5c" },
    cosas: [{ foto: "popcorn-grande.webp", ancho: 0.88, x: 0, cerca: 1.54, giro: -4 }],
  },
  {
    id: "sorbeto", ticket: "Sorbetos",
    titulo: ["SORBETO"],
    seccion: "sorbetesEspeciales", opcion: "12oz",
    descripcion: "Especial de 12 oz",
    nota: "Sabor: Chocomenta",
    ir: "sorbetes", asoma: "Baja y arma tu sorbete", botonBaja: true,
    boton: "Elegir sabor",
    colores: { pared: "#8bd9bf", piso: "#9be3cb", titulo: "#4a2519", texto: "#36180f", boton: "#4a2519", textoBoton: "#eafff7" },
    cosas: [
      { sorbete: ["#58c9a2", "#5b2f20"], ancho: 0.94, x: 0, cerca: 1.52, giro: 3 },
    ],
  },
];
