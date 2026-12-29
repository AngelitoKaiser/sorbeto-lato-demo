/* MARTES LOCO: los combos del martes.

   Para agregar uno, copia un combo entero (desde la llave { hasta la "},"),
   pégalo debajo y cámbiale los datos. Cada combo sale en su propio afiche.

   nombre     como se verá en el afiche y en WhatsApp (no repitas nombres)
   productos  qué trae. "seccion" y "opcion" son los de datos/menu.js:
                hamburguesas        sencilla, con-huevo, doble, completa
                alitas              4, 6, 8, 10, 15, 20, 30
                papiCarne, papasBacon, popCorn      pequena, grande
                gaseosa             personal
                sorbetesSencillos, sorbetesEspeciales   7oz, 12oz, 16oz
              Los sabores, aderezos y gaseosas los elige el cliente.
   precio     el de promoción. El normal, tachado, se suma solo del menú.
   color      el del afiche
   activo     false = no aparece */
const MARTES = {
  /* true = la página actúa como si hoy fuera martes. Sirve para enseñar
     la demo otro día. Déjalo en false. */
  probarHoy: false,

  combos: [
    {
      nombre: "Dúo Loco",
      productos: [
        { cantidad: 2, seccion: "hamburguesas", opcion: "sencilla" },
        { cantidad: 2, seccion: "gaseosa", opcion: "personal" },
      ],
      precio: 3.50,
      color: "#d92d1c",
      activo: true,
    },
    {
      nombre: "Alitas Locas",
      productos: [
        { cantidad: 1, seccion: "alitas", opcion: "6" },
        { cantidad: 2, seccion: "gaseosa", opcion: "personal" },
      ],
      precio: 5.25,
      color: "#ffb91f",
      activo: true,
    },
    {
      nombre: "Doble Frío",
      productos: [
        { cantidad: 1, seccion: "hamburguesas", opcion: "doble" },
        { cantidad: 1, seccion: "sorbetesSencillos", opcion: "12oz" },
      ],
      precio: 3.25,
      color: "#86dcc4",
      activo: true,
    },
    {
      nombre: "Pop Loco",
      productos: [
        { cantidad: 1, seccion: "popCorn", opcion: "grande" },
        { cantidad: 2, seccion: "sorbetesEspeciales", opcion: "7oz" },
      ],
      precio: 6.50,
      color: "#2360c6",
      activo: true,
    },
  ],
};
