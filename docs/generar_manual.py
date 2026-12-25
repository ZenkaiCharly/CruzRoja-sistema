"""Render the reviewed manual and clearly labelled, synthetic illustrations.

From the project root, prepare the temporary dependencies when needed:
  py -3.11 -m pip install --no-user --target tmp/manual-deps reportlab pypdf pypdfium2
Then run this script followed by docs/verificar_manual.py.
"""

from pathlib import Path
import html
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tmp" / "manual-deps"))

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Flowable, Frame, KeepTogether, PageBreak,
    PageTemplate, Paragraph, Preformatted, Spacer, Table, TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

OUT = ROOT / "output" / "pdf"
TMP = ROOT / "tmp" / "pdfs"
OUT.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)

for name, file in [
    ("UI", "segoeui.ttf"), ("UIBold", "segoeuib.ttf"),
    ("UIItalic", "segoeuii.ttf"), ("Mono", "consola.ttf"),
]:
    pdfmetrics.registerFont(TTFont(name, str(Path("C:/Windows/Fonts") / file)))
pdfmetrics.registerFontFamily("UI", normal="UI", bold="UIBold", italic="UIItalic", boldItalic="UIBold")

RED = colors.HexColor("#BE1232")
INK = colors.HexColor("#202124")
GRAY = colors.HexColor("#60656B")
LINE = colors.HexColor("#D9DDE1")
PAPER = colors.HexColor("#F5F6F7")
GREEN = colors.HexColor("#26764B")
BLUE = colors.HexColor("#256889")
PAGE_W, PAGE_H = A4
WIDTH = PAGE_W - 96

STYLES = {
    "body": ParagraphStyle("Body", fontName="UI", fontSize=10.5, leading=14.8, textColor=INK, spaceAfter=7),
    "h1": ParagraphStyle("Chapter", fontName="UIBold", fontSize=21, leading=25, textColor=INK, spaceAfter=16, keepWithNext=True),
    "h2": ParagraphStyle("Subheading", fontName="UIBold", fontSize=12.3, leading=16, textColor=INK, spaceBefore=10, spaceAfter=7, keepWithNext=True),
    "step": ParagraphStyle("Step", fontName="UI", fontSize=10.5, leading=14.8, textColor=INK, leftIndent=22, firstLineIndent=0, bulletIndent=0, spaceAfter=7),
    "caption": ParagraphStyle("Caption", fontName="UIItalic", fontSize=8.2, leading=11, textColor=GRAY, spaceBefore=4, spaceAfter=12),
    "cell": ParagraphStyle("Cell", fontName="UI", fontSize=9.3, leading=12.5, textColor=INK),
    "cellhead": ParagraphStyle("CellHead", fontName="UIBold", fontSize=9.3, leading=12.5, textColor=INK),
    "code": ParagraphStyle("Code", fontName="Mono", fontSize=9, leading=13.4, textColor=INK, leftIndent=9, rightIndent=6, spaceBefore=3, spaceAfter=12, borderPadding=8, backColor=PAPER),
    "toc": ParagraphStyle("TOC", fontName="UI", fontSize=9.8, leading=13.5, leftIndent=0, firstLineIndent=0, spaceBefore=0, spaceAfter=2),
}


def inline(value):
    value = html.escape(value, quote=False)
    value = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", value)
    value = re.sub(r"`([^`]+)`", r'<font name="Mono">\1</font>', value)
    value = re.sub(r"(https?://[^\s<]+)", r'<link href="\1" color="#256889">\1</link>', value)
    return value


def para(text, style="body", **kwargs):
    return Paragraph(inline(text), STYLES[style], **kwargs)


def draw_label(c, text, x, y, max_width, size=8.8, bold=False, color=INK):
    font = "UIBold" if bold else "UI"
    c.setFont(font, size)
    c.setFillColor(color)
    if pdfmetrics.stringWidth(text, font, size) > max_width:
        while text and pdfmetrics.stringWidth(text + "...", font, size) > max_width:
            text = text[:-1]
        text += "..."
    c.drawString(x, y, text)


SCREENS = {
    "personas": ("Personas", "+ Nueva persona", ["Código", "Nombre", "Tipo", "Estado"], [["DEMO-01", "Persona de ejemplo", "Voluntario", "Activo"]], "Buscar por nombre, cédula o código", "Ver expediente  |  Editar"),
    "inventario": ("Inventario", "+ Nuevo artículo", ["Artículo", "Stock", "Mínimo", "Unidad"], [["Guantes de ejemplo", "12 cajas", "5", "Estación"]], "Buscar artículo  |  Categoría  |  Solo stock bajo", "Movimientos  |  Editar"),
    "vehiculos": ("Vehículos", "+ Nuevo vehículo", ["Código", "Nombre", "Tipo", "Estado"], [["DEMO-01", "Unidad de ejemplo", "Ambulancia", "Activo"]], "Unidades y estación", "Editar  |  Desactivar"),
    "limpieza-inventario": ("Inventario de limpieza", "+ Nuevo insumo", ["Artículo", "Cantidad", "Mínimo", "Lugar"], [["Desinfectante de ejemplo", "6 litros", "3", "Bodega"]], "Buscar insumo  |  Filtrar por lugar  |  Solo bajo mínimo", "Editar  |  Desactivar"),
    "usuarios": ("Usuarios", "+ Nuevo usuario", ["Usuario", "Correo", "Rol", "Estado"], [["cuenta_demo", "correo ficticio", "Consulta", "Activo"]], "Cuentas de acceso, no expedientes", "Editar  |  Restablecer clave"),
    "ventanas": ("Ventanas", "+ Nueva ventana", ["Nombre", "Ruta", "Orden", "Estado"], [["Personas", "/personas", "1", "Activa"], ["Inventario", "/inventario", "2", "Activa"]], "Pantallas registradas para el menú", "Editar  |  Eliminar"),
    "auditoria": ("Auditoría", "Solo consulta", ["Fecha", "Usuario", "Acción", "Detalle"], [["29/10/2026", "cuenta_demo", "CREAR", "Registro de ejemplo"]], "Últimos 200 registros", "Sin botones de edición"),
    "documentos": ("Documentos", "+ Subir documento", ["Tipo", "Archivo", "Subido", "Nota"], [["Comprobante", "ejemplo.pdf", "29/10/2026", "Documento ficticio"]], "Expediente de Persona de ejemplo", "Nombre del archivo: abrir PDF"),
}


class Illustration(Flowable):
    def __init__(self, key):
        super().__init__()
        self.key = key
        self.width = WIDTH
        self.height = 158 if key not in ("arquitectura", "instalacion") else 139

    def draw(self):
        c = self.canv
        w, h = self.width, self.height
        c.setStrokeColor(LINE)
        c.setLineWidth(0.7)
        c.setFillColor(colors.white)
        c.rect(0, 0, w, h, fill=1, stroke=1)

        def number(n, x, y):
            c.setFillColor(RED)
            c.circle(x, y, 7, stroke=0, fill=1)
            c.setFont("UIBold", 8)
            c.setFillColor(colors.white)
            c.drawCentredString(x, y - 2.8, str(n))

        if self.key == "arquitectura":
            items = [("NAVEGADOR", "Página en localhost:18080", BLUE), ("DOCKER", "web + backend", RED), ("WINDOWS", "PostgreSQL + documentos", GREEN)]
            for i, (title, sub, color) in enumerate(items):
                x = 13 + i * 165
                c.setFillColor(PAPER)
                c.rect(x, 49, 145, 66, fill=1, stroke=0)
                draw_label(c, title, x + 10, 92, 128, 10, True, color)
                draw_label(c, sub, x + 10, 69, 128, 8)
                if i < 2:
                    c.setStrokeColor(GRAY)
                    c.line(x + 148, 82, x + 161, 82)
                    c.line(x + 157, 86, x + 161, 82)
                    c.line(x + 157, 78, x + 161, 82)
            draw_label(c, "Los registros y PDF no están dentro de la imagen Docker.", 15, 21, w - 30, 9.5, True)
            return

        if self.key == "instalacion":
            for i, (title, sub) in enumerate([("1  WSL 2", "Instalar y reiniciar"), ("2  Docker Desktop", "Usar contenedores Linux"), ("3  Motor listo", "Engine running")]):
                x = 16 + i * 163
                c.setFillColor(PAPER)
                c.rect(x, 40, 140, 75, fill=1, stroke=0)
                draw_label(c, title, x + 9, 88, 123, 10, True, RED if i < 2 else GREEN)
                draw_label(c, sub, x + 9, 64, 123, 8.4)
            draw_label(c, "Esquema de instalación: los nombres del instalador pueden variar.", 15, 17, w - 30, 8.6)
            return

        if self.key == "acceso":
            c.setFillColor(PAPER)
            c.rect(0, 0, w, h, fill=1, stroke=0)
            c.setFillColor(colors.white)
            c.rect(135, 9, 230, 139, fill=1, stroke=0)
            draw_label(c, "Cruz Roja", 153, 126, 190, 13, True)
            for y, label in [(96, "Usuario"), (63, "Contraseña")]:
                draw_label(c, label, 153, y, 180, 8.3)
                c.setStrokeColor(LINE)
                c.rect(153, y - 22, 194, 17, fill=0, stroke=1)
            c.setFillColor(RED)
            c.rect(153, 17, 194, 19, fill=1, stroke=0)
            draw_label(c, "Ingresar", 232, 23, 100, 9, True, colors.white)
            number(1, 121, 85)
            number(2, 121, 51)
            number(3, 121, 27)
            return

        c.setFillColor(PAPER)
        c.rect(0, 0, 99, h, fill=1, stroke=0)
        draw_label(c, "CRUZ ROJA", 10, h - 18, 85, 10, True, RED)
        for i, name in enumerate(["Inicio", "Personas", "Inventario", "Vehículos", "Limpieza", "Administración"]):
            draw_label(c, name, 10, h - 40 - i * 17, 85, 8.2)
        x = 111
        inner = w - x - 12
        if self.key in SCREENS:
            title, action, headers, rows, search, footer = SCREENS[self.key]
            draw_label(c, title, x, h - 23, inner - 110, 12, True)
            c.setFillColor(RED)
            c.rect(w - 114, h - 30, 102, 19, fill=1, stroke=0)
            draw_label(c, action, w - 109, h - 24, 92, 8, True, colors.white)
            draw_label(c, search, x, h - 51, inner, 8, False, GRAY)
            col_w = inner / len(headers)
            c.setFillColor(PAPER)
            c.rect(x, h - 79, inner, 19, fill=1, stroke=0)
            for i, label in enumerate(headers):
                draw_label(c, label, x + i * col_w + 4, h - 73, col_w - 8, 7.6, True)
            for ri, row in enumerate(rows):
                y = h - 96 - ri * 18
                for i, label in enumerate(row):
                    draw_label(c, label, x + i * col_w + 4, y, col_w - 8, 7.3)
                c.setStrokeColor(LINE)
                c.line(x, y - 6, x + inner, y - 6)
            draw_label(c, footer, x, 17, inner, 8, True, BLUE)
            return

        if self.key == "expediente":
            draw_label(c, "Persona de ejemplo", x, h - 22, inner, 13, True)
            draw_label(c, "Código DEMO-01  |  Datos ficticios", x, h - 40, inner, 8.7, False, GRAY)
            for i, label in enumerate(["Contactos", "Documentos", "Licencias", "Capacitaciones", "Incapacidades", "Evaluaciones", "Reconocimientos", "Incidentes"]):
                xx, yy = x + (i % 4) * (inner / 4), h - 68 - (i // 4) * 25
                draw_label(c, label, xx, yy, inner / 4 - 4, 8.1, True, RED if i == 0 else INK)
            draw_label(c, "Abrir una pestaña > Agregar > Revisar > Guardar", x, 34, inner, 9, True)
            draw_label(c, "Descargar expediente (PDF): en el encabezado de la pantalla real", x, 16, inner, 7.8, False, GRAY)
            return

        if self.key == "roles":
            draw_label(c, "Permisos del rol Consulta", x, h - 24, inner, 12, True)
            columns = [x, x + 146, x + 192, x + 241, x + 291]
            for xx, label in zip(columns, ["Ventana", "Ver", "Crear", "Editar", "Eliminar"]):
                draw_label(c, label, xx, h - 52, 130 if xx == x else 47, 8, True)
            for ri, label in enumerate(["Personas", "Inventario", "Reportes"]):
                y = h - 77 - ri * 23
                draw_label(c, label, x, y, 133, 9)
                for i, xx in enumerate(columns[1:]):
                    c.setStrokeColor(GREEN if i == 0 else LINE)
                    c.rect(xx + 8, y - 1, 9, 9, fill=0, stroke=1)
                    if i == 0:
                        c.line(xx + 10, y + 3, xx + 12, y + 1)
                        c.line(xx + 12, y + 1, xx + 15, y + 6)
            return

        if self.key == "movimientos":
            draw_label(c, "Registrar movimiento", x, h - 24, inner, 12, True)
            for y, label, value in [(h - 51, "Tipo de movimiento", "Entrada"), (h - 81, "Cantidad", "5 cajas"), (h - 111, "Motivo", "Recepción de ejemplo")]:
                draw_label(c, label, x, y, 153, 8.3, True)
                draw_label(c, value, x + 156, y, inner - 160, 9)
            draw_label(c, "10 existentes + 5 de entrada = 15 cajas", x, 16, inner, 9, True, GREEN)
            return

        if self.key in ("inicio", "reportes", "limpieza-reportes"):
            title, labels, values = {
                "inicio": ("Inicio", ["Licencias", "Capacitaciones", "Stock bajo"], ["por vencer", "por vencer", "revisar"]),
                "reportes": ("Reportes", ["Personas", "Artículos", "Unidades"], ["12", "8", "2"]),
                "limpieza-reportes": ("Reportes de limpieza", ["Asignaciones", "Pendientes", "Abiertos"], ["4", "2", "1"]),
            }[self.key]
            draw_label(c, title, x, h - 23, inner, 12, True)
            for i, (label, value) in enumerate(zip(labels, values)):
                xx = x + i * (inner / 3)
                c.setFillColor(PAPER)
                c.rect(xx, 62, inner / 3 - 7, 48, fill=1, stroke=0)
                draw_label(c, label, xx + 7, 94, inner / 3 - 20, 8.2)
                draw_label(c, value, xx + 7, 74, inner / 3 - 20, 11, True, RED if i == 2 else INK)
            footer = "Asignaciones  |  Reportes y avisos" if self.key == "limpieza-reportes" else "Consultar el módulo de origen para verificar o actualizar"
            draw_label(c, footer, x, 24, inner, 8.6, True, BLUE)


FIG_CAPTIONS = {
    "arquitectura": "Instalación actual: solo web y backend se ejecutan en Docker; la base sigue en Windows.",
    "instalacion": "Orden de preparación de Docker Desktop. Esquema, no una captura del instalador.",
    "acceso": "1. Usuario del sistema. 2. Contraseña privada. 3. Ingresar.",
}


def figure(key):
    description = FIG_CAPTIONS.get(key, "Guía visual del módulo con datos ficticios. La disposición puede variar en la pantalla real.")
    return KeepTogether([
        Illustration(key),
        para("Ilustración orientativa, no captura real. " + description, "caption"),
    ])


class ManualDoc(BaseDocTemplate):
    def __init__(self, filename):
        super().__init__(filename, pagesize=A4, leftMargin=48, rightMargin=48,
                         topMargin=63, bottomMargin=48, title="Sistema Cruz Roja - Manual de instalación y uso",
                         author="Sistema Cruz Roja", subject="Guía paso a paso de Docker y todos los módulos")
        frame = Frame(48, 48, WIDTH, PAGE_H - 111, leftPadding=0, bottomPadding=0, rightPadding=0, topPadding=0)
        self.addPageTemplates(PageTemplate(id="normal", frames=frame, onPage=self.decorate))
        self.chapter = 0
        self.headings = []

    def beforeDocument(self):
        self.chapter = 0
        self.headings = []

    def decorate(self, canvas, doc):
        if doc.page == 1:
            return
        canvas.saveState()
        canvas.setStrokeColor(LINE)
        canvas.line(48, PAGE_H - 39, PAGE_W - 48, PAGE_H - 39)
        draw_label(canvas, "SISTEMA CRUZ ROJA", 48, PAGE_H - 29, 230, 8.4, True, RED)
        draw_label(canvas, "Manual de instalación y uso", PAGE_W - 216, PAGE_H - 29, 168, 8.2, False, GRAY)
        canvas.line(48, 35, PAGE_W - 48, 35)
        draw_label(canvas, "Uso interno  |  Edición 08/11/2026", 48, 22, 300, 8, False, GRAY)
        canvas.setFont("UI", 8)
        canvas.drawRightString(PAGE_W - 48, 22, f"Página {doc.page}")
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph) and flowable.style.name == "Chapter":
            text = flowable.getPlainText()
            key = f"chapter-{self.chapter}"
            self.chapter += 1
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(text, key, level=0, closed=False)
            self.notify("TOCEntry", (0, text, self.page, key))
            self.headings.append({"title": text, "page": self.page})


class Cover(Flowable):
    def __init__(self):
        super().__init__()
        self.width = WIDTH
        self.height = PAGE_H - 112

    def draw(self):
        c = self.canv
        w, h = self.width, self.height
        c.setFillColor(RED)
        c.rect(0, h - 10, w, 6, fill=1, stroke=0)
        draw_label(c, "SISTEMA CRUZ ROJA", 0, h - 52, w, 13, True, RED)
        title = Paragraph("Manual de usuario", ParagraphStyle("CoverTitle", fontName="UIBold", fontSize=36, leading=42, textColor=INK))
        title.wrap(w, 100)
        title.drawOn(c, 0, h - 145)
        sub = Paragraph("Instalación en Docker y uso de todos los módulos", ParagraphStyle("CoverSub", fontName="UI", fontSize=21, leading=28, textColor=INK))
        _, sh = sub.wrap(w - 25, 100)
        sub.drawOn(c, 0, h - 170 - sh)
        intro = para("Una guía paso a paso para personal administrativo y operativo, sin conocimientos de programación.")
        _, ih = intro.wrap(w - 85, 100)
        intro.drawOn(c, 0, h - 270 - ih)
        y = h - 380
        for i, (number, label) in enumerate([("01", "Instalar y encender"), ("02", "Trabajar módulo por módulo"), ("03", "Proteger y respaldar los datos")]):
            draw_label(c, number, 0, y - i * 42, 30, 13, True, RED)
            draw_label(c, label, 44, y - i * 42, w - 44, 13)
        note = para("**Guía ilustrada.** Las imágenes son esquemas basados en las pantallas revisadas, no capturas reales. Los ejemplos son ficticios y no exponen información personal.")
        _, nh = note.wrap(w, 90)
        note.drawOn(c, 0, 91)
        c.setStrokeColor(LINE)
        c.line(0, 74, w, 74)
        draw_label(c, "Windows + Docker Desktop + PostgreSQL local", 0, 51, w, 10, True)
        draw_label(c, "Edición actualizada del 8 de noviembre de 2026  |  Uso interno", 0, 30, w, 9, False, GRAY)


def parse_table(lines):
    rows = []
    for line in lines:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r"[-: ]+", cell) for cell in cells):
            continue
        rows.append(cells)
    widths = [WIDTH * 0.34, WIDTH * 0.66]
    table = Table([[para(cell, "cellhead" if i == 0 else "cell") for cell in row] for i, row in enumerate(rows)],
                  colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, 0), PAPER),
        ("LINEBELOW", (0, 0), (-1, 0), 0.8, LINE),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return table


def parse_section(text, number):
    lines = text.strip().splitlines()
    result = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line.startswith("# "):
            result.append(para(f"{number:02d}  {line[2:]}", "h1"))
        elif line.startswith("## "):
            result.append(para(line[3:], "h2"))
        elif line.startswith("[[fig:"):
            result.append(figure(line[6:-2]))
        elif line.startswith("```"):
            code = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code.append(lines[i])
                i += 1
            result.append(Preformatted("\n".join(code), STYLES["code"]))
        elif line.startswith("|"):
            table_lines = [line]
            while i + 1 < len(lines) and lines[i + 1].strip().startswith("|"):
                i += 1
                table_lines.append(lines[i])
            result.append(parse_table(table_lines))
            result.append(Spacer(1, 8))
        elif re.match(r"^\d+\. ", line):
            bullet, text = line.split(". ", 1)
            result.append(para(text, "step", bulletText=bullet + "."))
        elif line.startswith("- "):
            result.append(para(line[2:], "step", bulletText="-"))
        else:
            text = line
            while i + 1 < len(lines) and lines[i + 1].strip() and not re.match(r"^(#|\[\[fig:|```|\||- |\d+\. )", lines[i + 1].strip()):
                i += 1
                text += " " + lines[i].strip()
            result.append(para(text))
        i += 1
    return result


def build():
    source = (ROOT / "docs" / "MANUAL_USUARIO.md").read_text(encoding="utf-8")
    parts = source.split("---page---")
    chapters = parts[1:]
    story = [Cover(), PageBreak()]
    story.append(Paragraph("Índice", ParagraphStyle("IndexTitle", parent=STYLES["h1"])))
    story.append(para("Seleccione un título para ir a ese capítulo. También puede usar los marcadores del lector PDF."))
    toc = TableOfContents()
    toc.levelStyles = [STYLES["toc"]]
    toc.dotsMinLevel = 0
    story.extend([toc, PageBreak()])
    for number, text in enumerate(chapters, 1):
        if number > 1:
            story.append(PageBreak())
        story.extend(parse_section(text, number))
    destination = OUT / "Manual_Usuario_Cruz_Roja.pdf"
    doc = ManualDoc(str(destination))
    doc.multiBuild(story)
    (TMP / "chapters.json").write_text(json.dumps(doc.headings, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"pdf": str(destination), "chapters": len(chapters), "chapter_pages": doc.headings}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    build()
