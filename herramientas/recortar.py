"""Recorta las fotos originales y las guarda livianas en /fotos/.

Uso:  pip install pillow numpy scipy opencv-python-headless
      python herramientas/recortar.py CARPETA_DE_ORIGINALES [completa vaso ...]

Solo hace falta si cambias una foto que tiene fondo. Si tu foto nueva ya
tiene fondo transparente, guárdala en /fotos/ con el mismo nombre y listo.
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.optimize import least_squares

ORIGEN = Path(sys.argv[1])
DESTINO = Path(__file__).resolve().parent.parent / "fotos"


def leer(ruta):
    return np.asarray(Image.open(ORIGEN / ruta).convert("RGB")).astype(np.float32)


def limpiar_borde(rgb, dentro):
    """Extiende el color interior hacia afuera para que no quede halo."""
    solido = nd.binary_erosion(dentro, iterations=5)
    i = nd.distance_transform_edt(~solido, return_distances=False, return_indices=True)
    return np.where(solido[..., None], rgb, rgb[i[0], i[1]])


def suavizar(dentro):
    return np.clip(nd.gaussian_filter(nd.binary_erosion(dentro, iterations=2).astype(np.float32), 1.6), 0, 1)


def guardar(rgb, alfa, nombre, ancho, recortar=True):
    im = Image.fromarray(np.dstack([rgb, alfa * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    if recortar:
        im = im.crop(Image.fromarray(((alfa > 0.03) * 255).astype(np.uint8)).getbbox())
    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(DESTINO / nombre, quality=84, method=6)
    print(nombre, im.size, (DESTINO / nombre).stat().st_size // 1024, "KB")


def mayor(m):
    et, n = nd.label(m)
    return et == 1 + np.argmax(nd.sum(m, et, range(1, n + 1)))


def fondo_blanco(ruta, nombre, ancho, desde=0.0, hueco=246):
    rgb = leer(ruta)
    rgb = rgb[int(len(rgb) * desde):]  # "desde": ignora lo de más arriba
    et, _ = nd.label(rgb.min(2) > 238)
    orillas = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
    dentro = mayor(~np.isin(et, orillas[orillas > 0]))
    # Huecos blancos encerrados entre ingredientes
    cerca = nd.distance_transform_edt(dentro) < (70 if hueco > 240 else 250)
    et, n = nd.label((rgb.min(2) > hueco) & dentro & cerca)
    tam = nd.sum(np.ones_like(et), et, range(1, n + 1))
    for k in np.flatnonzero(tam > 40) + 1:
        dentro &= ~nd.binary_dilation(et == k, iterations=2 if hueco > 240 else 6)
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), nombre, ancho)


def sin_sombra(ruta, nombre, ancho, gris=17, gris_abajo=48, oscuro=95):
    """Producto con color sobre blanco: el fondo y la sombra del piso son grises,
    así que se quita todo lo gris que toca la orilla de la foto. Junto al pan la
    sombra se tiñe un poco: abajo se acepta más color (gris_abajo)."""
    rgb = leer(ruta)
    suave = np.stack([nd.gaussian_filter(rgb[..., k], 1.2) for k in range(3)], -1)
    tope = np.where(np.arange(len(rgb))[:, None] > len(rgb) * 0.7, gris_abajo, gris)
    et, _ = nd.label((np.ptp(suave, axis=2) < tope) & (suave.min(2) > oscuro))
    orillas = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
    dentro = nd.binary_opening(~np.isin(et, orillas[orillas > 0]), iterations=5)
    dentro = nd.binary_fill_holes(mayor(dentro))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), nombre, ancho)


def sin_pepinillo():
    """La sencilla no lleva pepinillo: las dos rodajas toman el color de la cebolla
    caramelizada que tienen al lado."""
    f = np.array(Image.open(DESTINO / "hamburguesa-sencilla.webp").convert("RGBA"))
    y, x = np.mgrid[0:f.shape[0], 0:f.shape[1]]
    zona = (y > 462) & (y < 534) & (((x > 104) & (x < 306)) | ((x > 440) & (x < 612)))
    rgb = f[..., :3].astype(np.float32)
    verde = zona & (rgb[..., 1] > rgb[..., 0] * 0.68) & (rgb[..., 2] < rgb[..., 0] * 0.47) & (rgb[..., 0] < 200) | zona & (rgb[..., 1] > rgb[..., 0] * 0.9) & (rgb[..., 0] < 215)
    verde = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(verde, iterations=1), iterations=4)) & zona
    m = nd.gaussian_filter(verde.astype(np.float32), 1.5)[..., None]
    luz = rgb @ np.array([.3, .59, .11], np.float32)
    cebolla = np.stack([np.interp(luz, [0, 40, 90, 140, 190, 255], v) for v in
                        ([0, 66, 146, 206, 234, 255], [0, 32, 84, 140, 190, 245], [0, 12, 34, 74, 130, 220])], -1)
    f[..., :3] = np.clip(rgb * (1 - m) + cebolla * m, 0, 255)
    Image.fromarray(f).save(DESTINO / "hamburguesa-sencilla.webp", quality=86, method=6)


def cebolla():
    """Dibujo (falta una foto): aros de cebolla morada vistos desde arriba."""
    n = 1400
    luz = np.zeros((n, n, 4), np.float32)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    azar = np.random.default_rng(4)
    veta = nd.gaussian_filter1d(azar.random(720), 1.2, mode="wrap")
    for cx, cy, r0, giro in ((470, 520, 330, 0.3), (930, 560, 350, 1.1), (690, 900, 340, 2.0)):
        for r in (r0, r0 * .72, r0 * .47):
            ang = np.arctan2(y - cy, x - cx)
            d = np.hypot((x - cx) * 1.04, y - cy) - r * (1 + .025 * np.sin(2 * ang + giro) + .014 * np.sin(3 * ang + r))
            g = r0 * .105
            a = np.clip((g - np.abs(d)) / 3, 0, 1)
            t = np.clip((d + g) / (2 * g), 0, 1)                       # 0 adentro, 1 en la piel morada
            v = veta[((ang + np.pi) / (2 * np.pi) * 719).astype(int)] - .5
            morado = np.clip((t - .62) / .3, 0, 1)[..., None]
            carne = np.array([247, 236, 240], np.float32) - np.array([22, 44, 26], np.float32) * (t[..., None] * .8 + v[..., None] * .9)
            piel = np.array([142, 42, 108], np.float32) + 60 * v[..., None]
            c = carne * (1 - morado) + piel * morado
            c += 46 * np.exp(-((t - .4) / .12) ** 2)[..., None] * np.clip(np.sin(ang * 2 + giro), 0, 1)[..., None]
            sombra = nd.gaussian_filter(np.roll(a, 14, 0), 9) * .4      # sobre los aros de abajo
            luz[..., :3] *= 1 - (sombra * (1 - a))[..., None]
            luz[..., :3] = luz[..., :3] * (1 - a[..., None]) + c * a[..., None]
            luz[..., 3] = np.maximum(luz[..., 3], a)
    guardar(np.clip(luz[..., :3], 0, 255), luz[..., 3], "cebolla.webp", 760)


def plato_redondo(ruta, nombre, ancho):
    """Plato claro sobre blanco: la sombra es suave y el borde del plato no. Desde
    afuera hacia el centro, el primer cambio brusco en cada ángulo es el borde;
    esos puntos se ajustan a la forma de un plato."""
    rgb = leer(ruta)
    h, w = rgb.shape[:2]
    color = np.ptp(nd.gaussian_filter(rgb, (3, 3, 0)), axis=2) > 45
    ys, xs = np.nonzero(mayor(nd.binary_closing(color, iterations=20)))
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    borde = nd.gaussian_gradient_magnitude(rgb.mean(2), 2.0)
    borde[:6] = borde[-6:] = borde[:, :6] = borde[:, -6:] = 0
    # El centro sale de los puntos más a la izquierda y a la derecha
    fila = borde[int(cy) - 60:int(cy) + 60] > 5
    cx = np.median([(np.nonzero(f)[0][0] + np.nonzero(f)[0][-1]) / 2 for f in fila])
    # t se mide desde arriba; el plato es simétrico: se mira a los dos lados
    t = np.linspace(0, np.pi, 720)
    r = np.arange(60, int(np.hypot(w, h) / 2))
    def lejano(lado):
        g = nd.map_coordinates(borde, [cy - np.outer(np.cos(t), r), cx + lado * np.outer(np.sin(t), r)], order=1, mode="constant") > 5
        return np.array([r[np.nonzero(f)[0][-1]] if f.any() else 0 for f in g], float)
    lejos = np.maximum(lejano(-1), lejano(1))
    lejos = nd.median_filter(lejos, 25)
    # Dos medias elipses (arriba y abajo) apenas aplanadas: así no puede ondularse
    px, py = lejos * np.sin(t), cy - lejos * np.cos(t)
    def fuera(q, x, y):
        y0, a, alto, bajo, pa, pb = q
        d = y - y0
        b, e = np.where(d < 0, alto, bajo), np.where(d < 0, pa, pb)
        return ((np.abs(x) / a) ** e + (np.abs(d) / b) ** e) ** (1 / e)
    a = px.max()
    q = least_squares(lambda q: (fuera(q, px, py) - 1) * a, [cy, a, cy - py.min(), py.max() - cy, 2, 2.1], loss="cauchy", f_scale=2,
                      bounds=([0, a * .9, 100, 100, 1.9, 1.95], [h, a * 1.05, h, h, 2.15, 2.4]), x_scale=[a, a, a, a, 1, 1]).x
    y, x = np.mgrid[0:h, 0:w]
    limite = fuera(q, x - cx, y)
    dentro = limite < 1 - 3 / a
    # Filo de fondo blanco que quedó dentro, solo arriba
    blanco, _ = nd.label((rgb.min(2) > 232) & (np.ptp(rgb, axis=2) < 14) & (y < q[0]))
    dentro &= ~nd.binary_dilation(np.isin(blanco, np.setdiff1d(np.unique(blanco[~dentro]), [0])), iterations=2)
    # Un pomo puede asomar por arriba del plato
    et, _ = nd.label((np.ptp(nd.gaussian_filter(rgb, (1, 1, 0)), axis=2) < 17) & (rgb.min(2) > 190) & ~dentro)
    dentro |= nd.binary_opening(~np.isin(et, np.unique(np.r_[et[0], et[-1], et[:, 0], et[:, -1]])) & (y < cy - 0.25 * h) & (limite < 1.06), iterations=4)
    dentro = nd.binary_fill_holes(mayor(dentro))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), nombre, ancho)


def fondo_gris(rgb, fuera):
    """Reconstruye el fondo gris liso a partir de lo que rodea al vaso."""
    h, w = fuera.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / h
    base = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    pasos = np.zeros_like(fuera); pasos[::16, ::16] = True
    c, *_ = np.linalg.lstsq(base[fuera & pasos], rgb.mean(2)[fuera & pasos], rcond=None)
    return base @ c


def silueta_vaso(h):
    """Contorno del vaso (compartido por vaso-vacio y Sorbeto)."""
    y, x = np.mgrid[0:h, 0:h].astype(np.float32) / h
    boca = ((x - .5) / .251) ** 2 + ((y - .223) / .078) ** 2 < 1
    medio = np.interp(y, [.223, .27, .35, .76, .85, .885], [.232, .226, .212, .163, .155, .152])
    pie = np.where(y > .87, ((x - .5) / .152) ** 2 + ((y - .87) / .05) ** 2 < 1, True)
    return boca | ((abs(x - .5) < medio) & (y > .223) & (y < .92) & pie)


def vaso():
    """Vaso transparente: solo guarda sus brillos y sus sombras."""
    rgb = leer("vaso-vacio.jpeg")
    sil = silueta_vaso(rgb.shape[0])
    fuera = ~nd.binary_dilation(sil, iterations=30)
    fuera[int(len(fuera) * .7):, int(len(fuera) * .62):] = False  # sin la sombra
    fondo = fondo_gris(rgb, fuera)
    dif = rgb.mean(2) - fondo
    luz = np.clip((dif - 3) / (235 - fondo), 0, 1)
    sombra = np.clip((-dif - 3) / fondo, 0, 1) * .8
    alfa = np.maximum(luz, sombra) * nd.gaussian_filter(sil.astype(np.float32), 2)
    guardar(np.repeat(np.where(luz >= sombra, 255, 20)[..., None], 3, 2), alfa, "vaso.webp", 900, False)


def sorbete():
    """Solo la bebida, en blanco: el color del sabor lo pone el código."""
    rgb = leer("Sorbeto.jpeg")
    calido = nd.gaussian_filter(rgb[..., 0] - rgb[..., 2], 3)
    brillo = nd.gaussian_filter(rgb.mean(2), 1.5)
    y = np.arange(len(rgb))[:, None] / len(rgb)
    cuerpo = silueta_vaso(len(rgb)) & (y > .31) & (brillo > np.where(y > .75, 60, 150))
    dentro = cuerpo | ((brillo > 178) & (calido > 4) & (y < .33))
    dentro = nd.binary_opening(nd.binary_closing(np.pad(dentro, 20), iterations=9), iterations=4)[20:-20, 20:-20]
    dentro = nd.binary_fill_holes(mayor(dentro))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), "sorbete.webp", 900, False)


def canita():
    rgb = leer("cañita.jpeg")
    dentro = nd.binary_fill_holes(mayor(rgb[..., 0] - rgb[..., 1] > 45))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), "canita.webp", 60)


def rellenar(rgb, hueco):
    return cv2.inpaint(rgb.astype(np.uint8), hueco.astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32)


def sencilla():
    """Foto de la sencilla y conversores de coordenadas (0 a 950) a píxeles."""
    rgb = leer("fotos/Hamburguesa-sencilla.jpeg")[360:1750, 280:1780]
    y, x = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]].astype(np.float32) * 950 / 1500
    hsv = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV)
    return rgb, x, y, hsv


def tapa():
    """Tapa del pan: sale de la sencilla, donde se ve casi de lado."""
    rgb, x, y, hsv = sencilla()
    borde = np.interp(x, [78, 95, 300, 560, 840, 866], [288, 299, 304, 308, 311, 300])
    dentro = nd.binary_fill_holes(mayor((rgb.min(2) < 225) & (y < borde)))
    dentro &= (x > 77) & (x < 866)
    verde = (hsv[..., 0] > 23) & (hsv[..., 0] < 85) & (hsv[..., 1] > 50)
    hueco = nd.binary_dilation(verde & (y > 255), iterations=16) & nd.binary_dilation(dentro, iterations=16)
    guardar(limpiar_borde(rellenar(rgb, hueco), dentro), suavizar(dentro), "tapa.webp", 800)


def queso():
    """Queso derretido de la sencilla; la parte tapada por el tomate se completa."""
    rgb, x, y, hsv = sencilla()
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    amarillo = (h > 10) & (h < 30) & (s > 165) & (v > 150) & (y > 440) & (y < 618) & (x > 160)
    amarillo = mayor(nd.binary_opening(amarillo, iterations=3))
    amarillo = nd.binary_fill_holes(nd.binary_closing(amarillo, iterations=6))
    cara = ((x - 466) / 300) ** 2 + ((y - 482) / 40) ** 2 < 1  # cara de arriba
    dentro = nd.binary_opening(amarillo | cara, iterations=6)
    relleno = np.median(rgb[amarillo], 0) * np.clip(1.12 - (y[..., None] - 442) / 420, .9, 1.12)
    mezcla = nd.gaussian_filter(nd.binary_erosion(amarillo, iterations=8).astype(np.float32), 4)[..., None]
    guardar(limpiar_borde(rgb * mezcla + relleno * (1 - mezcla), dentro), suavizar(dentro), "queso.webp", 800)


def plato(ruta, nombre, ancho, izq, der, arriba, abajo):
    """Plato blanco sobre fondo blanco: su borde es una elipse exacta."""
    rgb = leer(ruta)
    y, x = np.mgrid[0:len(rgb), 0:len(rgb)].astype(np.float32)
    dentro = ((x - (izq + der) / 2) / ((der - izq) / 2)) ** 2 + ((y - (arriba + abajo) / 2) / ((abajo - arriba) / 2)) ** 2 < 1
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), nombre, ancho)


def papas_sueltas():
    """Las papas sin el plato, para que caigan en la bandeja."""
    rgb = leer("fotos/papas.jpg")
    amarillo = nd.gaussian_filter(rgb[..., 0] - rgb[..., 2], 1.5)  # el plato en sombra es casi gris
    dentro = mayor(nd.binary_opening(amarillo > 68, iterations=3))
    dentro = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(dentro, iterations=3)), iterations=5)
    # Restos del plato en sombra pegados a la orilla
    plato_ = nd.binary_opening(dentro & (amarillo / rgb.max(2) < 0.33), iterations=2)
    et, _ = nd.label(plato_)
    orilla = np.unique(et[nd.binary_dilation(~dentro, iterations=6)])
    dentro &= ~nd.binary_dilation(np.isin(et, orilla[orilla > 0]), iterations=3)
    dentro = mayor(nd.binary_opening(dentro, iterations=5))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), "papas-sueltas.webp", 760)


def pomo():
    """Pomo blanco: el color del aderezo lo pone el código."""
    rgb = leer("fotos/pomo.jpg")
    dentro = mayor(nd.binary_opening(nd.gaussian_filter(rgb.min(2), 1.2) < 251.5, iterations=2))
    dentro = nd.binary_closing(dentro, iterations=6)
    et, n = nd.label(~dentro)
    tam = nd.sum(np.ones_like(et), et, range(1, n + 1))
    dentro = ~np.isin(et, np.flatnonzero(tam > 9000) + 1)  # conserva el hueco de la tirita
    dentro = nd.gaussian_filter(dentro.astype(np.float32), 5) > 0.5
    # Sin la tapita ni su tirita, para que salga la salsa
    y, x = np.mgrid[0:len(rgb), 0:len(rgb)].astype(np.float32)
    dentro &= y > 298
    dentro &= ~((y < 458) & (x > 1041 + (y - 298) * 0.2 + np.clip(y - 435, 0, 99) * 3))
    dentro &= ~((y >= 458) & (y < 575) & (x > 1174))
    dentro = mayor(dentro)
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), "pomo.webp", 220)


def alita(numero):
    """Las tres alitas vienen en una sola foto, de izquierda a derecha."""
    rgb = leer("fotos/alitas-separadas.png")
    # El pollo tiene color; la sombra es gris: así se separan
    sat = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV)[..., 1].astype(np.float32)
    pollo = nd.gaussian_filter(sat, 1) > 104
    pollo |= rgb.min(2) < 95
    et, n = nd.label(nd.binary_opening(pollo, iterations=2))
    tam = nd.sum(np.ones_like(et), et, range(1, n + 1))
    tres = sorted(np.argsort(tam)[-3:] + 1, key=lambda k: nd.center_of_mass(et == k)[1])
    dentro = nd.binary_fill_holes(nd.binary_closing(et == tres[numero - 1], iterations=3))
    lado = 2 * len(rgb)
    grande = lambda m: np.asarray(Image.fromarray(m).resize((lado, lado), Image.LANCZOS))
    rgb = grande(rgb.astype(np.uint8)).astype(np.float32)
    dentro = grande(dentro.astype(np.uint8) * 255) > 127
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), f"alita-{numero}.webp", 420)


def buscar(nombre):
    """La foto puede venir en jpg, png o webp."""
    return next(f for f in sorted((ORIGEN / "fotos").glob(nombre + ".*"))).relative_to(ORIGEN)


def gris_de_fondo(rgb):
    orilla = np.concatenate([rgb[:12].reshape(-1, 3), rgb[-12:].reshape(-1, 3), rgb[:, :12].reshape(-1, 3), rgb[:, -12:].reshape(-1, 3)])
    return np.median(orilla, 0)


def vaso_de_sabor(sabor):
    """Vaso con domo sobre gris: el plástico queda transparente de verdad.
    Todas las fotos comparten encuadre (1024 x 1024), así que no se recorta."""
    im = Image.open(ORIGEN / buscar("sorbete-" + sabor)).convert("RGB").resize((1024, 1024), Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float32)
    fondo = gris_de_fondo(rgb)
    dif = rgb - fondo
    color = np.abs(dif - dif.mean(2, keepdims=True)).max(2)  # cuánto se aleja del gris
    luz = np.clip((dif.min(2) - 4) / (250 - fondo.max()), 0, 1)
    sombra = np.clip((-dif.max(2) - 5) / fondo.min(), 0, 1)
    lleno = np.clip((color - 5) / 17, 0, 1)
    # En la orilla el gris se mezcla con el color: se calcula cuánto hay de cada uno
    orilla = nd.binary_dilation(nd.gaussian_filter(color, 1) < 5, iterations=4)
    lleno = np.where(orilla, np.minimum(lleno, color / (0.85 * nd.maximum_filter(color, 11) + 1)), lleno).clip(0, 1)
    # El cuerpo del vaso va opaco: silueta fija, igual en todos los sabores
    y, x = np.mgrid[0:1024, 0:1024].astype(np.float32)
    izq = np.interp(y, [432, 480, 520, 835, 850, 905, 925, 945], [330, 332, 338, 371, 377, 383, 386, 402])
    der = np.interp(y, [432, 480, 520, 835, 850, 905, 925, 945], [696, 694, 688, 655, 650, 642, 640, 624])
    cuerpo = (y > 445) & (y < 948) & (x > izq + 2) & (x < der - 2)
    alfa = np.maximum.reduce([lleno, luz, sombra, nd.gaussian_filter(cuerpo.astype(np.float32), 1)])
    alfa[nd.gaussian_filter(alfa, 2) < 0.03] = 0
    a = np.maximum(alfa, 0.02)[..., None]
    guardar(np.clip((rgb - fondo * (1 - a)) / a, 0, 255), alfa, f"sorbete-{sabor}.webp", 1024, False)


def ingrediente(nombre):
    """Separa las piezas de la foto: ingrediente-NOMBRE-1.webp, -2.webp..."""
    rgb = leer(buscar("ingrediente-" + nombre))
    lejos = np.abs(rgb - gris_de_fondo(rgb)).max(2)
    et, n = nd.label(nd.binary_closing(nd.gaussian_filter(lejos, 1) > 20, iterations=2))
    tam = nd.sum(np.ones_like(et), et, range(1, n + 1))
    grandes = [k + 1 for k in np.argsort(-tam) if tam[k] > tam.max() * 0.08][:5]
    # Siempre salen 5: si la foto trae menos, las que faltan son copias volteadas
    for i, k in enumerate((grandes * 5)[:5], 1):
        dentro = nd.binary_fill_holes(et == k)
        y, x = np.nonzero(dentro)
        corte = np.s_[max(0, y.min() - 8):y.max() + 9, max(0, x.min() - 8):x.max() + 9]
        parte, m = rgb[corte], dentro[corte]
        if i > len(grandes):
            parte, m = parte[:, ::-1], m[:, ::-1]
        guardar(limpiar_borde(parte, m), suavizar(m), f"ingrediente-{nombre}-{i}.webp", 260)


def gaseosa(archivo, ancho):
    """Botella sobre fondo blanco o transparente, sin la sombra del piso."""
    im = Image.open(ORIGEN / "fotos" / archivo).convert("RGBA")
    if im.height < 1000:
        im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    alfa = a[..., 3:] / 255
    rgb = a[..., :3] * alfa + 255 * (1 - alfa)
    if alfa.min() < 0.5:  # ya viene sin fondo: el vidrio del cuello es casi transparente
        gris = np.ptp(a[..., :3], axis=2) < 25
        piso = np.arange(len(a))[:, None] > len(a) * 0.9
        dentro = mayor((alfa[..., 0] > 0.08) & ~(piso & gris & (alfa[..., 0] < 0.95)))
        dentro = nd.binary_fill_holes(nd.binary_closing(dentro, iterations=8))
    else:
        et, _ = nd.label(rgb.min(2) > 244)
        orillas = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
        dentro = mayor(~np.isin(et, orillas[orillas > 0]))
    dentro = nd.binary_opening(dentro, iterations=6)
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), f"{Path(archivo).stem}.webp", ancho)


def gaseosa_en_negro(archivo, ancho):
    """Botella sobre fondo negro: de cada fila se toma de borde a borde."""
    im = Image.open(ORIGEN / "fotos" / archivo).convert("RGB")
    rgb = np.asarray(im.resize((im.width * 2, im.height * 2), Image.LANCZOS)).astype(np.float32)
    m = nd.binary_closing(rgb.max(2) > 14, iterations=5)
    m = mayor(nd.binary_opening(m, iterations=2))
    x = np.arange(m.shape[1])
    dentro = np.zeros_like(m)
    for y in np.flatnonzero(m.any(1)):
        lado = np.flatnonzero(m[y])
        dentro[y] = (x >= lado[0]) & (x <= lado[-1])
    dentro = nd.binary_opening(nd.median_filter(dentro, 9), iterations=6)
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), f"{Path(archivo).stem}.webp", ancho)


def papel():
    """Del papel rasgado salen: las dos orillas (rasgado-izq/der.webp), por
    dónde pasa cada una (se imprime; va en codigo/martes.js) y la textura."""
    rgb = leer("fotos/papel-rasgado.jpg")
    hoja = nd.gaussian_filter(rgb.mean(2), 1) > 190
    y0, y1 = 312, 2236
    medio = rgb.shape[1] // 2
    ruido = np.random.default_rng(4)
    lineas = {}
    for lado in ("izq", "der"):
        filas = [np.flatnonzero(f) for f in hoja[y0:y1]]
        if lado == "izq":
            borde = np.array([f[f < medio].max() for f in filas], float)
        else:
            borde = np.array([f[f > medio].min() for f in filas], float)
        s = 1 if lado == "izq" else -1
        grueso = 30 + 5 * nd.zoom(ruido.normal(size=170), len(borde) / 170, order=1)[: len(borde)].clip(-2, 2)
        dentro = nd.gaussian_filter1d(borde, 16) - s * grueso
        x0 = int(min(borde.min(), dentro.min())) - 6
        x1 = int(max(borde.max(), dentro.max())) + 7
        x = np.arange(x0, x1)[None]
        hacia = np.clip(s * (x - dentro[:, None]) / 3, 0, 1)
        afuera = nd.gaussian_filter(hoja[y0:y1, x0:x1].astype(np.float32), 1)
        parte = np.clip((rgb[y0:y1, x0:x1] - 200) * 1.25 + 208, 0, 255)
        k = 1000 / (y1 - y0)
        guardar(parte, hacia * afuera, f"rasgado-{lado}.webp", round((x1 - x0) * k), recortar=False)
        centro = nd.gaussian_filter1d((borde + dentro) / 2, 3)
        lineas[lado] = [round(float(v)) for v in (centro[np.linspace(0, len(centro) - 1, 81).astype(int)] - x0) * k]
    print(lineas)
    t = rgb[y0:y1, 160:650].mean(2)
    t = np.clip(255 - (np.percentile(t, 98) - t) * 1.7, 0, 255)
    Image.fromarray(t.astype(np.uint8)).resize((360, 1000), Image.LANCZOS).save(DESTINO / "papel.webp", quality=70, method=6)


def funda():
    """Funda de papel en 3 fotos con el mismo encuadre: abierta, su cara de
    adelante (tapa los productos que caen dentro) y cerrada."""
    x0, y0, x1, y1 = 190, 100, 840, 950
    # Borde de la boca, medido sobre la foto abierta
    boca = [(190, 138), (243, 142), (357, 155), (423, 159), (463, 166), (557, 167), (677, 171), (729, 173), (678, 158), (792, 136), (840, 136)]
    frente = np.zeros((1024, 1024), np.uint8)
    cv2.fillPoly(frente, [np.array(boca + [(840, 1000), (190, 1000)], np.int32)], 255)
    frente = nd.gaussian_filter(frente.astype(np.float32) / 255, 0.7)
    for estado in ("abierta", "cerrada"):
        rgb = leer(f"fotos/funda-{estado}.jpg")
        dentro = nd.binary_fill_holes(mayor(rgb.max(2) - rgb.min(2) > 26))
        rgb, alfa = limpiar_borde(rgb, dentro), suavizar(dentro)
        corte = np.s_[y0:y1, x0:x1]
        guardar(rgb[corte], alfa[corte], f"funda-{estado}.webp", 520, recortar=False)
        if estado == "abierta":
            guardar(rgb[corte], (alfa * frente)[corte], "funda-frente.webp", 520, recortar=False)


VASOS = ["fresa", "mango", "maracucoco", "caramel-salad", "mango-coco", "pina-coco", "chocomora", "frutichicle", "maracumango",
         "durazno", "ron-pasa", "menta", "chocomenta", "nutella", "chicle", "mora", "galak", "oreo", "maracuya", "pina", "chocolate", "coco"]
INGREDIENTES = ["fresa", "mango", "caramelo", "galleta", "chocolate-blanco", "avellana", "chicle", "mora", "maracuya",
                "durazno", "menta", "pasas", "pina", "chocolate", "coco"]

TAREAS = {
    "papel": papel,
    "gaseosa-coca-cola": lambda: gaseosa_en_negro("gaseosa-coca-cola.jpg", 200),
    "gaseosa-fanta": lambda: gaseosa("gaseosa-fanta.jpg", 160),
    "gaseosa-fioravanti": lambda: gaseosa("gaseosa-fioravanti.png", 240),
    "gaseosa-sprite": lambda: gaseosa("gaseosa-sprite.png", 200),
    "funda": funda,
    **{"sorbete-" + s: (lambda s=s: vaso_de_sabor(s)) for s in VASOS},
    **{"ingrediente-" + s: (lambda s=s: ingrediente(s)) for s in INGREDIENTES},
    "popcorn": lambda: fondo_blanco("fotos/popcorn.jpg", "popcorn-grande.webp", 900, hueco=256),
    "papi-carne": lambda: plato("fotos/papi-carne.jpg", "papi-carne-grande.webp", 1000, 180, 1817, 466, 1582),
    "papas-bacon": lambda: plato("fotos/papas-bacon.jpg", "papas-bacon.webp", 900, 103, 1895, 395, 1609),
    "papas": lambda: plato("fotos/papas.jpg", "papas.webp", 800, 180, 1817, 437, 1600),
    "papas-sueltas": papas_sueltas,
    "pomo": pomo,
    "bandeja": lambda: fondo_blanco("fotos/bandeja.jpg", "bandeja.webp", 1000, hueco=256),
    "alita-1": lambda: alita(1),
    "alita-2": lambda: alita(2),
    "alita-3": lambda: alita(3),
    "completa": lambda: fondo_blanco("fotos/Hamburguesa-completa.jpeg", "completa.webp", 1000),
    **{"alitas-" + n: (lambda n=n: plato_redondo(f"alitas-{n}.jpg", f"alitas-{n}.webp", 1000 if n == "20" else 800)) for n in ("4", "6", "8", "10", "15", "20", "30")},
    **{"hamburguesa-" + h: (lambda h=h: sin_sombra(f"hamburguesa-{h}.jpg", f"hamburguesa-{h}.webp", 700)) for h in ("sencilla", "con-huevo", "doble")},
    "sin-pepinillo": sin_pepinillo,  # siempre después de hamburguesa-sencilla
    "cebolla": cebolla,
    "tomate": lambda: fondo_blanco("fotos/Tomate.jpeg", "tomate.webp", 760),
    "lechuga": lambda: fondo_blanco("fotos/Lechuga.jpeg", "lechuga.webp", 800),
    "base": lambda: fondo_blanco("fotos/pan.jpeg", "base.webp", 800, 0.52),
    "carne": lambda: fondo_blanco("fotos/hamburguesa.jpeg", "carne.webp", 800),
    "huevo": lambda: fondo_blanco("fotos/Huevo-frito.jpeg", "huevo.webp", 800),
    "tocino": lambda: fondo_blanco("fotos/Tocino.jpeg", "tocino.webp", 800, hueco=205),
    "tapa": tapa,
    "queso": queso,
    "vaso": vaso,
    "sorbete": sorbete,
    "canita": canita,
}
DESTINO.mkdir(exist_ok=True)
for nombre in sys.argv[2:] or TAREAS:
    TAREAS[nombre]()
