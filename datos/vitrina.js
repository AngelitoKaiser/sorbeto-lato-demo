/* MENÚ DE TARJETAS: los títulos de arriba y qué trae cada uno.
   Nombres y precios salen de datos/menu.js.

     titulo     lo que dice la pestaña
     secciones  partes de menu.js que se muestran, en orden
     grande     la tarjeta destacada; ancha: la que va a todo lo ancho
                (en hamburguesas y alitas es el id de la opción;
                 en papas, el nombre de la sección)
     fondo, tinta   colores de la pantalla y de las letras */
const VITRINA = [
  { titulo: "Hamburguesas", secciones: ["hamburguesas"], grande: "completa", ancha: "doble", fondo: "#cf2a1e", tinta: "#fff3d6" },
  { titulo: "Alitas", secciones: ["alitas"], ancha: "30", fondo: "#f4b41a", tinta: "#35130d" },
  { titulo: "Papas", secciones: ["papiCarne", "popCorn", "papasBacon", "papas"], grande: "papiCarne", ancha: "popCorn", fondo: "#1f5fbf", tinta: "#fff3d6" },
  { titulo: "Sorbetos", secciones: ["sorbetesSencillos", "sorbetesEspeciales"], fondo: "#8bd9bf", tinta: "#35130d" },
];

// Colores de las tarjetas, se van turnando. Los sorbetes usan el de su sabor.
const COLORES_TARJETA = ["#ffc42e", "#fff3d6", "#f9b9a6", "#35130d"];
