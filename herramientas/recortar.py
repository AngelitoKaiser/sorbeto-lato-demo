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
    sat = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV)[..., 1]
    dentro = mayor(nd.binary_opening(nd.gaussian_filter(sat.astype(np.float32), 1.5) > 74, iterations=4))
    dentro = nd.binary_fill_holes(nd.binary_closing(dentro, iterations=2))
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
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), "pomo.webp", 300)


# Contorno de cada alita dentro del montón de la foto
ALITAS = {
    "alita-1": [(100, 300), (1000, 300), (1075, 480), (1078, 560), (1062, 610), (1085, 690), (1068, 750), (1030, 785),
                (975, 800), (940, 825), (920, 858), (893, 893), (885, 908), (850, 925), (800, 945), (755, 985), (700, 1005),
                (640, 1030), (575, 1085), (555, 1120), (510, 1130), (505, 1250), (405, 1285), (380, 1350), (100, 1400)],
    "alita-2": [(360, 1395), (405, 1285), (560, 1185), (620, 1150), (700, 1105), (790, 1085), (900, 1078), (1010, 1090),
                (1110, 1122), (1200, 1172), (1290, 1240), (1300, 1290), (1262, 1370), (1260, 1470), (1120, 1550),
                (950, 1610), (620, 1680), (380, 1620)],
    "alita-3": [(795, 1046), (825, 1010), (850, 960), (888, 915), (888, 890), (922, 855), (943, 815), (985, 796),
                (1040, 760), (1120, 736), (1200, 750), (1270, 772), (1340, 798), (1400, 845), (1470, 875), (1530, 915),
                (1590, 960), (1640, 1010), (1700, 1060), (1750, 1110), (1812, 1150), (1870, 1300), (1800, 1450), (1690, 1510),
                (1550, 1470), (1400, 1350), (1300, 1238), (1200, 1168), (1115, 1105), (1108, 1170), (1062, 1240), (1002, 1300),
                (922, 1360), (842, 1435), (762, 1478), (660, 1545), (600, 1518), (608, 1475), (700, 1370), (755, 1240),
                (845, 1120), (872, 1052), (850, 1062)],
}


def poligono(forma, puntos):
    m = np.zeros(forma[:2], np.uint8)
    cv2.fillPoly(m, [np.array(puntos, np.int32)], 1)
    return nd.gaussian_filter(m.astype(np.float32), 7) > 0.5


def alita(nombre):
    rgb = leer("fotos/alitas.jpg")
    pollo = rgb.min(2) < 232
    dentro = poligono(rgb.shape, ALITAS[nombre])
    if nombre == "alita-2":
        # La de abajo está tapada en parte: se completa con su propia textura
        tapa = nd.binary_dilation(poligono(rgb.shape, ALITAS["alita-3"]), iterations=14)
        y, x = np.mgrid[0:len(rgb), 0:len(rgb)].astype(np.float32)
        tapa |= (x > 760) & (y < 1290) & (y < 1130 + (x - 760) * 0.3)  # y la zona en sombra
        arriba = cv2.remap(rgb, 980 + (x - 700) * 0.42, 1290 + (y - 1080) * 0.75, cv2.INTER_LINEAR)
        abajo = np.roll(rgb, 150, 1)
        mezcla = np.clip((y - 1370) / 70, 0, 1)[..., None]
        parche = arriba * (1 - mezcla) + abajo * mezcla
        peso = nd.gaussian_filter((tapa & dentro).astype(np.float32), 9)[..., None]
        rgb = rgb * (1 - peso) + parche * peso
        pollo |= tapa
    dentro = nd.binary_fill_holes(mayor(nd.binary_opening(dentro & pollo, iterations=3)))
    guardar(limpiar_borde(rgb, dentro), suavizar(dentro), nombre + ".webp", 420)


TAREAS = {
    "popcorn": lambda: fondo_blanco("fotos/popcorn.jpg", "popcorn-grande.webp", 900, hueco=256),
    "papi-carne": lambda: plato("fotos/papi-carne.jpg", "papi-carne-grande.webp", 1000, 180, 1817, 466, 1582),
    "papas-bacon": lambda: plato("fotos/papas-bacon.jpg", "papas-bacon.webp", 900, 103, 1895, 395, 1609),
    "papas": lambda: plato("fotos/papas.jpg", "papas.webp", 800, 180, 1817, 437, 1600),
    "papas-sueltas": papas_sueltas,
    "pomo": pomo,
    "bandeja": lambda: fondo_blanco("fotos/bandeja.jpg", "bandeja.webp", 1000, hueco=256),
    "alita-1": lambda: alita("alita-1"),
    "alita-2": lambda: alita("alita-2"),
    "alita-3": lambda: alita("alita-3"),
    "completa": lambda: fondo_blanco("fotos/Hamburguesa-completa.jpeg", "completa.webp", 1000),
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
