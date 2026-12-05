"""Telefon ekran görüntülerini Play Store'a uygun 1080x1920 başlıklı görsellere çevirir.

Kullanım: python cercevele.py <ekran-goruntusu.png> "<Başlık>" <cikti.png>
"""
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
FONT = 'C:/Windows/Fonts/segoeuib.ttf'


def frame(src_path: str, caption: str, out_path: str) -> None:
    shot = Image.open(src_path).convert('RGB')
    canvas = Image.new('RGB', (W, H), (250, 247, 244))

    # Turuncu yumuşak ışık
    glow = Image.new('RGB', (W, H), (250, 247, 244))
    ImageDraw.Draw(glow).ellipse((-200, -300, 900, 700), fill=(255, 196, 150))
    canvas = Image.blend(canvas, glow.filter(ImageFilter.GaussianBlur(160)), 0.6)

    d = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(FONT, 72)
    lines = caption.split('\\n')
    y = 110
    for line in lines:
        w = d.textlength(line, font=font)
        d.text(((W - w) / 2, y), line, font=font, fill=(28, 29, 33))
        y += 92

    # Ekran görüntüsünü yuvarlak köşeli "telefon" olarak yerleştir
    top = y + 50
    target_h = H - top + 260  # alt kısım taşar, sadece üst içerik görünür
    scale = target_h / shot.height
    sw, sh = int(shot.width * scale), int(shot.height * scale)
    if sw > W - 140:
        scale = (W - 140) / shot.width
        sw, sh = int(shot.width * scale), int(shot.height * scale)
    phone = shot.resize((sw, sh), Image.LANCZOS)
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), radius=56, fill=255)

    x = (W - sw) // 2
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x, top + 18, x + sw, top + sh + 18), radius=56, fill=90)
    canvas.paste((60, 40, 30), (0, 0), shadow.filter(ImageFilter.GaussianBlur(30)))
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle((x - 10, top - 10, x + sw + 10, top + sh + 10), radius=64, fill=(28, 29, 33))
    canvas.paste(phone, (x, top), mask)
    canvas.save(out_path)


if __name__ == '__main__':
    frame(sys.argv[1], sys.argv[2], sys.argv[3])
