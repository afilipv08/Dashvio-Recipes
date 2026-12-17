#!/usr/bin/env python3
"""Extrage literalele de text din src/js/*.js care arată a text afișat (română). Scrie data/i18n/literals_ro.json"""
import re, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'")
NUMRE = re.compile(r'\d*[¼½¾]|\d+(?:[.,]\d+)?')
out = {}
for f in sorted((R/'src/js').glob('*.js')):
    for ln, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
        if line.lstrip().startswith('//'): continue
        for m in LIT.finditer(line):
            s = m.group(1).replace("\\'", "'")
            t = s.strip()
            if len(t) < 2 or not re.search(r'[A-Za-zĂÂÎȘȚăâîșț]{2}', t): continue
            if re.fullmatch(r'[a-z][A-Za-z0-9_-]*', t) and not re.search('[ăâîșț]', t): continue   # identificatori, clase CSS
            if re.search(r'[#<>{}=;]|^https?:|^\.|^\[|^\$|px$|^M\d|\bvar\(|^#', t) and not re.search(r'[ăâîșț]', t) and ' ' not in t: continue
            if re.fullmatch(r'[A-Z][a-z]+', t) and t not in ('Toate',) and len(t) < 4: pass
            ascii_single = ' ' not in t and not re.search(r'[ăâîșțĂÂÎȘȚ]', t)
            if ascii_single and not re.fullmatch(r'[A-Z][a-zA-Z]{2,}', t): continue
            k = NUMRE.sub('{#}', t)
            out.setdefault(t, (f.name, ln))
json.dump({k: list(v) for k, v in out.items()}, open(R/'data/i18n/literals_ro.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(out), 'literale')
