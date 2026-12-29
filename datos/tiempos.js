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

  // C. Hamburguesa por capas
  caidaCapa: 0.42,        // lo que tarda una capa en caer y asentarse
  entreCapas: 0.09,       // espera entre capas si bajas muy rápido
  scrollPorCapa: 0.32,    // cuánto hay que bajar por capa (0.32 = un tercio de pantalla)

  // Arma tus alitas
  caidaAlita: 0.38,       // lo que tarda cada alita en caer a la bandeja
  entreAlitas: 0.05,      // diferencia entre una y otra
  banoAlita: 0.34,        // la salsa la cubre de arriba a abajo
  repetirBano: 0.17,      // cada cuánto baña otra si dejas presionado +

  // Sorbetes (el cambio de sabor usa cambioCuarto)
  entradaVaso: 0.55,      // el vaso cae y se asienta
  brote: 0.65,            // los ingredientes salen del vaso
  flotar: 5,              // vaivén de los ingredientes

  // Pedido
  vuelo: 0.65,            // el producto vuela al carrito
  empacarCada: 0.16,      // diferencia entre un producto y otro al caer en la funda

  // Martes Loco
  rasgar: 0.62,           // la grieta baja y las dos mitades caen

  // Siempre
  hojas: 11,              // vaivén de las sombras de hojas
};
