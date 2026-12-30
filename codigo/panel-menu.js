/* PANEL, vista Menú: cambiar precios, agregar productos y armar combos.
   Lo que se guarda y cómo se aplica está en cambios.js */
(() => {
  const seccion = document.querySelector("#carta"), $ = (s) => seccion.querySelector(s);
  const crear = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    if (etiqueta === "button") el.type = "button";
    return el;
  };
  const { dinero } = PEDIDO, SIN_ESPACIO = "No se guardó: ya no hay espacio en este equipo. Quita algún producto con foto y prueba otra vez.";
  const COLORES = [["#f4536f", "Rosado"], ["#d92d1c", "Rojo"], ["#ff7a12", "Naranja"], ["#ffc42e", "Amarillo"], ["#4fae5a", "Verde"], ["#62d1a4", "Menta"], ["#2360c6", "Azul"], ["#7a3fa0", "Morado"], ["#74412a", "Café"], ["#f6ecd8", "Crema"]];
  let reloj = 0;
  function decir(texto, mal = false) {
    const aviso = $(".aviso-carta");
    aviso.textContent = "";
    clearTimeout(reloj);
    if (!texto) return;
    requestAnimationFrame(() => { aviso.classList.toggle("mal", mal); aviso.textContent = texto; });
    reloj = setTimeout(() => (aviso.textContent = ""), mal ? 9000 : 6000); // no tapa los botones para siempre
  }

  /* ---------- Lista de precios ---------- */
  const deMenu = (s) => MENU[s].opciones.map((o) => ({ clave: `${s}/${o.id}`, corto: o.nombre || MENU[s].nombre, nombre: PEDIDO.nombre({ seccion: s, opcion: o.id }), precio: o.precio, nuevo: o.nuevo && o.id }));
  const agregados = (...tipos) => { const n = CAMBIOS.sabores(...tipos); return n.length ? [{ titulo: "Agregados", filas: n.map((x) => ({ corto: x.nombre, nombre: x.nombre, nuevo: x.id })) }] : []; };
  const GRUPOS = [
    { titulo: "Hamburguesas", agregar: ["hamburguesas", "Agregar hamburguesa"], partes: () => [{ filas: deMenu("hamburguesas") }] },
    { titulo: "Alitas", partes: () => [{ filas: deMenu("alitas") }] },
    { titulo: "Papas y otros", agregar: ["plato", "Agregar plato"], partes: () => ["papiCarne", "popCorn", "papasBacon", "papas", ...Object.keys(MENU).filter((s) => MENU[s].nuevo)].map((s) => ({ titulo: MENU[s].nombre, plato: MENU[s].nuevo && s, filas: deMenu(s) })) },
    { titulo: "Sorbetos", agregar: ["sorbetesSencillos", "Agregar sabor"], partes: () => [{ titulo: "Sencillos", filas: deMenu("sorbetesSencillos") }, { titulo: "Especiales", filas: deMenu("sorbetesEspeciales") }, ...agregados("sorbetesSencillos", "sorbetesEspeciales")] },
    { titulo: "Bebidas", agregar: ["gaseosa", "Agregar bebida"], partes: () => [{ filas: [...deMenu("gaseosa"), ...deMenu("colaLitro")] }, ...agregados("gaseosa")] },
    { titulo: "Martes Loco", agregar: ["combo", "Armar combo"], partes: () => [{ filas: CAMBIOS.combos.filter((c) => c.activo || c.oculto).map((c) => ({ clave: `combo/${c.nombre}`, corto: c.nombre, nombre: `Combo ${c.nombre}`, precio: c.precio, combo: c, nuevo: c.nuevo && c.nombre })) }] },
  ];
  let abierto = 0;
  const chips = GRUPOS.map((g, i) => {
    const b = crear("button", "", g.titulo);
    b.onclick = () => { decir(""); abrir(i); };
    $(".grupos").append(b);
    return b;
  });

  function campoPrecio(f) {
    const caja = crear("label", "precio"), campo = crear("input");
    Object.assign(campo, { type: "text", inputMode: "decimal", autocomplete: "off", placeholder: "0.00", maxLength: 7, value: f.precio ? f.precio.toFixed(2) : "" });
    campo.setAttribute("aria-label", `Precio, ${f.nombre}`);
    campo.onfocus = () => campo.select();
    campo.onkeydown = (e) => { if (e.key === "Enter") campo.blur(); };
    campo.onchange = () => {
      const n = CAMBIOS.monto(campo.value);
      if (!n || n >= 1000) { campo.value = f.precio ? f.precio.toFixed(2) : ""; return decir("Escribe un precio como 3.50", true); }
      const bien = CAMBIOS.precio(f.clave, n);
      decir(bien ? `${f.nombre}: ${dinero(n)}. Ya salió en la página.` : SIN_ESPACIO, !bien);
    };
    caja.append(crear("i", "", "$"), campo);
    return caja;
  }
  // Botón que pide un segundo toque
  function quitar(nombre, hacer) {
    const b = crear("button", "enlace", "Quitar");
    b.setAttribute("aria-label", `Quitar ${nombre}`);
    b.onclick = () => {
      if (b.classList.contains("seguro")) return hacer();
      b.classList.add("seguro"); b.textContent = "¿Seguro? Quitar";
      setTimeout(() => { b.classList.remove("seguro"); b.textContent = "Quitar"; }, 4000);
    };
    return b;
  }
  const enCombos = (prueba) => CAMBIOS.combos.filter((c) => c.productos.some(prueba)).map((c) => c.nombre);
  function botonesNuevo(id, nombre, combo) {
    const editar = crear("button", "enlace", "Editar");
    editar.setAttribute("aria-label", `Editar ${nombre}`);
    editar.onclick = () => (combo ? editor("combo", CAMBIOS.comboNuevo(id)) : editor(CAMBIOS.nuevo(id).tipo, CAMBIOS.nuevo(id)));
    return [editar, quitar(nombre, () => {
      const usan = combo ? [] : enCombos((p) => p.seccion === id || (p.seccion === "hamburguesas" && p.opcion === id));
      if (usan.length) return decir(`${nombre} está en el combo ${usan.join(" y ")}. Sácalo de ahí primero.`, true);
      if (combo) CAMBIOS.quitarCombo(id); else CAMBIOS.quitar(id);
      decir(`Quitaste ${nombre}.`);
    })];
  }
  function fila(f) {
    const li = crear("li"), que = crear("div", "carta-que"), pie = crear("div", "carta-pie");
    que.append(crear("b", "", f.corto));
    if (f.combo) que.append(crear("span", "", f.combo.productos.map((p) => `${p.cantidad > 1 ? p.cantidad + " x " : ""}${COMBOS.nombreDe(f.combo, { ...p, opcion: String(p.opcion) })}`).join(", ")));
    li.append(que);
    if (f.clave) li.append(campoPrecio(f));
    const real = f.clave && CAMBIOS.original(f.clave);
    if (real !== undefined && real !== null && f.clave) {
      const b = crear("button", "enlace", `Volver a ${dinero(real)}`);
      b.setAttribute("aria-label", `Volver a ${dinero(real)}, ${f.nombre}`);
      b.onclick = () => { CAMBIOS.precio(f.clave, real); decir(`${f.nombre} volvió a ${dinero(real)}.`); };
      pie.append(b);
    }
    if (f.combo) {
      const normal = COMBOS.normal(f.combo), ver = crear("button", "enlace", f.combo.oculto ? "Mostrar" : "Esconder");
      if (normal) que.append(crear("span", normal <= f.precio ? "ojo" : "", `Suelto cuesta ${dinero(normal)}`));
      if (f.combo.oculto) que.append(crear("span", "ojo", "No sale en la página"));
      ver.setAttribute("aria-label", `${ver.textContent} ${f.nombre}`);
      ver.onclick = () => { CAMBIOS.mostrar(f.combo.nombre, !!f.combo.oculto); decir(f.combo.oculto ? `${f.nombre} sale otra vez en la página.` : `${f.nombre} ya no sale en la página.`); };
      pie.append(ver);
    }
    if (f.nuevo) pie.append(...botonesNuevo(f.nuevo, f.nombre, !!f.combo));
    if (pie.childElementCount) li.append(pie);
    return li;
  }
  function abrir(i) {
    abierto = i;
    const g = GRUPOS[i], mas = $(".agregar-nuevo");
    chips.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    $(".partes").replaceChildren(...g.partes().map((p) => {
      const caja = crear("section"), lista = crear("ul");
      if (p.titulo) caja.append(crear("h3", "", p.titulo));
      lista.append(...p.filas.map(fila));
      caja.append(lista);
      if (p.plato) { const pie = crear("div", "carta-pie"); pie.append(...botonesNuevo(p.plato, p.titulo)); caja.append(pie); }
      return caja;
    }));
    mas.hidden = !g.agregar;
    if (!g.agregar) return;
    mas.textContent = g.agregar[1];
    mas.onclick = () => editor(g.agregar[0]);
  }
  CAMBIOS.alCambiar(() => abrir(abierto));

  /* ---------- Foto: se achica y se le quita el fondo blanco ---------- */
  async function prepararFoto(img, sinFondo) {
    const k = Math.min(1, 560 / Math.max(img.naturalWidth, img.naturalHeight)), l = crear("canvas"), W = (l.width = Math.max(1, Math.round(img.naturalWidth * k))), H = (l.height = Math.max(1, Math.round(img.naturalHeight * k))), c = l.getContext("2d", { willReadFrequently: true });
    c.imageSmoothingQuality = "high";
    c.drawImage(img, 0, 0, W, H);
    let final = l, calado = false;
    if (sinFondo) {
      const d = c.getImageData(0, 0, W, H), p = d.data, fuera = new Uint8Array(W * H), cola = [];
      const fondo = (i) => { const a = p[i * 4], b = p[i * 4 + 1], e = p[i * 4 + 2]; return p[i * 4 + 3] < 20 || (Math.min(a, b, e) > 198 && Math.max(a, b, e) - Math.min(a, b, e) < 18); };
      const entra = (i) => { if (!fuera[i] && fondo(i)) { fuera[i] = 1; cola.push(i); } };
      for (let x = 0; x < W; x++) { entra(x); entra((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { entra(y * W); entra(y * W + W - 1); }
      while (cola.length) { const i = cola.pop(), x = i % W; if (x) entra(i - 1); if (x < W - 1) entra(i + 1); if (i >= W) entra(i - W); if (i < W * (H - 1)) entra(i + W); }
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let i = 0; i < W * H; i++) {
        if (fuera[i]) { p[i * 4 + 3] = 0; continue; }
        const x = i % W, y = (i - x) / W;
        if ((x && fuera[i - 1]) || (x < W - 1 && fuera[i + 1]) || fuera[i - W] || fuera[i + W]) p[i * 4 + 3] = Math.min(p[i * 4 + 3], 120); // orilla suave
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      if (x1 - x0 > W * 0.15 && y1 - y0 > H * 0.15) { // si no quedó nada, se deja la foto entera
        c.putImageData(d, 0, 0);
        final = crear("canvas");
        final.width = x1 - x0 + 1; final.height = y1 - y0 + 1;
        final.getContext("2d").drawImage(l, -x0, -y0);
        calado = true;
      }
    }
    const webp = final.toDataURL("image/webp", 0.82);
    return webp.startsWith("data:image/webp") ? webp : final.toDataURL(calado ? "image/png" : "image/jpeg", 0.82); // Safari no escribe webp
  }

  /* ---------- Formulario ---------- */
  const hoja = document.querySelector(".editor"), form = hoja.querySelector("form");
  hoja.addEventListener("click", (e) => e.target === hoja && hoja.close());
  const TITULOS = { hamburguesas: "hamburguesa", plato: "plato", sorbetesSencillos: "sabor", sorbetesEspeciales: "sabor", gaseosa: "bebida", combo: "combo" };
  const campo = (texto, el, ayuda) => { const l = crear("label", "campo"); l.append(crear("span", "", texto), el); if (ayuda) l.append(crear("small", "", ayuda)); return l; };
  const entrada = (valor, mas) => Object.assign(crear("input"), { type: "text", autocomplete: "off", value: valor || "", ...mas });
  const conSigno = (el) => { const c = crear("span", "precio"); c.append(crear("i", "", "$"), el); return c; };
  const grupo = (texto, ...que) => { const f = crear("fieldset", "campo"); f.append(crear("legend", "", texto), ...que); return f; };
  const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

  function editor(tipo, viejo) {
    const esCombo = tipo === "combo", esSorbete = tipo.startsWith("sorbetes"), conPrecio = tipo === "hamburguesas" || esCombo, conFoto = ["hamburguesas", "plato", "gaseosa"].includes(tipo), conReceta = tipo === "hamburguesas" || tipo === "plato";
    const de = { tipo, color: viejo?.color || COLORES[esCombo ? 6 : 0][0], foto: viejo?.foto || "", receta: { ...viejo?.receta } }, extras = [];
    const cabeza = crear("div", "editor-cabeza"), cuerpo = crear("div", "editor-cuerpo"), cerrar = crear("button", "enlace", "Cerrar"), error = crear("p", "problema"), listo = crear("button", "aceptar", viejo ? "Guardar cambios" : `Agregar ${TITULOS[tipo]}`);
    const titulo = crear("h2", "", viejo ? `Editar ${TITULOS[tipo]}` : tipo === "gaseosa" ? "Nueva bebida" : tipo === "hamburguesas" ? "Nueva hamburguesa" : `Nuevo ${TITULOS[tipo]}`);
    titulo.id = "editor-titulo";
    cerrar.onclick = () => hoja.close();
    cabeza.append(titulo, cerrar);
    error.setAttribute("role", "alert"); error.hidden = true;

    const nombre = entrada(viejo?.nombre, { maxLength: esCombo ? 16 : 24 });
    cuerpo.append(campo("Nombre", nombre, tipo === "hamburguesas" ? "Sin la palabra “hamburguesa”: por ejemplo, Hawaiana" : ""));

    if (esSorbete) {
      const caja = crear("div", "marca"), botones = [["sorbetesSencillos", "Sencillo"], ["sorbetesEspeciales", "Especial"]].map(([t, texto]) => { const b = crear("button", "", texto); b.onclick = () => { de.tipo = t; pintar(); }; caja.append(b); return [t, b]; });
      const nota = crear("small"), pintar = () => { botones.forEach(([t, b]) => b.setAttribute("aria-pressed", t === de.tipo)); nota.textContent = MENU[de.tipo].opciones.map((o) => `${o.nombre} ${dinero(o.precio)}`).join(", "); };
      pintar();
      cuerpo.append(grupo("Tipo", caja, nota));
    }
    const precio = entrada(viejo ? (viejo.precio ?? viejo.opciones?.[0].precio)?.toFixed(2) : "", { inputMode: "decimal", placeholder: "0.00", maxLength: 7 });
    if (tipo === "hamburguesas") cuerpo.append(campo("Precio", conSigno(precio)));

    // Plato: un precio, o varios tamaños
    const tamanos = [];
    if (tipo === "plato") {
      const lista = crear("div", "tamanos"), otro = crear("button", "enlace", "Agregar otro tamaño");
      const pintar = () => { lista.replaceChildren(...tamanos.map((t) => t.el)); tamanos.forEach((t) => { t.nombre.hidden = t.quita.hidden = tamanos.length < 2; }); otro.hidden = tamanos.length > 3; };
      const sumar = (o) => {
        const t = { id: o?.id, nombre: entrada(o?.nombre, { placeholder: "Pequeña", maxLength: 14 }), precio: entrada(o?.precio?.toFixed(2), { inputMode: "decimal", placeholder: "0.00", maxLength: 7 }), quita: crear("button", "enlace", "Quitar"), el: crear("div") };
        t.nombre.setAttribute("aria-label", "Nombre del tamaño"); t.precio.setAttribute("aria-label", "Precio");
        t.quita.onclick = () => { tamanos.splice(tamanos.indexOf(t), 1); pintar(); };
        t.el.append(t.nombre, conSigno(t.precio), t.quita);
        tamanos.push(t); pintar();
      };
      if (viejo) viejo.opciones.forEach(sumar); else sumar();
      otro.onclick = () => { sumar(); tamanos.at(-1).nombre.focus(); };
      cuerpo.append(grupo("Precio", lista, otro));
    }

    // El mismo producto en dos renglones se junta en uno
    const productosDe = () => de.trae.map((r) => r.leer()).reduce((t, p) => { const y = t.find((x) => x.seccion === p.seccion && x.opcion === p.opcion); if (y) y.cantidad += p.cantidad; else t.push(p); return t; }, []);
    if (esCombo) {
      const TODO = Object.keys(MENU).flatMap((s) => MENU[s].opciones.map((o) => [`${s}/${o.id}`, PEDIDO.nombre({ seccion: s, opcion: o.id })]));
      const lista = crear("div", "trae"), otro = crear("button", "enlace", "Agregar otro producto"), cuenta = crear("small");
      de.trae = [];
      const contar = () => {
        const c = { productos: productosDe() }, normal = c.productos.length ? COMBOS.normal(c) : null, n = CAMBIOS.monto(precio.value);
        cuenta.textContent = normal === null ? "" : `Suelto cuesta ${dinero(normal)}${n && n < normal ? `. El cliente ahorra ${dinero(normal - n)}` : n ? ". El combo no sale más barato" : ""}`;
      };
      const sumar = (p) => {
        const r = { q: p?.cantidad || 1, resto: p }, el = crear("div"), sel = crear("select"), menos = crear("button", "", "−"), n = crear("output", "", r.q), mas = crear("button", "", "+"), gratis = crear("input"), l = crear("label", "gratis"), quita = crear("button", "enlace", "Quitar"), pasos = crear("div", "cuenta");
        sel.append(...TODO.map(([v, t]) => Object.assign(crear("option", "", t), { value: v })));
        if (p) sel.value = `${p.seccion}/${p.opcion}`;
        sel.setAttribute("aria-label", "Producto"); menos.setAttribute("aria-label", "Uno menos"); mas.setAttribute("aria-label", "Uno más");
        gratis.type = "checkbox"; gratis.checked = !!p?.gratis;
        l.append(gratis, "Sale como gratis");
        const poner = (v) => { r.q = Math.min(9, Math.max(1, v)); n.textContent = r.q; menos.disabled = r.q === 1; contar(); };
        menos.onclick = () => poner(r.q - 1); mas.onclick = () => poner(r.q + 1);
        sel.onchange = contar;
        quita.onclick = () => { de.trae.splice(de.trae.indexOf(r), 1); el.remove(); contar(); };
        r.leer = () => { const i = sel.value.indexOf("/"); return { cantidad: r.q, seccion: sel.value.slice(0, i), opcion: sel.value.slice(i + 1), ...(gratis.checked && { gratis: true }) }; };
        pasos.append(menos, n, mas);
        el.append(sel, pasos, l, quita);
        de.trae.push(r); lista.append(el); poner(r.q);
      };
      if (viejo) viejo.productos.forEach(sumar); else sumar();
      otro.onclick = () => sumar();
      precio.oninput = contar;
      cuerpo.append(grupo("Qué trae", lista, otro), campo("Precio del combo", conSigno(precio)), cuenta);
      contar();
    }

    if (esCombo || esSorbete || tipo === "gaseosa") {
      const paleta = crear("div", "paleta"), pintar = () => [...paleta.children].forEach((b) => b.setAttribute("aria-pressed", b.dataset.color === de.color));
      for (const [c, t] of COLORES) { const b = crear("button"); b.dataset.color = c; b.style.background = c; b.setAttribute("aria-label", t); b.onclick = () => { de.color = c; pintar(); }; paleta.append(b); }
      pintar();
      cuerpo.append(grupo(esCombo ? "Color del afiche" : esSorbete ? "Color del sorbete" : "Color de la botella, si no subes foto", paleta));
    }

    if (conFoto) {
      const caja = crear("label", "subir foto"), archivo = Object.assign(crear("input"), { type: "file", accept: "image/*" }), ver = crear("img"), texto = crear("b"), calar = Object.assign(crear("input"), { type: "checkbox", checked: true }), l = crear("label", "gratis");
      let original = null, vez = 0;
      const pintar = () => { ver.hidden = !de.foto; if (de.foto) ver.src = de.foto; texto.textContent = de.foto ? "Cambiar foto" : "Subir foto"; l.hidden = !original; };
      const rehacer = async () => { const esta = ++vez, f = await prepararFoto(original, calar.checked); if (esta === vez) { de.foto = f; pintar(); } };
      ver.alt = "Así se verá";
      l.append(calar, "Quitar el fondo blanco");
      calar.onchange = rehacer;
      archivo.onchange = async () => {
        const f = archivo.files[0], img = new Image();
        archivo.value = "";
        if (!f) return;
        img.src = URL.createObjectURL(f);
        try { await img.decode(); } catch { return fallo("No se pudo abrir esa foto. Prueba con una JPG o PNG."); }
        original = img; error.hidden = true;
        await rehacer();
        URL.revokeObjectURL(img.src);
      };
      caja.append(archivo, ver, texto, crear("span", "", "Se ve mejor con fondo blanco, el producto entero y sin sombra."));
      pintar();
      cuerpo.append(caja, l);
    }

    if (conReceta) {
      const caja = crear("div", "receta"), otro = entrada("", { placeholder: "Otro ingrediente", maxLength: 20 }), suma = crear("button", "enlace", "Agregar"), nueva = crear("div", "otro-ingrediente");
      otro.setAttribute("aria-label", "Otro ingrediente");
      const pintar = () => caja.replaceChildren(...[...INGREDIENTES, ...extras].map((x) => {
        const n = de.receta[x.id] || 0, b = crear("button", "", n > 1 ? `${x.nombre} x${n}` : x.nombre);
        b.setAttribute("aria-pressed", n > 0);
        b.dataset.id = x.id;
        b.onclick = () => { de.receta[x.id] = (n + 1) % 3; pintar(); caja.querySelector(`[data-id="${x.id}"]`).focus({ preventScroll: true }); };
        return b;
      }));
      const crearOtro = () => {
        const t = otro.value.trim(), ya = [...INGREDIENTES, ...extras].find((x) => igual(x.nombre, t));
        if (!t) return;
        const x = ya || { id: CAMBIOS.clave(t), nombre: t };
        if (!ya) extras.push(x);
        de.receta[x.id] ||= 1;
        otro.value = ""; pintar();
      };
      suma.onclick = crearOtro;
      otro.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); crearOtro(); } };
      nueva.append(otro, suma);
      pintar();
      cuerpo.append(grupo("Qué lleva, para el stock", crear("small", "", "Toca lo que lleva. Otro toque pone doble y uno más lo quita."), caja, nueva));
    }

    function fallo(texto, el) { error.textContent = texto; error.hidden = false; error.scrollIntoView({ block: "nearest" }); el?.focus(); }
    function guardar() {
      const t = nombre.value.trim().replace(/\s+/g, " "), n = CAMBIOS.monto(precio.value), vale = (x) => x > 0 && x < 1000;
      if (!t) return fallo("Escribe el nombre.", nombre);
      const otros = esCombo ? CAMBIOS.combos : tipo === "hamburguesas" ? MENU.hamburguesas.opciones : tipo === "plato" ? Object.values(MENU) : MENU[de.tipo].sabores;
      if (otros.some((x) => igual(x.nombre, t) && !(viejo && x.nombre === viejo.nombre && (esCombo || de.tipo === viejo.tipo)))) return fallo(`Ya hay ${esCombo ? "un combo" : "un producto"} que se llama ${t}.`, nombre);
      if (conPrecio && !vale(n)) return fallo("Escribe el precio, como 3.50", precio);
      let bien;
      if (esCombo) {
        const productos = productosDe();
        if (!productos.length) return fallo("Agrega al menos un producto.");
        bien = CAMBIOS.ponerCombo({ nombre: t, productos, precio: n, color: de.color }, viejo?.nombre);
      } else {
        const p = { tipo: de.tipo, id: viejo?.id || CAMBIOS.clave(t), nombre: t };
        if (tipo === "hamburguesas") p.opciones = [{ id: p.id, nombre: t, precio: n }];
        if (tipo === "plato") {
          const mal = tamanos.find((x) => !vale(CAMBIOS.monto(x.precio.value))), sin = tamanos.length > 1 && tamanos.find((x) => !x.nombre.value.trim());
          if (sin) return fallo("Escribe el nombre de cada tamaño.", sin.nombre);
          if (mal) return fallo("Escribe el precio, como 3.50", mal.precio);
          if (tamanos.length > 1 && new Set(tamanos.map((x) => x.nombre.value.trim().toLowerCase())).size < tamanos.length) return fallo("Hay dos tamaños con el mismo nombre.");
          const usados = new Set(tamanos.map((x) => x.id).filter(Boolean));
          let k = 1;
          const libre = () => { while (usados.has("t" + k)) k++; usados.add("t" + k); return "t" + k; };
          p.opciones = tamanos.map((x) => ({ id: x.id || libre(), nombre: tamanos.length > 1 ? x.nombre.value.trim() : "", precio: CAMBIOS.monto(x.precio.value) }));
          const falta = viejo?.opciones.find((o) => !usados.has(o.id)), usan = falta ? enCombos((x) => x.seccion === viejo.id && x.opcion === falta.id) : [];
          if (usan.length) return fallo(`El tamaño ${falta.nombre} está en el combo ${usan.join(" y ")}. Sácalo de ahí primero.`);
        }
        if (conReceta && !de.foto) return fallo("Sube una foto del producto.");
        if (conFoto) p.foto = de.foto;
        if (conReceta) p.receta = Object.fromEntries(Object.entries(de.receta).filter(([, c]) => c > 0)); else p.color = de.color;
        bien = CAMBIOS.poner(p, extras.filter((x) => p.receta?.[x.id]));
      }
      if (!bien) return fallo(SIN_ESPACIO);
      hoja.close();
      decir(viejo ? `Guardaste ${t}.` : `${t} ya salió en la página.`);
    }
    // Con clic y no con "submit": algunos visores de archivos bloquean los formularios
    listo.onclick = guardar;
    form.onsubmit = (e) => { e.preventDefault(); guardar(); };
    cuerpo.append(error, listo);
    form.replaceChildren(cabeza, cuerpo);
    hoja.showModal();
    form.scrollTop = 0;
    if (matchMedia("(hover: hover)").matches) nombre.focus(); else titulo.focus?.();
  }

  abrir(0);
})();
