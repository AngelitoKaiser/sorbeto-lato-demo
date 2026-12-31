/* PANEL: entrar con correo y clave, y decir cómo va la conexión.
   Sin conexión puesta en datos/conexion.js no hace nada. */
if (NUBE) (() => {
  const $ = (s) => document.querySelector(s), caja = $(".entrar"), form = $(".entrar form"), problema = $(".entrar .problema"), boton = $(".entrar .aceptar");
  const linea = $(".conexion"), texto = $(".conexion span"), salir = $(".salir");
  const TEXTOS = {
    "al-dia": () => `Menú y stock al día en todos los celulares. Los pedidos, solo en este equipo. ${NUBE.correo}`,
    guardando: () => "Guardando…",
    "sin-internet": () => (NUBE.pendientes ? "Sin internet: lo último falta guardarse. No cierres esta página." : "Sin internet: puede haber cambios que no ves."),
    negado: () => "No se guardó: esta cuenta no tiene permiso.",
  };
  function pintar() {
    const dentro = !!NUBE.correo;
    document.body.classList.toggle("fuera", !dentro);
    caja.hidden = dentro;
    salir.hidden = !dentro;
    salir.disabled = NUBE.pendientes > 0; // primero se termina de guardar
    texto.textContent = dentro ? TEXTOS[NUBE.estado]() : "";
    linea.classList.toggle("mal", dentro && ["sin-internet", "negado"].includes(NUBE.estado));
  }
  const decir = (t) => { problema.hidden = !t; problema.textContent = t; };
  async function entrar() {
    const correo = form.correo.value.trim(), clave = form.clave.value;
    if (!correo || !clave) { decir("Escribe tu correo y tu clave."); return (correo ? form.clave : form.correo).focus(); }
    boton.disabled = true; boton.textContent = "Entrando…"; decir("");
    const mal = await NUBE.entrar(correo, clave);
    boton.disabled = false; boton.textContent = "Entrar";
    if (mal) return decir(mal);
    form.clave.value = "";
    scrollTo(0, 0);
  }
  form.onsubmit = (e) => { e.preventDefault(); if (!boton.disabled) entrar(); };
  $(".entrar .despues").onclick = async () => {
    const correo = form.correo.value.trim();
    if (!correo) { decir("Escribe tu correo y toca otra vez."); return form.correo.focus(); }
    decir(await NUBE.olvide(correo));
  };
  salir.onclick = () => NUBE.salir();
  NUBE.alCambiar(pintar);
  pintar();
})();
