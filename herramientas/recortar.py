"""Recorta las fotos originales y las guarda livianas en /fotos/.

Uso:  pip install pillow numpy scipy
      python herramientas/recortar.py CARPETA_DE_ORIGINALES [completa vaso ...]

Solo hace falta si cambias una foto que tiene fondo. Si tu foto nueva ya
tiene fondo transparente, guárdala en /fotos/ con el mismo nombre y listo.
"""
import sys
from pathlib import Path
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


def fondo_blanco(ruta, nombre, ancho):
    rgb = leer(ruta)
    et, _ = nd.label(rgb.min(2) > 238)
    orillas = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
    dentro = mayor(~np.isin(et, orillas[orillas > 0]))
    # Huecos blancos encerrados entre ingredientes
    cerca = nd.distance_transform_edt(dentro) < 70
    et, n = nd.label((rgb.min(2) > 246) & dentro & cerca)
    tam = nd.sum(np.ones_like(et), et, range(1, n + 1))
    for k in np.flatnonzero(tam > 40) + 1:
        dentro &= ~nd.binary_dilation(et == k, iterations=2)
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


TAREAS = {
    "completa": lambda: fondo_blanco("fotos/Hamburguesa-completa.jpeg", "completa.webp", 1000),
    "tomate": lambda: fondo_blanco("fotos/Tomate.jpeg", "tomate.webp", 480),
    "lechuga": lambda: fondo_blanco("fotos/Lechuga.jpeg", "lechuga.webp", 480),
    "vaso": vaso,
    "sorbete": sorbete,
    "canita": canita,
}
DESTINO.mkdir(exist_ok=True)
for nombre in sys.argv[2:] or TAREAS:
    TAREAS[nombre]()
