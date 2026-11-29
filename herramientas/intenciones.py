# Intenciones de oración del Papa: del texto de los PDF oficiales (pdftotext -layout) a data/intenciones.json
# Uso: python3 intenciones.py <texto_2026.txt> <texto_2027.txt> <salida.json>
import sys, re, json, unicodedata
MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']
FUENTES = {2026: 'https://www.popesprayer.va/wp-content/uploads/2025/06/ESP-INTENCIONES-DE-ORACION-DEL-SANTO-PADRE-2026-1.pdf',
           2027: 'https://www.popesprayer.va/wp-content/uploads/2026/01/ESP-INTENCIONES-PAPA-LEON-XIV-1.pdf'}
out = {}
for fn, anio in ((sys.argv[1], 2026), (sys.argv[2], 2027)):
    t = unicodedata.normalize('NFKC', open(fn, encoding='utf-8').read()).split('León XIV')[0]
    partes = re.split(r'\n\s*(' + '|'.join(MESES) + r')\s*\n', t)
    for i in range(1, len(partes), 2):
        mes = MESES.index(partes[i]) + 1
        cuerpo = [l.strip() for l in partes[i + 1].strip().split('\n') if l.strip()]
        out[f'{anio}-{mes:02d}'] = {'titulo': cuerpo[0].rstrip('.'), 'texto': re.sub(r'\s+', ' ', ' '.join(cuerpo[1:])).strip(), 'fuente': FUENTES[anio]}
json.dump(out, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
