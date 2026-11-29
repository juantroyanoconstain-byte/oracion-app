# Directorio Homilético, Apéndice I: números del Catecismo por domingo y solemnidad (ciclos A, B y C).
# Solo se guardan los números (referencias), no las descripciones.
import sys, re, json
txt = open(sys.argv[1], encoding='utf-8').read().replace('\f', '\n').split('\n')
ORD = {'primer': 1, 'segundo': 2, 'tercer': 3, 'cuarto': 4, 'quinto': 5, 'sexto': 6, 'séptimo': 7, 'octavo': 8, 'noveno': 9,
       'décimo': 10, 'undécimo': 11, 'duodécimo': 12, 'decimotercer': 13, 'decimocuarto': 14, 'decimoquinto': 15,
       'decimosexto': 16, 'decimoséptimo': 17, 'decimoctavo': 18, 'decimonoveno': 19, 'vigésimo': 20, 'trigésimo': 30}
def num_ordinal(s):
    s = s.lower().split()
    n = ORD.get(s[0], 0)
    if len(s) > 1 and s[0] in ('vigésimo', 'trigésimo') and s[1] in ORD and ORD[s[1]] < 10: n += ORD[s[1]]
    return n
def clave(h):
    h0 = h.lower()
    if 'adviento' in h0: return f'ADV-{num_ordinal(h)}-0'
    if 'cuaresma' in h0 and 'domingo' in h0: return f'CUA-{num_ordinal(h)}-0'
    m = re.match(r'^(\d+) de (marzo|junio|agosto|noviembre|diciembre):', h0)
    if m: return {'marzo': '03', 'junio': '06', 'agosto': '08', 'noviembre': '11', 'diciembre': '12'}[m.group(2)] + f'-{int(m.group(1)):02d}'
    if 'navidad' in h0 and 'después' in h0: return 'NAV-D2'
    if 'navidad' in h0: return '12-25'
    if 'sagrada familia' in h0: return 'NAV-SF'
    if 'madre de dios' in h0: return '01-01'
    if 'epifanía' in h0: return 'NAV-EPI'
    if 'bautismo' in h0: return 'NAV-BAU'
    if 'ramos' in h0: return 'SS-0'
    if 'jueves santo' in h0: return 'TRI-4'
    if 'viernes santo' in h0: return 'TRI-5'
    if h0.startswith('domingo de pascua'): return 'PAS-1-0'
    if 'ascensión' in h0: return 'PAS-7-0'            # en Colombia la Ascensión se celebra el VII domingo de Pascua
    if 'séptimo domingo de pascua' in h0: return None  # no se celebra en Colombia (lo reemplaza la Ascensión)
    if 'pascua' in h0: return f'PAS-{num_ordinal(h)}-0'
    if 'pentecostés' in h0: return 'PAS-8-0'
    if 'trinidad' in h0: return 'La Santísima Trinidad'
    if 'cuerpo y sangre' in h0: return 'El Cuerpo y la Sangre Santísimos de Cristo'
    if 'corazón de jesús' in h0: return 'Sagrado Corazón de Jesús'
    if 'rey del universo' in h0: return 'Nuestro Señor Jesucristo, Rey del Universo'
    if 'tiempo ordinario' in h0: return f'TO-{num_ordinal(h)}-0'
    return '??' + h
# Erratas evidentes de números en el PDF en español del Directorio (el Catecismo termina en el n. 2865 y un
# rango no puede terminar antes de empezar). Se corrigen según el tema que indica el propio Directorio.
ERRATAS = {'2846-2949': '2846-2849', '1506-159': '1506-1509', '2544-2446': '2544-2547', '2517-1519': '2517-2519', '93-932': '931-932'}
def corregir(nums):
    nums = re.sub(r'(\d)\.\s+(?=\d)', r'\1, ', nums)  # «602-618. 1992»: punto en lugar de coma
    out = []
    for x in nums.split(','):
        x = ERRATAS.get(x.strip(), x.strip())
        m = re.fullmatch(r'(\d+)-(\d+)', x)
        if m and len(m.group(2)) < len(m.group(1)):  # rango abreviado «1427-29» = 1427-1429
            completo = m.group(1)[:len(m.group(1)) - len(m.group(2))] + m.group(2)
            if int(completo) > int(m.group(1)): x = f'{m.group(1)}-{completo}'
        out.append(x)
    return ', '.join(out)

res = {}
ciclo, actual, buf = None, None, ''
for line in txt:
    m = re.match(r'^\s*CICLO ([ABC])\s*$', line)
    if m: ciclo = m.group(1); res[ciclo] = {}; actual = None; continue
    if not ciclo: continue
    if re.match(r'^\s*\d+\s*$', line) or not line.strip(): continue
    if re.match(r'^\S', line) and not line.startswith('CEC'):
        if re.match(r'^(APÉNDICE|Apéndice|ÍNDICE|Índice)', line) or re.match(r'^[A-ZÁÉÍÓÚ ]{6,}$', line.strip()): ciclo = None; continue
        k = clave(line.strip()); actual = k
        if k and re.match(r'^\d\d-\d\d$', k) and k not in ('12-25', '01-01'):
            res.setdefault('S', {})[k] = []; actual = ('S', k); continue
        if k: res[ciclo][k] = []
        continue
    s = line.strip()
    if s.startswith('CEC'):
        buf = s
    elif buf:
        buf += ' ' + s
    else:
        continue
    if ':' in buf:
        nums = buf[3:buf.index(':')]
        val = corregir(re.sub(r'\s+', ' ', nums).strip().rstrip(','))
        if isinstance(actual, tuple): res[actual[0]][actual[1]].append(val)
        elif actual: res[ciclo][actual].append(val)
        buf = ''
for c in res:
    malos = [k for k in res[c] if k.startswith('??') or '-0-' in k]
    print(c, len(res[c]), 'sin clave:', malos)
json.dump(res, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps(res['B'], ensure_ascii=False)[:900])
