"""Render the teacher's own slides and textbook for the site: page images, one PDF per unit, and media.js.

Run pptx2pdf.ps1 and book2pdf.py first (they fill build/pdf/<code>/), then:  python build_media.py
Output: ../docs/media/<code>/<id>-<page>.webp, ../docs/media/<code>/<id>.pdf and ../docs/media.js
"""
import glob, io, json, os, re, shutil
import pymupdf
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(os.path.dirname(HERE), 'docs')
OUT = os.path.join(SITE, 'media')
WIDTH = 1100

SLIDES = ['20000-1401', '30000-1407']
# 30000-1401 textbook: unit -> (volume, first page, last page, title)
BOOK = {
    1: (1, 4, 11, 'ความรู้เบื้องต้นเกี่ยวกับสถิติ'), 2: (1, 12, 21, 'การวัดแนวโน้มเข้าสู่ส่วนกลาง'),
    3: (1, 22, 28, 'การวัดการกระจาย'), 4: (1, 29, 32, 'ค่ามาตรฐาน'),
    5: (2, 4, 9, 'ตรรกศาสตร์'), 6: (2, 10, 15, 'รูปแบบของประพจน์'),
    7: (2, 16, 21, 'การอ้างเหตุผลและตัวบ่งปริมาณ'), 8: (2, 22, 30, 'กำหนดการเชิงเส้น'),
}

def titles(code):
    """Unit names come from COURSES in index.html, so each name lives in one place."""
    html = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
    m = re.search(r"code:'%s'.*?units:\[(.*?)\]" % re.escape(code), html, re.S)
    return re.findall(r"'([^']*)'", m[1])

def items():
    for code in SLIDES:
        names = titles(code)
        for f in sorted(glob.glob(os.path.join(HERE, 'pdf', code, 'slides', '*.pdf')), key=lambda f: int(os.path.basename(f)[:-4])):
            u = int(os.path.basename(f)[:-4])
            n = len(pymupdf.open(f))
            yield code, f, 1, n, {'id': f's{u}', 'kind': 'slide', 'unit': u, 'title': names[u - 1] if u else 'แนะนำรายวิชา'}
    code = '30000-1401'
    path = lambda v: os.path.join(HERE, 'pdf', code, f'book{v}.pdf')
    for v, units in ((1, '1–4'), (2, '5–8')):
        yield code, path(v), 1, len(pymupdf.open(path(v))), {'id': f'v{v}', 'kind': 'book', 'unit': 0, 'title': f'หนังสือเรียนเล่ม {v} (หน่วยที่ {units}) ทั้งเล่ม', 'cover': 1}
    for u, (v, a, b, name) in BOOK.items():
        head = pymupdf.open(path(v))[a - 1].get_text()
        assert head.startswith(f'UNIT 0{u}'), f'unit {u} no longer starts on page {a} of book{v}: update BOOK'
        yield code, path(v), a, b, {'id': f'b{u}', 'kind': 'book', 'unit': u, 'title': name}

def build(job):
    code, src, a, b, it = job
    doc = pymupdf.open(src)
    base = os.path.join(OUT, code, it['id'])
    h = 0
    for p in range(a, b + 1) if not it.get('cover') else ():    # a whole volume is download-only: no page images
        z = WIDTH / doc[p - 1].rect.width
        pix = doc[p - 1].get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
        img = Image.open(io.BytesIO(pix.tobytes('png')))
        img.save(f'{base}-{p - a + 1}.webp', 'WEBP', quality=74, method=5)
        h = img.height
    out = pymupdf.open()
    out.insert_pdf(doc, from_page=a - 1, to_page=b - 1)
    out.save(base + '.pdf', garbage=4, deflate=True)
    return code, {**it, 'pages': b - a + 1, 'kb': round(os.path.getsize(base + '.pdf') / 1024), **({'h': h} if h else {})}

if __name__ == '__main__':
    jobs = list(items())
    shutil.rmtree(OUT, ignore_errors=True)
    for code in {j[0] for j in jobs}:
        os.makedirs(os.path.join(OUT, code))
    manifest = {}
    for j in jobs:
        code, it = build(j)
        manifest.setdefault(code, []).append(it)
        print(code, it['id'], it['pages'], it['kb'], 'KB', it['title'])
    with open(os.path.join(SITE, 'media.js'), 'w', encoding='utf-8') as f:
        f.write('/* สร้างอัตโนมัติจาก build/build_media.py — อย่าแก้ด้วยมือ */\nwindow.MEDIA = ')
        json.dump(manifest, f, ensure_ascii=False, indent=1)
        f.write(';\n')
