"""Print the 30000-1401 textbook HTML to build/pdf/30000-1401/book<N>.pdf for the site.

Works on a temporary copy: the teacher's book folder is only read. Two print bugs are patched here:
sticky notes that were hidden behind the numbered steps, and a dark line that PDF viewers drew through the half-transparent title highlight.
"""
import os, pathlib, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
TERM = os.path.dirname(os.path.dirname(HERE))
BOOK = os.path.join(TERM, 'คณิตสถิติ บูรณาการสวนพฤกษศาสตร์', 'หนังสือเรียนใหม่')
OUT = os.path.join(HERE, 'pdf', '30000-1401')
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
FIX = '''<style>
.steps { display: flow-root; }
h1.ut span, .cover .cv-title h1 span { background: linear-gradient(#FFE27A, #FFE27A) 0 100% / 100% 42% no-repeat !important; }
</style>'''
os.makedirs(OUT, exist_ok=True)
for n in (1, 2):
    html = open(os.path.join(BOOK, f'เล่ม{n}.html'), encoding='utf-8').read()
    base = pathlib.Path(BOOK).as_uri() + '/'
    tmp = os.path.join(OUT, f'book{n}.html')
    open(tmp, 'w', encoding='utf-8').write(html.replace('<head>', f'<head><base href="{base}">', 1).replace('</head>', FIX + '</head>', 1))
    dst = os.path.join(OUT, f'book{n}.pdf')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--no-pdf-header-footer',
                    '--virtual-time-budget=15000', f'--print-to-pdf={dst}', pathlib.Path(tmp).as_uri()], check=True, capture_output=True)
    print(dst, os.path.getsize(dst) // 1024, 'KB')
