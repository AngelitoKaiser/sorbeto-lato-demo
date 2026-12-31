/* NUBE: guarda y lee en Firebase, sin instalar nada (usa su API por internet).
   Si datos/conexion.js está vacío, NUBE es null y todo se queda en el equipo.

   Cada cosa compartida (menú, stock) es un "canal". Un cambio se escribe como
   una función que modifica los datos: se aplica sobre lo último que haya en la
   nube, y si otro celular guardó en ese momento, se vuelve a leer y a aplicar.
   Así dos personas pueden usar el panel a la vez sin pisarse. */
const NUBE = (() => {
  if (typeof CONEXION === "undefined" || !CONEXION.proyecto || !CONEXION.clave) return null;
  const { proyecto, clave, prueba } = CONEXION, LLAVE = "sorbeto-sesion"; // "prueba": base de datos local, para desarrollar
  const DATOS = `${prueba?.datos || "https://firestore.googleapis.com"}/v1/projects/${proyecto}/databases/(default)/documents/`;
  const CUENTAS = prueba ? prueba.cuentas + "/identitytoolkit.googleapis.com" : "https://identitytoolkit.googleapis.com";
  const FICHAS = prueba ? prueba.cuentas + "/securetoken.googleapis.com" : "https://securetoken.googleapis.com";
  const enPanel = !!document.querySelector("#carta"), oyentes = [], canales = [];
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const azar = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

  // Sin respuesta en 15 segundos cuenta como sin internet
  async function pedir(url, opciones = {}) {
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 15000);
    try {
      const r = await fetch(url, { cache: "no-store", ...opciones, signal: corte.signal });
      return { codigo: r.status, datos: await r.json().catch(() => ({})) };
    } catch { return { codigo: 0, datos: {} }; } finally { clearTimeout(reloj); }
  }
  const json = (cuerpo, mas) => ({ method: "POST", headers: { "Content-Type": "application/json", ...mas }, body: JSON.stringify(cuerpo) });

  /* ---------- Sesión del panel ---------- */
  let sesion = null, renovando = null;
  const recordar = () => { try { if (sesion) localStorage.setItem(LLAVE, JSON.stringify({ correo: sesion.correo, renovar: sesion.renovar })); else localStorage.removeItem(LLAVE); } catch { /* se pide otra vez al volver */ } };
  if (enPanel) try { const g = JSON.parse(localStorage.getItem(LLAVE)); if (g?.renovar) sesion = { ...g, ficha: "", vence: 0 }; } catch { /* sin sesión guardada */ }
  // Devuelve la ficha para escribir, "" si no hay internet o null si hay que entrar otra vez
  async function ficha() {
    if (!sesion) return null;
    if (sesion.ficha && Date.now() < sesion.vence) return sesion.ficha;
    renovando ||= (async () => {
      const r = await pedir(`${FICHAS}/v1/token?key=${clave}`, json({ grant_type: "refresh_token", refresh_token: sesion.renovar }));
      if (r.codigo === 200) { Object.assign(sesion, { ficha: r.datos.id_token, renovar: r.datos.refresh_token, vence: Date.now() + (r.datos.expires_in - 120) * 1000 }); recordar(); return sesion.ficha; }
      if (r.codigo !== 400) return "";
      sesion = null; recordar(); avisar(); // cambiaron la clave o quitaron la cuenta
      return null;
    })().finally(() => (renovando = null));
    return renovando;
  }
  const SIN_RED = "No hay internet. Prueba otra vez.";
  async function entrar(correo, contrasena) {
    const r = await pedir(`${CUENTAS}/v1/accounts:signInWithPassword?key=${clave}`, json({ email: correo, password: contrasena, returnSecureToken: true })), e = r.datos.error?.message || "";
    if (r.codigo !== 200) return !r.codigo ? SIN_RED : /TOO_MANY/.test(e) ? "Demasiados intentos. Espera unos minutos." : /DISABLED/.test(e) ? "Esta cuenta está desactivada." : /INVALID|NOT_FOUND|MISSING/.test(e) && !/API_KEY/.test(e) ? "El correo o la clave no son correctos." : "No se pudo entrar. Revisa los datos de datos/conexion.js.";
    // Tener cuenta no basta: tiene que estar en las reglas
    const p = await pedir(`${DATOS}equipo/yo?key=${clave}`, { headers: { Authorization: "Bearer " + r.datos.idToken } });
    if (!p.codigo) return SIN_RED;
    if (p.codigo !== 200 && p.codigo !== 404) return "Esta cuenta no tiene permiso para usar el panel.";
    sesion = { correo: r.datos.email, renovar: r.datos.refreshToken, ficha: r.datos.idToken, vence: Date.now() + (r.datos.expiresIn - 120) * 1000 };
    recordar();
    canales.forEach((c) => c.mirar());
    avisar();
    return "";
  }
  async function olvide(correo) {
    const r = await pedir(`${CUENTAS}/v1/accounts:sendOobCode?key=${clave}`, json({ requestType: "PASSWORD_RESET", email: correo }));
    return r.codigo ? "Si ese correo tiene cuenta, le llegará un mensaje para cambiar la clave. Mira también en spam." : SIN_RED;
  }

  /* ---------- Documentos ---------- */
  const caidos = new Set(); // canales que no logran hablar con la nube
  let negado = false;
  const avisar = () => oyentes.forEach((f) => f());
  const marcar = (nombre, mal) => { if (caidos.has(nombre) !== mal) { caidos[mal ? "add" : "delete"](nombre); avisar(); } };
  // null = no se pudo leer
  async function leer(ruta) {
    const r = await pedir(`${DATOS}${ruta}?key=${clave}`);
    if (r.codigo === 404 && r.datos.error?.status === "NOT_FOUND") return { texto: null, version: "" };
    return r.codigo === 200 ? { texto: r.datos.fields?.texto?.stringValue ?? null, marca: r.datos.fields?.marca?.stringValue, version: r.datos.updateTime } : null;
  }
  // Escribe solo si nadie cambió el documento desde "version"
  async function escribir(ruta, texto, marca, version) {
    const f = await ficha();
    if (f === null) return { estado: "entrar" };
    if (!f) return { estado: "red" };
    const orden = { update: { name: `projects/${proyecto}/databases/(default)/documents/${ruta}`, fields: { texto: { stringValue: texto }, marca: { stringValue: marca } } } };
    if (version !== undefined) orden.currentDocument = version ? { updateTime: version } : { exists: false };
    const r = await pedir(`${DATOS.slice(0, -1)}:commit?key=${clave}`, json({ writes: [orden] }, { Authorization: "Bearer " + f }));
    if (r.codigo === 200) return { estado: "listo", version: r.datos.commitTime };
    if (r.codigo === 401) { if (sesion) sesion.ficha = ""; return { estado: "red" }; }
    if (r.codigo === 403) return { estado: "negado" };
    return { estado: r.codigo === 409 || r.codigo === 404 || (r.codigo === 400 && r.datos.error?.status === "FAILED_PRECONDITION") ? "choque" : r.codigo === 400 ? "negado" : "red" };
  }

  /* alLlegar(datos)   recibe lo que hay en la nube; puede tardar (devolver una promesa)
     preparar(datos)   antes de escribir, por ejemplo para subir las fotos aparte */
  function canal(nombre, { cada, alLlegar, preparar }) {
    let version = null, cola = [], trabajando = false, mirando = false;
    const interpretar = (t) => { try { return JSON.parse(t) || {}; } catch { return {}; } };
    async function mirar() {
      if (mirando || trabajando || cola.length) return;
      mirando = true;
      const d = await leer("local/" + nombre);
      mirando = false;
      marcar(nombre, !d);
      // Si mientras tanto se cambió algo aquí, lo leído ya es viejo
      if (!d || trabajando || cola.length || d.version === version) return;
      if (await alLlegar(interpretar(d.texto)) !== false && !trabajando) version = d.version;
    }
    async function trabajar() {
      if (trabajando) return;
      trabajando = true;
      let marca = "", tanda = 0, pausa = 1000;
      while (cola.length) {
        const d = await leer("local/" + nombre);
        let r = { estado: "red" };
        if (d && marca && d.marca === marca) r = { estado: "listo", version: d.version }; // sí se había guardado; se perdió la respuesta
        else if (d) {
          const datos = interpretar(d.texto);
          tanda = cola.length;
          cola.forEach((op) => op(datos));
          marca = azar();
          const listo = preparar ? await preparar(datos) : datos;
          if (listo) r = await escribir("local/" + nombre, JSON.stringify(listo), marca, d.version);
          if (r.estado === "listo") r.datos = datos;
        }
        if (r.estado === "listo") {
          cola.splice(0, tanda);
          version = null; // la próxima mirada trae lo que quedó
          marca = ""; pausa = 1000; negado = false;
        } else if (r.estado === "negado") { cola = []; version = null; negado = true; avisar(); }
        else if (r.estado === "entrar") break; // sigue al entrar otra vez
        else if (r.estado === "red") { marcar(nombre, true); avisar(); await espera(pausa); pausa = Math.min(pausa * 2, 15000); continue; }
        else await espera(100 + Math.random() * 400); // otro celular guardó justo ahora: se vuelve a leer
        marcar(nombre, false);
      }
      trabajando = false;
      avisar();
      if (!cola.length) mirar();
    }
    const yo = {
      mirar: () => (cola.length ? trabajar() : mirar()),
      cambiar(op) { cola.push(op); trabajar(); avisar(); },
      releer() { version = null; mirar(); },
      get pendientes() { return cola.length; },
    };
    canales.push(yo);
    setTimeout(mirar);
    setInterval(() => document.visibilityState === "visible" && mirar(), cada * 1000);
    return yo;
  }
  const volver = () => document.visibilityState === "visible" && canales.forEach((c) => c.mirar());
  document.addEventListener("visibilitychange", volver);
  addEventListener("online", volver);
  const pendientes = () => canales.reduce((t, c) => t + c.pendientes, 0);
  addEventListener("beforeunload", (e) => { if (pendientes()) e.preventDefault(); });

  // La primera vez se espera el menú de hoy, para no mostrar un precio y cambiarlo
  // enseguida. Si internet está lento, a los 2 segundos sale lo que hay
  const raiz = document.documentElement, VISTO = "sorbeto-visto";
  let nuevo = false;
  try { nuevo = !enPanel && !localStorage.getItem(VISTO); } catch { /* no se puede recordar: no se espera */ }
  const descubrir = () => raiz.classList.remove("esperando");
  if (nuevo) { raiz.classList.add("esperando"); setTimeout(descubrir, 2000); }

  return {
    // El menú ya se leyó; si hay que cargar la página de nuevo, sigue tapada
    menuListo(recarga) {
      if (enPanel) return;
      try { localStorage.setItem(VISTO, "1"); } catch { /* igual que arriba */ }
      if (!recarga) descubrir();
    },
    canal, entrar, olvide, enPanel,
    alCambiar(f) { oyentes.push(f); },
    get correo() { return sesion?.correo || ""; },
    get estado() { return negado ? "negado" : caidos.size ? "sin-internet" : pendientes() ? "guardando" : "al-dia"; },
    get pendientes() { return pendientes(); },
    salir() { sesion = null; recordar(); avisar(); },
    leerFoto: async (id) => (await leer(`fotos/${id}`))?.texto || null,
    subirFoto: async (id, texto) => (await escribir(`fotos/${id}`, texto, "")).estado === "listo",
  };
})();
