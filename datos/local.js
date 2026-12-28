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
};
