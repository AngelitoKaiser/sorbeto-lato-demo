/* CUARTOS DE LA PORTADA, en orden.
   El precio sale solo de menu.js: seccion + opcion.

   Cada cosa que se ve en el cuarto:
     foto   archivo dentro de /fotos/
     ancho  tamaño (1 = casi todo el ancho del celular)
     x      posición: negativo izquierda, positivo derecha
     cerca  1.3 = al fondo, 1.7 = adelante (lo de adelante se mueve más)
   Caen en el orden en que están escritas. */
const PORTADA = [
  {
    id: "completa",
    titulo: "COMPLETA",
    seccion: "hamburguesas", opcion: "completa",
    descripcion: "Hamburguesa completa",
    nota: "Ingredientes por confirmar",
    boton: "Agregar",
    colores: { pared: "#cf2a1e", piso: "#dc3526", titulo: "#ffc42e", texto: "#fff4dd", boton: "#ffc42e", textoBoton: "#4a0d08" },
    cosas: [
      { foto: "completa.webp", ancho: 0.85, x: 0,     cerca: 1.50, giro: -5 },
      { foto: "lechuga.webp",  ancho: 0.34, x: -0.36, cerca: 1.57, giro: 9 },
      { foto: "tomate.webp",   ancho: 0.38, x: 0.29,  cerca: 1.63, giro: -8 },
    ],
  },
  {
    id: "sorbeto",
    titulo: "SORBETO",
    seccion: "sorbetesEspeciales", opcion: "12oz",
    descripcion: "Especial de 12 oz",
    nota: "Sabor: Chocomenta",
    boton: "Elegir sabor",
    colores: { pared: "#8bd9bf", piso: "#9be3cb", titulo: "#4a2519", texto: "#36180f", boton: "#4a2519", textoBoton: "#eafff7" },
    cosas: [
      { sorbete: ["#58c9a2", "#5b2f20"], ancho: 0.94, x: 0, cerca: 1.52, giro: 3 },
    ],
  },
];
