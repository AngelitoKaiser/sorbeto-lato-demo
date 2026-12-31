# Cómo agregar un combo a Martes Loco

Todo se hace en un solo archivo: `datos/promos.js`. Se puede desde el celular.

## Agregar un combo

1. Entra a github.com con tu cuenta y abre `sorbeto-lato-demo`.
2. Donde dice `main`, cambia a la rama **`pruebas`**.
3. Abre la carpeta `datos` y luego `promos.js`.
4. Toca el **lápiz** (Edit this file).
5. Busca el último combo, "Deliciolato". Termina con esta línea:

   ```
       },
   ```

6. Justo debajo, antes de `],`, pega esto:

   ```js
       {
         nombre: "Papi Loca",
         productos: [
           { cantidad: 1, seccion: "papiCarne", opcion: "grande" },
           { cantidad: 2, seccion: "gaseosa", opcion: "personal" },
         ],
         precio: 4.00,
         color: "#6a2c8f",
         activo: true,
       },
   ```

7. Cambia el nombre, los productos, el precio y el color.
8. Toca **Commit changes** y confirma.

El afiche, el precio normal tachado, la elección de sabores y el mensaje de
WhatsApp salen solos.

## Qué escribir en cada producto

| Producto | seccion | opcion |
|---|---|---|
| Hamburguesas | `hamburguesas` | `sencilla`, `con-huevo`, `doble`, `completa` |
| Alitas con papas | `alitas` | `4`, `6`, `8`, `10`, `15`, `20`, `30` |
| Papi carne | `papiCarne` | `pequena`, `grande` |
| Papas bacon | `papasBacon` | `pequena`, `grande` |
| Porción de papas | `papas` | `pequena`, `mediana`, `grande` |
| Pop corn chicken | `popCorn` | `pequena`, `grande` |
| Gaseosa | `gaseosa` | `personal` |
| Cola de 1 litro (solo en combos) | `colaLitro` | `litro` |
| Sorbete sencillo | `sorbetesSencillos` | `7oz`, `12oz`, `16oz` |
| Sorbete especial | `sorbetesEspeciales` | `7oz`, `12oz`, `16oz` |

Van entre comillas y con mayúsculas y minúsculas iguales a la tabla.

## Productos gratis y sabores limitados

A un producto del combo le puedes agregar:

- `gratis: true`: sale como "gratis".
- `sabores: 2`: el cliente elige como máximo 2 sabores distintos entre todos.
- `porConfirmar: true`: todavía no se sabe el tamaño. El combo sale sin precio tachado.
- `como: "Sorbete"`: lo que se lee en vez del nombre del menú.

**Cuando confirmes un tamaño:** pon la `opcion` correcta y borra `como` y `porConfirmar`.

## Colores que quedan bien

`#6a2c8f` morado · `#d92d1c` rojo · `#ffb91f` amarillo · `#86dcc4` menta ·
`#2360c6` azul · `#f07a24` naranja · `#ff9fbd` rosado

El color de las letras se elige solo para que se lean.

## Otros cambios

- **Quitar un combo por un tiempo:** cambia `activo: true` por `activo: false`.
- **Cambiar su precio:** cambia el número de `precio`, con punto: `4.25`.
- **Enseñar la demo un día que no es martes:** arriba del archivo, cambia
  `probarHoy: false` por `probarHoy: true`. Al terminar, vuelve a `false`.

- **Cambiar los precios de la porción de papas** (hoy son de ejemplo): en
  `datos/menu.js`, busca `papas:`, cambia los precios y pon `preciosDeEjemplo: false`.

## Poner los datos de pago reales

En `datos/local.js`, busca `pago:`:

1. Cambia `banco`, `tipo`, `cuenta`, `titular` y `cedula`.
2. En `deuna`, pega el enlace del local dentro de `enlace: ""`. Debe empezar con `https://`.
3. Sube la foto de su QR a la carpeta `fotos` con el nombre `qr-deuna.webp`. Si es
   `.png` o `.jpg`, súbela con ese final y escribe ese nombre en `qr:`.
4. **Al final**, cuando todo sea real, cambia `datosDeEjemplo: true` por `false`:
   se quitan los avisos de "ejemplo".
5. Haz una transferencia de $0.01 para comprobar que llega a la cuenta correcta.

Para quitar una forma de pago, cambia su `activo: true` por `activo: false`.

## Verificar un pedido

El cliente envía su ticket como imagen. El código cuadrado lleva adentro el pedido original.

1. Abre `panel.html` y sube la imagen que llegó por WhatsApp.
2. Mira **en la app del banco** cuánto llegó y escríbelo.
3. Verde: coincide. Rojo: falta dinero o el ticket ya se usó.
4. Prepara lo que dice "Pedido original", no lo que dice la imagen.
5. Toca **Aceptar pedido**. Si todavía no llega el dinero, toca **Dejarlo en Nuevos**.

## Llevar los pedidos

Debajo están los pedidos según cómo van:

| Estado | Qué significa | Botón |
|---|---|---|
| **Nuevos** | Llegó el ticket, falta revisar el pago | Revisar el pago |
| **Por preparar** | Aceptado. En efectivo dice cuánto cobrar | Empezar a preparar |
| **Preparando** | Está en la cocina | Entregar |
| **Entregados** | Terminado, con el total del día | |

El stock baja al aceptar. Si te equivocas, toca **Deshacer**. Si anulas un pedido que
no se empezó a preparar, su stock vuelve solo.

Los pedidos se guardan solo en ese equipo, también con el panel conectado.

## Llevar el stock

En `panel.html`, toca **Stock**:

1. En **Ingredientes**, escribe cuántas porciones preparaste de papas, huevo, tocino…
   Si uno se acaba, deja de venderse todo lo que lo lleva, también los combos.
   Las alitas se cuentan sueltas y los sorbetes, por vaso.
2. Cada pedido que aceptes las baja solas. Al llegar a 0, sale "Se acabó" en la página.
3. Si algo se termina antes, toca **Se acabó**. Ese botón manda sobre el número.
4. Si llega más, sube el número o toca **Hay**.

Lo que dejes sin número no se cuenta: siempre aparece, hasta que toques "Se acabó".
Las ventas que no pasan por el panel hay que bajarlas a mano.

Qué ingrediente lleva cada producto, y cuántas porciones gasta, está en
`datos/recetas.js`. Las hamburguesas usan sus `capas` de `datos/menu.js`.

Para verlo junto a la página del cliente, abre `demo.html`.

## Cambiar precios y agregar productos desde el panel

En `panel.html`, toca **Menú**:

- **Precio:** toca el número, escribe el nuevo y listo. "Volver a $…" regresa al anterior.
- **Agregar:** elige el grupo y toca el botón rojo. Hamburguesas y platos piden una foto
  (mejor con fondo blanco) y qué ingredientes llevan, para que el stock baje solo.
  Un sabor de sorbete o una bebida solo piden nombre y color.
- **Combo de Martes Loco:** toca **Armar combo**, elige qué trae y el precio. Te dice cuánto
  costaría suelto. Para dejar de mostrar uno, toca **Esconder**.
- Lo que agregaste se puede **Editar** o **Quitar**. Lo que ya venía en el menú se
  esconde con **Se acabó**, en Stock.

Sin conectar el panel real, estos cambios se quedan en ese equipo. Los que son para siempre van en
`datos/menu.js` y `datos/promos.js`.

## Conectar el panel real

Hace que el menú y el stock se vean en todos los celulares, y le pone clave al panel.
Usa Firebase, de Google. El plan gratis alcanza y no pide tarjeta.

1. Entra a https://console.firebase.google.com con la cuenta de Google que será dueña
   de los datos. Toca **Crear un proyecto** y ponle nombre. Google Analytics no hace falta.
2. En **Authentication**, toca **Comenzar**, elige **Correo electrónico/contraseña** y actívalo.
3. En **Authentication > Usuarios**, toca **Agregar usuario**: el correo y la clave de quien
   usará el panel. Copia el **UID** que aparece al lado.
4. En **Firestore Database**, toca **Crear base de datos** y elige **modo de producción**.
5. En **Firestore Database > Reglas**, borra lo que hay, pega todo `nube/firestore.rules`,
   cambia `PEGA-AQUI-EL-UID` por el UID del paso 3 y toca **Publicar**.
6. En la rueda, **Configuración del proyecto**, copia el **ID del proyecto** y la
   **Clave de API web** en `datos/conexion.js`. Si la clave no sale, agrega una **app web**
   ahí mismo: es el `apiKey`.

Esos dos datos se pueden ver sin peligro. La clave del panel no se escribe en ningún archivo.
Para que entre otra persona, repite el paso 3 y agrega su UID en las reglas, separado por coma.
Al conectar, el menú empieza como en `datos/`: lo que se probó en modo muestra no se sube.

## Cuándo se vacía el pedido del cliente

Al enviar o guardar el ticket, ese pedido termina: cuando cierra la ventana queda vacío.
Durante 3 horas puede tocar **Ver mi último ticket** para enviarlo otra vez.

## Si algo sale mal

- **El combo no aparece:** revisa que `seccion` y `opcion` estén como en la tabla,
  que el nombre no esté repetido y que diga `activo: true`.
- **Desaparece todo Martes Loco:** casi siempre falta una coma, una comilla o una
  llave. El resto de la página sigue funcionando. En GitHub, abre `promos.js`, toca **History** y
  compara con la versión anterior.

## Ver el cambio

- **En la computadora:** en la rama `pruebas`, botón verde **Code** → **Download ZIP**,
  descomprime y abre `index.html`.
- **En el celular:** el archivo único que recibiste no se actualiza solo. Hay que
  generarlo otra vez, o publicar la página.
