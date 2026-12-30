/* MARTES LOCO: los combos del martes.

   Para agregar uno, copia un combo entero (desde la llave { hasta la "},"),
   pégalo debajo y cámbiale los datos. Cada combo sale en su propio afiche.

   nombre     como se verá en el afiche y en WhatsApp (no repitas nombres)
   productos  qué trae. "seccion" y "opcion" son los de datos/menu.js:
                hamburguesas        sencilla, con-huevo, doble, completa
                alitas              4, 6, 8, 10, 15, 20, 30
                papiCarne, papasBacon, popCorn      pequena, grande
                papas               pequena, mediana, grande
                gaseosa             personal
                colaLitro           litro
                sorbetesSencillos, sorbetesEspeciales   7oz, 12oz, 16oz
              Los sabores, aderezos y gaseosas los elige el cliente.
              Si hace falta, cada producto puede llevar además:
                gratis: true         sale como "gratis"
                sabores: 2           cuántos sabores distintos puede elegir
                como: "Sorbete"      otro nombre en vez del nombre del menú
                porConfirmar: true   falta saber el tamaño: el combo sale sin
                                     precio tachado. Al confirmarlo, corrige
                                     "opcion" y borra "como" y "porConfirmar".
   precio     el de promoción. El normal, tachado, se suma solo del menú.
   color      el del afiche
   activo     false = no aparece */
const MARTES = {
  /* true = la página actúa como si hoy fuera martes. Sirve para enseñar
     la demo otro día. Déjalo en false. */
  probarHoy: false,

  combos: [
    {
      nombre: "Latosferico",
      productos: [
        { cantidad: 1, seccion: "alitas", opcion: "30" },
        { cantidad: 1, seccion: "papasBacon", opcion: "pequena", como: "Papas bacon cheddar", gratis: true, porConfirmar: true },
        { cantidad: 1, seccion: "colaLitro", opcion: "litro" },
      ],
      precio: 20.00,
      color: "#d92d1c",
      activo: true,
    },
    {
      nombre: "Powerlato",
      productos: [
        { cantidad: 1, seccion: "alitas", opcion: "20" },
        { cantidad: 4, seccion: "sorbetesSencillos", opcion: "7oz", como: "Sorbete", sabores: 2, gratis: true, porConfirmar: true },
      ],
      precio: 15.00,
      color: "#2360c6",
      activo: true,
    },
    {
      nombre: "Compartelato",
      productos: [
        { cantidad: 1, seccion: "alitas", opcion: "6" },
        { cantidad: 2, seccion: "hamburguesas", opcion: "con-huevo" },
      ],
      precio: 7.50,
      color: "#ffb91f",
      activo: true,
    },
    {
      nombre: "Te lo mereces",
      productos: [
        { cantidad: 1, seccion: "alitas", opcion: "15" },
        { cantidad: 1, seccion: "hamburguesas", opcion: "con-huevo" },
        { cantidad: 1, seccion: "papasBacon", opcion: "pequena", como: "Papas bacon cheddar", gratis: true, porConfirmar: true },
        { cantidad: 2, seccion: "sorbetesSencillos", opcion: "7oz", como: "Sorbete", sabores: 1, gratis: true, porConfirmar: true },
      ],
      precio: 13.00,
      color: "#6a2c8f",
      activo: true,
    },
    {
      nombre: "Deliciolato",
      productos: [
        { cantidad: 1, seccion: "hamburguesas", opcion: "completa" },
        { cantidad: 1, seccion: "popCorn", opcion: "pequena" },
        { cantidad: 2, seccion: "gaseosa", opcion: "personal" },
      ],
      precio: 6.00,
      color: "#86dcc4",
      activo: true,
    },
  ],
};
