/* DATOS DEL LOCAL */
const LOCAL = {
  nombre: "Sorbeto Lato'",

  /* Número que recibe los pedidos: código de país y número, solo dígitos.
     Ecuador: 593 y el celular sin el 0. Vacío = WhatsApp pregunta a quién enviarlo.
     Ojo: quien abra la página puede ver este número. */
  whatsapp: "",

  /* Recargo para llevar. null = por confirmar.
     Ejemplo: recargo: 0.25, por: "pedido"  (o "producto") */
  paraLlevar: { recargo: null, por: "pedido" },

  /* FORMAS DE PAGO. activo: false = no aparece.
     Ojo: quien abra la página puede ver estos datos. */
  pago: {
    /* true = salen avisos de que los datos son de ejemplo.
       Cambia a false solo cuando TODOS los datos de abajo sean los reales. */
    datosDeEjemplo: true,

    efectivo: { activo: true },

    transferencia: {
      activo: true,
      banco: "Banco de ejemplo",
      tipo: "Cuenta de ahorros",
      cuenta: "0000000000",
      titular: "Nombre del titular",
      cedula: "0000000000",   // cédula o RUC
    },

    /* enlace  el enlace de cobro del local, completo, con https://
       qr      la foto de su QR, dentro de /fotos/ */
    deuna: { activo: true, enlace: "", qr: "qr-deuna.webp" },
  },
};
