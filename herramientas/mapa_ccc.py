# Mapa número del Catecismo -> página de vatican.va (solo números y nombres de archivo, nada de texto)
import sys, re, os, json
src, out = sys.argv[1], sys.argv[2]
orden = [l.strip() for l in open(os.path.join(src, 'pages.txt')) if l.strip()]
num2pag = {}
for pg in orden:
    fp = os.path.join(src, 'pages', pg)
    if not os.path.exists(fp): continue
    t = open(fp, encoding='latin-1').read()
    for m in re.finditer(r'<p[^>]*>\s*(?:<(?!/?p\b)[^>]*>\s*(?:&nbsp;\s*)?)*<b>\s*(?:<[^>]*>\s*)*(\d{1,4})\s*(?:<[^>]*>\s*)*</b>', t, re.I):
        n = int(m.group(1))
        if 1 <= n <= 2865 and n not in num2pag: num2pag[n] = pg
falt = [n for n in range(1, 2866) if n not in num2pag]
# rangos compactos [desde, hasta, página]
rangos = []
for n in range(1, 2866):
    pg = num2pag.get(n)
    if pg is None: continue
    if rangos and rangos[-1][2] == pg and rangos[-1][1] == n - 1: rangos[-1][1] = n
    else: rangos.append([n, n, pg])
json.dump(rangos, open(out, 'w'), separators=(',', ':'))
print('números', len(num2pag), 'faltan', len(falt), falt[:40], 'rangos', len(rangos))
