"""Render every manual page for visual review and check basic PDF integrity."""

from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tmp" / "manual-deps"))

import pypdfium2
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader

TARGET = ROOT / "output" / "pdf" / "Manual_Usuario_Cruz_Roja.pdf"
DEST = ROOT / "tmp" / "pdfs"
DEST.mkdir(parents=True, exist_ok=True)

doc = pypdfium2.PdfDocument(str(TARGET))
reader = PdfReader(str(TARGET))
chapters = json.loads((DEST / "chapters.json").read_text(encoding="utf-8"))
images = []
problems = []
for index, page in enumerate(doc):
    textpage = page.get_textpage()
    text = textpage.get_text_range()
    if "\ufffd" in text or "\x00" in text or "[[fig:" in text or "<b>" in text:
        problems.append({"page": index + 1, "error": "Unrendered markup or bad character"})
    for rectangle in range(textpage.count_rects()):
        x0, y0, x1, y1 = textpage.get_rect(rectangle)
        if x0 < -0.5 or y0 < -0.5 or x1 > page.get_width() + 0.5 or y1 > page.get_height() + 0.5:
            problems.append({"page": index + 1, "error": "Text outside page"})
    bitmap = page.render(scale=1.5)
    name = DEST / f"page-{index + 1:02d}.png"
    bitmap.to_pil().save(name)
    bitmap.close()
    textpage.close()
    page.close()
    images.append(name)

font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 19)
for start in range(0, len(images), 9):
    subset = images[start:start + 9]
    sheet = Image.new("RGB", (1200, 1800), "#E2E4E7")
    draw = ImageDraw.Draw(sheet)
    for pos, image_path in enumerate(subset):
        im = Image.open(image_path)
        im.thumbnail((376, 537))
        col, row = pos % 3, pos // 3
        x, y = col * 400 + 12, row * 600 + 34
        sheet.paste(im, (x, y))
        draw.text((x, y - 27), f"Página {start + pos + 1}", font=font, fill="#202124")
    sheet.save(DEST / f"revision-{start // 9 + 1:02d}.jpg", quality=90)

links = [annotation.get_object() for page in reader.pages for annotation in page.get('/Annots', [])]
report = {
    "pdf": str(TARGET), "pages": len(doc), "chapters": len(chapters),
    "bookmarks": len(reader.outline),
    "internal_links": sum('/Dest' in link or link.get('/A', {}).get('/S') == '/GoTo' for link in links),
    "external_links": sum(link.get('/A', {}).get('/S') == '/URI' for link in links),
    "bytes": TARGET.stat().st_size, "problems": problems,
    "page_character_counts": [len(p.extract_text()) for p in reader.pages],
    "all_chapter_titles_present": all(item["title"] in reader.pages[item["page"] - 1].extract_text() for item in chapters),
}
(DEST / "verificacion.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(report, indent=2, ensure_ascii=False))
if problems or not report["all_chapter_titles_present"]:
    raise SystemExit(1)
