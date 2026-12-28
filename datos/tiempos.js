/* DURACIONES de las animaciones, en segundos. */
const TIEMPOS = {
  // A. Entrada de la portada
  esperaComida: 0.55,     // pared y nombre solos, antes de que caiga la comida
  caida: 0.42,            // lo que tarda cada producto en llegar al piso
  entreProductos: 0.10,   // diferencia entre un producto y el siguiente
  acomodo: 0.38,          // aplastarse y acomodarse al tocar el piso

  // B. Cambio de cuarto
  cambioCuarto: 0.70,     // recomendado: 0.6 a 0.8
  regreso: 0.35,          // si sueltas antes de tiempo
  soltarParaCambiar: 0.2, // cuánto hay que arrastrar (0.2 = 20% de la pantalla)

  // Siempre
  hojas: 11,              // vaivén de las sombras de hojas
};
