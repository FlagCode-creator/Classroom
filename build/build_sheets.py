"""Render student worksheets (never answer keys) to WebP pages, one PDF each, and the sheets.js manifest.

Run docx2pdf.ps1 first (math .docx -> build/pdf/), then:  python build_sheets.py
Output: ../docs/sheets/<code>/<id>-<page>.webp, ../docs/pdf/<code>/<id>.pdf and ../docs/sheets.js
"""
import glob, io, json, os, re, shutil
import pymupdf
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                      # ...\เว็บห้องเรียน
SITE = os.path.join(ROOT, 'docs')
TERM = os.path.dirname(ROOT)                      # ...\2-2569
OUT = os.path.join(SITE, 'sheets')
PDF = os.path.join(SITE, 'pdf')
WIDTH = 1100                                      # rendered page width (px)

def booklet(path):
    """One PDF per course, split where a page starts with 'ใบงานที่ X.Y'."""
    doc = pymupdf.open(path)
    items, cur = [], None
    for i, page in enumerate(doc):
        blocks = [b[4].strip() for b in page.get_text('blocks')[:4]]
        head = next((''.join(x.strip() for x in t.split('\n')) for t in blocks[1:4] if t.startswith('ใบงานที่ ')), None)
        if head:
            m = re.match(r'ใบงานที่ (\d+)\.(\d+)\s+(.*)', head)
            cur = {'id': f'{m[1]}-{m[2]}', 'title': f'ใบงานที่ {m[1]}.{m[2]} {m[3].strip()}', 'pages': []}
            items.append(cur)
        elif cur is None:                         # pages before sheet 1.1
            cur = {'id': '0', 'title': 'คำชี้แจงการใช้สมุดใบงาน', 'pages': []}
            items.append(cur)
        cur['pages'].append((doc, i))
    return items

def singles(pattern, name_re, title_fn):
    items = []
    for f in sorted(glob.glob(pattern)):
        m = re.search(name_re, os.path.basename(f))
        doc = pymupdf.open(f)
        items.append({'id': str(int(m[1])), 'title': title_fn(m, doc), 'pages': [(doc, i) for i in range(len(doc))]})
    items.sort(key=lambda x: int(x['id']))
    return items

def first_text(doc, n=2):
    lines = [l.strip() for l in doc[0].get_text().split('\n') if l.strip()]
    return ' '.join(lines[:n])

def stat_title(doc):
    line = next(l for l in doc[0].get_text().split('\n') if 'ใบงานที่' in l)
    m = re.search(r'ใบงานที่\s*(\d+)\s*เรื่อง\s*(.+)', line)
    return f'ใบงานที่ {m[1]} {m[2].strip()}'

COURSES = {
    '20000-1401': singles(os.path.join(HERE, 'pdf', '20000-1401', 'ใบงานที่*.pdf'),
                          r'ใบงานที่(\d+)-(.+)\.pdf', lambda m, d: f'ใบงานที่ {int(m[1])} {m[2]}'),
    '30000-1407': singles(os.path.join(HERE, 'pdf', '30000-1407', 'ใบงานที่*.pdf'),
                          r'ใบงานที่(\d+)-(.+)\.pdf', lambda m, d: f'ใบงานที่ {int(m[1])} {m[2]}'),
    '30000-1401': singles(os.path.join(TERM, 'คณิตสถิติ บูรณาการสวนพฤกษศาสตร์', 'แผนการสอนคณิตศาสตร์และสถิติเพื่องานอาชีพ ปวส', 'ใบงานที่ *.pdf'),
                          r'ใบงานที่ (\d+)\.pdf', lambda m, d: stat_title(d)),
    '20001-1003': booklet(os.path.join(TERM, 'แผนการสอนธุรกิจเบื้องต้น ปวช', 'ใบงาน', 'ใบงาน-ธุรกิจเบื้องต้น-2-2569.pdf')),
    '30000-1315': booklet(os.path.join(TERM, 'แผนการสอนการวิจัยเบื้องต้นเพื่องานอาชีพ ปวส', 'ใบงาน', 'ใบงาน-การวิจัยเบื้องต้นเพื่องานอาชีพ-2-2569.pdf')),
}

def render(doc, i, dst):
    page = doc[i]
    z = WIDTH / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
    Image.open(io.BytesIO(pix.tobytes('png'))).save(dst, 'WEBP', quality=72, method=6)

def save_pdf(pages, dst):
    """The worksheet's own pages as a stand-alone PDF for students to download and print."""
    out = pymupdf.open()
    for doc, i in pages:
        out.insert_pdf(doc, from_page=i, to_page=i)
    out.subset_fonts()                            # Word embeds whole fonts (Segoe UI Emoji alone is ~4 MB)
    out.save(dst, garbage=4, deflate=True)
    return os.path.getsize(dst)

shutil.rmtree(OUT, ignore_errors=True)
shutil.rmtree(PDF, ignore_errors=True)
manifest = {}
for code, items in COURSES.items():
    os.makedirs(os.path.join(OUT, code))
    os.makedirs(os.path.join(PDF, code))
    manifest[code] = []
    for it in items:
        for p, (doc, i) in enumerate(it['pages'], 1):
            render(doc, i, os.path.join(OUT, code, f"{it['id']}-{p}.webp"))
        size = save_pdf(it['pages'], os.path.join(PDF, code, f"{it['id']}.pdf"))
        manifest[code].append({'id': it['id'], 'title': it['title'], 'pages': len(it['pages']), 'kb': round(size / 1024)})
        print(code, it['id'], len(it['pages']), round(size / 1024), 'KB', it['title'])

with open(os.path.join(SITE, 'sheets.js'), 'w', encoding='utf-8') as f:
    f.write('/* สร้างอัตโนมัติจาก build/build_sheets.py — อย่าแก้ด้วยมือ */\nwindow.SHEETS = ')
    json.dump(manifest, f, ensure_ascii=False, indent=1)
    f.write(';\n')
