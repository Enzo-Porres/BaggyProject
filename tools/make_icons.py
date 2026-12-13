"""Genera los iconos PNG de Baggy (Android, iOS y escritorio) sin dependencias externas.

Uso: python tools/make_icons.py
"""
import os
import struct
import zlib

BG = (108, 77, 246)       # morado principal
FG = (255, 255, 255)
ACCENT = (139, 108, 255)  # morado claro para detalles


def inside_rect(x, y, x0, y0, x1, y1):
    return x0 <= x <= x1 and y0 <= y <= y1


def pixel(nx, ny):
    """Color de un punto normalizado (0..1) del icono."""
    # Cuerpo de la maleta
    if inside_rect(nx, ny, 0.24, 0.36, 0.76, 0.80):
        # Asa: arco hueco arriba de la maleta
        return FG
    # Asa (anillo hueco)
    if inside_rect(nx, ny, 0.40, 0.20, 0.60, 0.38) and not inside_rect(nx, ny, 0.46, 0.26, 0.54, 0.38):
        return FG
    # Banda decorativa
    if inside_rect(nx, ny, 0.24, 0.52, 0.76, 0.57):
        return ACCENT
    return BG


def make_png(size):
    rows = []
    for y in range(size):
        ny = (y + 0.5) / size
        row = bytearray([0])  # filtro "none"
        for x in range(size):
            nx = (x + 0.5) / size
            row.extend(pixel(nx, ny))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8 bits, RGB
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def write(path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(make_png(size))
    print("creado", os.path.relpath(path), f"{size}x{size}")


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

    # Web / PWA
    web = {
        "icon-192.png": 192,
        "icon-512.png": 512,
        "apple-touch-icon.png": 180,  # iOS (Safari, "Añadir a pantalla de inicio")
    }
    for name, size in web.items():
        write(os.path.join(root, name), size)

    # Android (Capacitor): mipmap por densidad. El icono se usa como ic_launcher y como foreground adaptativo.
    android_res = os.path.join(root, "android", "app", "src", "main", "res")
    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    if os.path.isdir(android_res):
        for density, size in densities.items():
            folder = os.path.join(android_res, f"mipmap-{density}")
            for name in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
                write(os.path.join(folder, name), size)

    # iOS (Capacitor): icono de 1024x1024 para App Store y Xcode
    ios_icon = os.path.join(root, "ios", "App", "App", "Assets.xcassets", "AppIcon.appiconset", "AppIcon-512@2x.png")
    if os.path.isdir(os.path.dirname(ios_icon)):
        write(ios_icon, 1024)


if __name__ == "__main__":
    main()
