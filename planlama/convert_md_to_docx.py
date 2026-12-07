#!/usr/bin/env python3
"""Convert Li-Nooks markdown report to a styled DOCX."""
import re
import sys
import docx
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SRC = sys.argv[1] if len(sys.argv) > 1 else "Li-Nooks_On_Calisma_ve_Yol_Haritasi.md"
DST = sys.argv[2] if len(sys.argv) > 2 else "Li-Nooks_On_Calisma_ve_Yol_Haritasi.docx"

ACCENT = RGBColor(0x1F, 0x6F, 0xB2)   # blue accent
DARK = RGBColor(0x1A, 0x1A, 0x1A)
MONO = "Consolas"


def add_hyperlink(paragraph, text, url):
    part = paragraph.part
    r_id = part.relate_to(
        url, docx.opc.constants.RELATIONSHIP_TYPE.HYPERLINK, is_external=True
    )
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "1F6FB2")
    rPr.append(color)
    u = OxmlElement("w:u")
    u.set(qn("w:val"), "single")
    rPr.append(u)
    new_run.append(rPr)
    t = OxmlElement("w:t")
    t.text = text
    new_run.append(t)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)


INLINE = re.compile(r"(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))")


def add_rich(paragraph, text, base_bold=False, color=None, size=None):
    """Add inline runs supporting **bold**, `code`, [link](url)."""
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            run = paragraph.add_run(part[2:-2])
            run.bold = True
            if color:
                run.font.color.rgb = color
        elif part.startswith("`") and part.endswith("`"):
            run = paragraph.add_run(part[1:-1])
            run.font.name = MONO
            run.font.size = Pt((size or 11) - 1)
        elif part.startswith("[") and "]" in part and part.endswith(")"):
            m = re.match(r"\[([^\]]+)\]\(([^)]+)\)", part)
            add_hyperlink(paragraph, m.group(1), m.group(2))
        else:
            run = paragraph.add_run(part)
            run.bold = base_bold
            if color:
                run.font.color.rgb = color
        if size:
            run.font.size = Pt(size)


def style_heading(doc, text, level):
    p = doc.add_heading("", level=level)
    run = p.add_run(text)
    run.font.color.rgb = ACCENT if level <= 1 else DARK
    return p


def main():
    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = "Calibri"
    st.font.size = Pt(11)
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.9)
        section.right_margin = Inches(0.9)

    lines = open(SRC, encoding="utf-8").read().splitlines()
    i = 0
    in_code = False
    code_buf = []
    in_table = False
    table_rows = []

    def flush_table():
        nonlocal table_rows
        if not table_rows:
            return
        ncols = max(len(r) for r in table_rows)
        table = doc.add_table(rows=0, cols=ncols)
        table.style = "Table Grid"
        for ridx, row in enumerate(table_rows):
            cells = table.add_row().cells
            for cidx in range(ncols):
                txt = row[cidx] if cidx < len(row) else ""
                cell = cells[cidx]
                cell.text = ""
                p = cell.paragraphs[0]
                add_rich(p, txt.strip(), base_bold=(ridx == 0))
        doc.add_paragraph()
        table_rows = []

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            if in_code:
                p = doc.add_paragraph()
                p.paragraph_format.left_indent = Inches(0.3)
                for cl in code_buf:
                    run = p.add_run(cl + "\n")
                    run.font.name = MONO
                    run.font.size = Pt(9)
                code_buf = []
                in_code = False
            else:
                in_code = True
            i += 1
            continue
        if in_code:
            code_buf.append(line)
            i += 1
            continue

        if stripped.startswith("|") and stripped.endswith("|"):
            cells = [c.strip() for c in stripped.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                i += 1
                continue
            if not in_table:
                flush_table()
                in_table = True
            table_rows.append(cells)
            i += 1
            continue
        if in_table:
            flush_table()
            in_table = False

        if not stripped:
            i += 1
            continue
        if stripped == "---":
            doc.add_paragraph("─" * 60)
            i += 1
            continue

        m = re.match(r"^(#{1,6})\s+(.*)$", stripped)
        if m:
            flush_table()
            style_heading(doc, m.group(2).strip(), len(m.group(1)))
            i += 1
            continue

        if stripped.startswith("> "):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.4)
            add_rich(p, stripped[2:])
            for r in p.runs:
                r.italic = True
                r.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
            i += 1
            continue

        if stripped.startswith("- ") or stripped.startswith("* "):
            p = doc.add_paragraph(style="List Bullet")
            add_rich(p, stripped[2:])
            i += 1
            continue

        if stripped.startswith("- [ ]") or stripped.startswith("- [x]"):
            p = doc.add_paragraph(style="List Bullet")
            box = "☐ " if stripped.startswith("- [ ]") else "☒ "
            add_rich(p, box + stripped[5:].strip())
            i += 1
            continue

        m = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if m:
            p = doc.add_paragraph(style="List Number")
            add_rich(p, m.group(2))
            i += 1
            continue

        p = doc.add_paragraph()
        add_rich(p, stripped)
        i += 1

    flush_table()
    doc.save(DST)
    print("saved", DST)


if __name__ == "__main__":
    main()
