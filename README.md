# Sorbeto Lato' — demo

Demo con imágenes referenciales. No es el sitio oficial del local.
El trabajo va en la rama `pruebas`; no se publica desde `main`.

| Quiero cambiar… | Archivo |
|---|---|
| Precios, productos, sabores y sus colores | `datos/menu.js` |
| WhatsApp, recargo para llevar y formas de pago | `datos/local.js` |
| Pestañas del menú: qué trae cada una, tarjeta grande y colores | `datos/vitrina.js` |
| Cuartos de la portada y sus colores | `datos/portada.js` |
| Foto y capas de cada hamburguesa | `datos/menu.js` (`foto`, `capas`) |
| Qué ingrediente gasta cada producto | `datos/recetas.js` |
| Aderezos (nombre, color, efecto, activo) | `datos/menu.js` (`aderezos`) |
| Gaseosas (nombre, foto, activo) | `datos/menu.js` (`gaseosa`) |
| Combos de Martes Loco | `datos/promos.js` |
| Duración de las animaciones | `datos/tiempos.js` |
| Una foto | `fotos/`, con el mismo nombre y fondo transparente |

Paso a paso para agregar un combo: [GUIA.md](GUIA.md).

Para verla en la computadora, abre `index.html`.
Si una foto nueva tiene fondo, `herramientas/recortar.py` explica cómo quitarlo.

## Fotos

Son imágenes referenciales. Reemplázalas con el mismo nombre (formato WebP,
fondo transparente, recortadas al borde del producto). Las alitas y el pomo van
sin color: el del aderezo lo pone el código.

Un sorbete con foto propia lleva `foto` e `ingredientes` en `datos/menu.js`
(hoy los 22). Si a uno le quitas la foto, usa un vaso pintado por código.
Las fotos sin recortar están en `originales/`; la página no las usa.

El queso y la tapa del pan se sacaron de la foto de la hamburguesa sencilla.

## Ticket y panel

- `codigo/ticket.js` dibuja el ticket y `codigo/codigo-pedido.js` escribe y lee el QR con el pedido.
- `panel.html` verifica un ticket: recalcula con los precios de `datos/menu.js` y compara con lo que llegó.
- `codigo/stock.js` guarda porciones y lo que se acabó; lo usan la página y el panel (`codigo/panel-stock.js`).
- `codigo/cambios.js` aplica encima de `datos/` los precios, productos y combos que se cambian en el panel (`codigo/panel-menu.js`).
  También se guardan en el navegador. La página del cliente se vuelve a cargar cuando cambian.
- `codigo/nube.js` comparte el menú y el stock por Firestore (API REST, sin librerías) si `datos/conexion.js` tiene datos.
  `codigo/panel-entrar.js` pide correo y clave. Quién puede escribir lo deciden las reglas de `nube/firestore.rules`.
  Para probar sin cuenta: `firebase emulators:start --project demo-sorbeto` dentro de `nube/`, y en `CONEXION`
  `prueba: { datos: "http://localhost:8080", cuentas: "http://localhost:9099" }`.
- `demo.html` muestra la página del cliente y el panel juntos.
- `codigo/externo/`: qrcode-generator 1.4.4 (MIT) para crear el QR y jsQR 1.4.0 (Apache-2.0) para leerlo; jsQR solo se carga en el panel.
