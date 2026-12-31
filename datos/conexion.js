/* CONEXIÓN con la base de datos (Firebase).
   Vacío = modo muestra: cada equipo guarda lo suyo.
   Con los dos datos puestos, el menú y el stock se comparten entre todos los
   celulares y el panel pide correo y clave. Los pasos están en GUIA.md.

   Estos dos datos no son secretos: solo dicen a qué proyecto conectarse.
   Quién puede cambiar algo lo deciden las reglas de nube/firestore.rules.
   La clave del panel NUNCA se escribe aquí. */
const CONEXION = {
  proyecto: "",   // "ID del proyecto", por ejemplo: sorbeto-lato
  clave: "",      // "Clave de API web", empieza con AIza
};
