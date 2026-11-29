# Construye lecturas-2027.json: citas (no textos) de las lecturas de cada día del año litúrgico 2026-2027
# (ciclo dominical B, año ferial I) según el calendario colombiano calculado por la app.
# Fuente de las citas: tablas del Leccionario (edición de EE. UU., basada en el OLM 1981) del P. Felix Just, S.J.,
# catholic-resources.org, que permite su uso sin ánimo de lucro citando al autor.
# Uso: python3 construir_lecturas.py <dir_tablas> <calendario.json> <salida.json>
#   <calendario.json>: salida de `node volcar-calendario.mjs AAAA-MM-DD AAAA-MM-DD`
import sys, re, json, collections, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tabla import filas

DIR, CAL, OUT = sys.argv[1:4]
cal = json.load(open(CAL))
DIAS = cal['dias']
A = cal['A']
INI, FIN = DIAS[0]['fecha'], DIAS[-1]['fecha']

# ---------- Libros: abreviatura inglesa -> sigla del Ordo colombiano ----------
LIBROS = {
    'Gen': 'Gn', 'Exod': 'Éx', 'Lev': 'Lv', 'Num': 'Nm', 'Deut': 'Dt', 'Josh': 'Jos', 'Judg': 'Jc', 'Jgs': 'Jc', 'Ruth': 'Rt',
    '1 Sam': '1S', '2 Sam': '2S', '1 Kgs': '1R', '2 Kgs': '2R', '1 Chr': '1Cro', '2 Chr': '2Cro', 'Ezra': 'Esd', 'Neh': 'Ne',
    'Tob': 'Tb', 'Jdt': 'Jdt', 'Esth': 'Est', '1 Macc': '1M', '2 Macc': '2M', 'Job': 'Jb', 'Ps': 'Sal', 'Pss': 'Sal', 'Psalm': 'Sal',
    'Prov': 'Pr', 'Eccl': 'Qo', 'Song': 'Ct', 'Cant': 'Ct', 'Wis': 'Sb', 'Sir': 'Sir', 'Isa': 'Is', 'Jer': 'Jr', 'Lam': 'Lm', 'Bar': 'Ba',
    'Ezek': 'Ez', 'Dan': 'Dn', 'Hos': 'Os', 'Joel': 'Jl', 'Amos': 'Am', 'Obad': 'Ab', 'Jonah': 'Jon', 'Mic': 'Mi', 'Nah': 'Na',
    'Hab': 'Ha', 'Zeph': 'So', 'Hag': 'Ag', 'Zech': 'Za', 'Zec': 'Za', 'Mal': 'Ml',
    'Matt': 'Mt', 'Mark': 'Mc', 'Luke': 'Lc', 'John': 'Jn', 'Acts': 'Hch', 'Rom': 'Rm', '1 Cor': '1Co', '2 Cor': '2Co',
    'Gal': 'Ga', 'Eph': 'Ef', 'Phil': 'Flp', 'Col': 'Col', '1 Thess': '1Ts', '2 Thess': '2Ts', '1 Tim': '1Tm', '2 Tim': '2Tm',
    'Titus': 'Tt', 'Phlm': 'Flm', 'Heb': 'Hb', 'Jas': 'St', '1 Pet': '1P', '2 Pet': '2P', '1 John': '1Jn', '2 John': '2Jn',
    '3 John': '3Jn', 'Jude': 'Jds', 'Rev': 'Ap',
}
LIB_RE = '|'.join(sorted((re.escape(k) for k in LIBROS), key=len, reverse=True))

def vulgata(n, versos):
    """Número de la Vulgata entre paréntesis, como en el Ordo: Sal 122(121)."""
    if n <= 9 or n >= 148: return ''
    if n == 10: return '(9B)'
    if n <= 113: return f'({n-1})'
    if n == 114: return '(113A)'
    if n == 115: return '(113B)'
    vs = [int(x) for x in re.findall(r'\d+', versos)]
    if n == 116:
        if vs and max(vs) <= 9: return '(114)'
        if vs and min(vs) >= 10: return '(115)'
        return '(114-115)'
    if n <= 146: return f'({n-1})'
    if n == 147: return '(146)' if vs and max(vs) <= 11 else ''
    return ''

def cita(s):
    """'Isa 63:16b-17, 19b; 64:2-7' -> 'Is 63,16b-17.19b; 64,2-7'. None si no se entiende."""
    s = s.strip().rstrip('.').strip()
    if re.match(r'^Esth C:', s):  # adiciones griegas de Ester (numeración distinta en las Biblias en español)
        return 'Est 4,17 (oración de Ester; adición griega C,' + re.sub(r'\s*,\s*', '.', s.split(':', 1)[1]) + ')'
    m = re.match(rf'^(?:See |cf\. |Cf\. )?({LIB_RE})\s+(\d[\d:,\-–—;+ a-z]*)$', s)
    if not m: return None
    sig = LIBROS[m.group(1)]
    resto = m.group(2).replace('—', '–').replace('+', '.')
    partes, cap = [], None
    for grupo in re.split(r';\s*', resto):
        g = grupo.strip()
        mm = re.match(r'^(\d+):(.*)$', g)
        versos = mm.group(2) if mm else g
        if mm: cap = mm.group(1)
        versos = re.sub(r'\s*([-–])\s*', r'\1', versos.strip())
        versos = re.sub(r'\s*,\s*', '.', versos)
        versos = re.sub(r'–(\d+):', r'–\1,', versos)
        if mm:
            partes.append(f'{cap}{vulgata(int(cap), versos) if sig == "Sal" else ""},{versos}')
        else:
            partes.append(versos)
    return f'{sig} ' + '; '.join(partes)

# Erratas evidentes de la tabla de origen (comprobadas con el Leccionario)
ERRATAS = {'Ps 118:1+8-9, 21-23, 26+21+29': 'Ps 118:1+8-9, 21-23, 26+28-29'}

def limpiar(celda):
    c = celda or ''
    for mal, bien in ERRATAS.items(): c = c.replace(mal, bien)
    c = re.sub(r'\(\s*#[^)]*\)', '', c)
    c = re.sub(r'\(\s*(diff|new|note|see note)\s*\)', '', c, flags=re.I)
    c = re.sub(r'\[\s*text prints[^\]]*\]', '', c)
    c = re.sub(r'\[\s*Vulg\.?\s*\]', '', c)
    c = re.sub(r'\(\s*or\s*,\s*in (Year|Yr) [AC],[^)]*\)', '', c)
    c = re.sub(r'\|?\s*or\s*,\s*\|?\s*in (Year|Yr) [AC],.*$', '', c)
    c = re.sub(r'\s+–\s+[A-Za-z&’\' ]+$', '', c)  # «– Temptation»
    c = re.sub(r'\(\s*if Baptism is celebrated\s*\)', '', c)
    c = c.replace('†', '').replace('optional:', '').replace('opt.:', '').replace('opt:', '')
    c = re.sub(r'\(\s*for afternoon[^)]*\)', '', c)
    c = re.sub(r'\s*\|\s*', ' | ', c).strip(' |')
    return c

def opciones(celda):
    c = limpiar(celda)
    if not c or c in ('x', '.', '-', '<<') or re.match(r'^\(?\[?\s*(no bibl|see the|opt\. Sequence|SEQUENCE)', c, re.I): return []
    if re.search(r'(^|\| )B:', c):
        m = re.search(r'(?:^|\| )B:\s*(.*?)(?=\s*\|\s*[AC]:|$)', c)
        c = m.group(1)
    if '- Gk' in c:
        m = re.search(r'=\s*(.*?)\s*-\s*Gk', c)
        if m: c = m.group(1)
    c = re.sub(r'\s*\|?\s*or the (reading|Psalm) from Year A', '', c).replace(' | ', ' ')
    out, lib = [], None
    for a in re.split(r'\s+or\s+', c):
        a = a.strip().strip(',').strip()
        if not a: continue
        if re.match(r'^\d+:', a) and lib: a = f'{lib} {a}'
        mm = re.match(rf'^(?:See |cf\. )?({LIB_RE})\s', a)
        if mm: lib = mm.group(1)
        r = cita(a)
        out.append(r if r else '? ' + a)
    return out

ROT = {'1': '1.ª lectura', 'S': 'Salmo', '2': '2.ª lectura', 'E': 'Evangelio'}
def misa(celdas, nombre=None):
    """celdas: dict tipo -> lista de alternativas ya convertidas"""
    return {'n': nombre, 'l': [[ROT[k], ' o '.join(v)] for k, v in celdas.items() if v]}

def celdas_de(p, s, s2, e):
    if p and re.search(r'\s+and\s+(?=\d? ?[A-Z])', p) and not (s2 and opciones(s2)):
        p, s2 = re.split(r'\s+and\s+(?=\d? ?[A-Z])', p, maxsplit=1)  # Miércoles de Ceniza, Misa crismal
    return {'1': opciones(p), 'S': opciones(s), '2': opciones(s2) if s2 else [], 'E': opciones(e)}

def fechas_celda(c):
    r = []
    for m in re.finditer(r'(\d{1,2})/(\d{1,2})/(\d{2})', c):
        f = f'20{m.group(3)}-{int(m.group(1)):02d}-{int(m.group(2)):02d}'
        if INI <= f <= FIN: r.append(f)
    return r

# ---------- Tablas dominicales y de solemnidades ----------
temporal = collections.defaultdict(list)   # fecha -> [(etiqueta, fila)]
abc = {}                                   # nº de leccionario -> fila «ABC» o del año A (para fusionar opciones)
for fn in ['1998USL-Advent', '1998USL-Christmas', '1998USL-Lent', '1998USL-Easter', '1998USL-OrdinaryB', '1998USL-Solemnities']:
    for r in filas(f'{DIR}/{fn}.htm'):
        if len(r) < 8 or not re.match(r'^\d', r[1] or ''): continue
        et = r[2]
        if re.search(r'ABC|– A\b|- A\b', et) and r[1] not in abc and 'Extended' not in et: abc[r[1]] = r
        if re.match(r'^\[', r[0].strip()): continue  # domingo desplazado ese año
        for f in fechas_celda(r[0]):
            if re.search(r'[-–] [AC]\b', et) and not re.search(r'ABC', et): continue
            temporal[f].append((et, r))

def misa_temporal(et, r):
    c = celdas_de(r[3], r[4], r[5], r[7])
    # filas «B (optional/new)»: las opciones del año B se suman a las de siempre (fila ABC con el mismo número)
    if re.search(r'\bB\s*\((optional|\s*new)', et) and r[1] in abc:
        base = celdas_de(abc[r[1]][3], abc[r[1]][4], abc[r[1]][5], abc[r[1]][7])
        for k in ('1', 'S', '2'):
            if re.search(r'opt|optional', ((r[3], r[4], r[5])[['1', 'S', '2'].index(k)]) or '') or not c[k]:
                c[k] = base[k] + [x for x in c[k] if x not in base[k]]
        if re.search(r'opt', r[7] or ''):
            c['E'] = base['E'] + [x for x in c['E'] if x not in base['E']]
    for p, n in [(r'Vigil', 'Misa de la vigilia'), (r'during the Night', 'Misa de la noche'), (r'at Dawn', 'Misa de la aurora'),
                 (r'Mass during the Day|Mass of Easter Day', 'Misa del día'), (r'Procession', 'Procesión de los ramos'),
                 (r'Evening Mass', 'Misa vespertina de la Cena del Señor')]:
        if re.search(p, et, re.I): return misa(c, n)
    return misa(c)

def vigilia_pascual(r):
    ot = limpiar(r[3]); ps = limpiar(r[4]); nt = limpiar(r[5]); ev = limpiar(r[7])
    ot = ot.replace('or 1, 26-31a', 'or Gen 1:1, 26-31a').replace('or 1-2, 9a', 'or Gen 22:1-2, 9a')
    items = []
    lecturas = dict(re.findall(r'(\d)\)\s*(.*?)(?=\s*\|\s*\d\)|$)', ot))
    salmos = dict(re.findall(r'(\d)\)\s*(.*?)(?=\s*\|\s*\d\)|$)', ps))
    for i in '1234567':
        items.append([f'{i}.ª lectura', ' o '.join(opciones(lecturas.get(i, '')))])
        items.append(['Salmo' if not salmos.get(i, '').startswith(('Exod', 'Isa')) else 'Cántico', ' o '.join(opciones(salmos.get(i, '').replace(' | ', ' ')))])
    m = re.search(r'(Rom [\d:,\- ]+)', nt); items.append(['Epístola', cita(m.group(1))])
    m = re.search(r'Psalm ([\d:,\- ]+)', nt); items.append(['Salmo', cita('Ps ' + m.group(1))])
    m = re.search(r'B\)\s*([^|]+)', ev); items.append(['Evangelio', ' o '.join(opciones(m.group(1)))])
    return {'n': 'Vigilia pascual en la noche santa', 'l': items,
            'nota': 'Se leen al menos tres lecturas del Antiguo Testamento (siempre la 3.ª) o las siete.'}

# ---------- Tablas feriales ----------
ferial_fecha = {}       # fecha -> (etiqueta, fila de 4 lecturas)
ferial_to = {}          # 'TO-sem-dia' -> fila
DIAS_EN = {'Mon': 1, 'Tues': 2, 'Wed': 3, 'Thurs': 4, 'Fri': 5, 'Sat': 6}
for fn in ['2002USL-Weekdays-AdventChristmas', '2002USL-Weekdays-Lent', '2002USL-Weekdays-Easter']:
    for r in filas(f'{DIR}/{fn}.htm'):
        if len(r) == 7 and re.match(r'^\[?\s*\d{1,2}/\d{1,2}(/\d{2})?\s*\]?$', r[0]):
            m = re.search(r'(\d{1,2})/(\d{1,2})(?:/(\d{2}))?', r[0])
            mes, dd = int(m.group(1)), int(m.group(2))
            yy = 2000 + int(m.group(3)) if m.group(3) else (2026 if mes >= 11 else 2027)
            f = f'{yy}-{mes:02d}-{dd:02d}'
            if INI <= f <= FIN and f not in ferial_fecha: ferial_fecha[f] = (r[2], (r[3], r[4], None, r[6]))
        elif len(r) == 6:
            et = r[1]
            if 'not in 2027' in et or 'see the Sunday' in r[2]: continue
            m = re.match(r'^(Dec|Jan)\.\s*(\d{1,2})', et) or re.search(r'\(\s*(Jan)\.\s*(\d{1,2}),\s*2027\s*\)', et)
            if m:
                mes = 12 if m.group(1) == 'Dec' else 1
                f = f'{2026 if mes == 12 else 2027}-{mes:02d}-{int(m.group(2)):02d}'
                if INI <= f <= FIN and f not in ferial_fecha: ferial_fecha[f] = (et, (r[2], r[3], None, r[5]))
for r in filas(f'{DIR}/2002USL-Weekdays-OT-I.htm'):
    m = re.match(r'^Week (\d+) - (Mon|Tues|Wed|Thurs|Fri|Sat)$', r[1] if len(r) > 1 else '')
    if m and len(r) >= 6: ferial_to[f'TO-{m.group(1)}-{DIAS_EN[m.group(2)]}'] = (r[2], r[3], None, r[5])

# ---------- Santoral ----------
MESES = {'Jan': 1, 'January': 1, 'Feb': 2, 'February': 2, 'Mar': 3, 'March': 3, 'Apr': 4, 'April': 4, 'May': 5, 'June': 6, 'Jun': 6,
         'July': 7, 'Jul': 7, 'Aug': 8, 'August': 8, 'Sept': 9, 'Sep': 9, 'September': 9, 'Oct': 10, 'October': 10, 'Nov': 11, 'November': 11, 'Dec': 12, 'December': 12}
santoral = collections.defaultdict(list)
for r in filas(f'{DIR}/2002USL-Sanctoral.htm'):
    if len(r) < 10: continue
    m = re.match(r'^(' + '|'.join(sorted(MESES, key=len, reverse=True)) + r')\.?\s+(\d{1,2})', r[1])
    if m: santoral[f'{MESES[m.group(1)]:02d}-{int(m.group(2)):02d}'].append(r)

MOVILES = collections.defaultdict(list)
for r in filas(f'{DIR}/2002USL-Sanctoral.htm'):
    if len(r) >= 10 and 'Mother of the Church' in r[2]: MOVILES[A['madreIglesia']].append(r)
    if len(r) >= 10 and 'Immaculate Heart' in r[2]: MOVILES[A['inmaculadoCorazon']].append(r)

def nota_propia(comun):
    if re.search(r'Gospel', comun) and re.search(r'except|Sequence', comun):
        return 'El Evangelio es propio de la memoria; las otras lecturas pueden ser las de la feria.'
    if re.search(r'1st Reading|First Reading', comun):
        return 'La primera lectura es propia de la memoria; las otras pueden ser las de la feria.'
    return 'Lecturas propias de la memoria.'

def de_santoral(md, solo_propias=False, incluir_usa=False):
    misas = []
    for r in santoral.get(md, []):
        if r[3].startswith('USA') and not incluir_usa: continue
        if solo_propias and 'PROPER' not in r[4]: continue
        if re.match(r'^\(?\[?\s*see', r[5], re.I) or r[4].startswith('[see'): continue
        nm = 'Misa de la vigilia' if re.search(r'Vigil', r[2]) else ('Misa del día' if re.search(r'during the Day', r[2]) else None)
        if re.search(r'All Souls|Faithful Departed', r[2]):
            nm = 'Lecturas sugeridas (hay otras opciones en el Leccionario)'
        misas.append(misa(celdas_de(r[5], r[6], r[7], r[9]), nm))
    return misas

def de_temporal(f, preferir=None):
    fl = temporal.get(f, [])
    if preferir: fl = [x for x in fl if re.search(preferir, x[0], re.I)] or fl
    out, vistos = [], set()
    for et, r in fl:
        if 'Extended Form' in et or r[1] in vistos: continue
        if 'Ascension' in et and f != A['ascension']: continue
        vistos.add(r[1])
        out.append(vigilia_pascual(r) if 'Easter Vigil' in et else misa_temporal(et, r))
    return out

def de_ferial(f, clave):
    if clave.startswith('TO-') and clave in ferial_to:
        p, s, s2, e = ferial_to[clave]
        return [misa(celdas_de(p, s, s2, e))]
    if f in ferial_fecha:
        et, (p, s, s2, e) = ferial_fecha[f]
        return [misa(celdas_de(p, s, s2, e), 'Misa crismal' if 'Chrism' in et else None)]
    return []

dias, avisos = {}, []
for d in DIAS:
    f, cl = d['fecha'], d['clave']
    misas, nota = [], None
    if f == A['ascension']:
        misas = de_temporal(f, r'Ascension')
    elif cl['tipo'] == 'santoral':
        misas = de_santoral(cl['id']) or de_temporal(f) or de_ferial(f, cl['id'])
    elif cl['tipo'] == 'celebracion':
        nombre = cl['id']
        if re.search(r'Trinidad|Cuerpo y la Sangre|Sagrado Corazón|Rey del Universo', nombre): misas = de_temporal(f)
        elif 'Felipe y Santiago' in nombre: misas = de_santoral('05-03')   # en Colombia, el 4 de mayo
        elif 'Exaltación de la Santa Cruz' in nombre: misas = de_santoral('09-14')   # en Colombia, el 3 de mayo
        elif 'Guadalupe' in nombre:
            misas = de_santoral('12-12', incluir_usa=True)
            nota = 'Lecturas del propio de América. En Colombia, verifícalas en el Ordo.'
        else: nota = 'Esta celebración tiene lecturas propias en Colombia: consúltalas en el Ordo.'
    else:
        fer = [] if d['dom'] else de_ferial(f, cl['id'])
        tem = de_temporal(f)
        if fer and tem:  # mañana + vigilia, o Misa crismal + Cena del Señor
            for m in fer:
                if not m['n']: m['n'] = 'Misa de la mañana'
        misas = fer + tem
        # Memorias con lecturas propias (OLM 83): si la memoria es obligatoria, sus lecturas van primero;
        # si es libre, se ofrecen después de las de la feria.
        nombres = ([d['celebracion']] if d['celebracion'] else []) + d['opciones']
        if nombres and not d['dom']:
            filas_prop = [r for r in santoral.get((d['tras'] or f)[5:], []) if not r[3].startswith('USA') and 'PROPER' in r[4]
                          and not re.match(r'^\(?\[?\s*see', r[5], re.I)] + MOVILES.get(f, [])
            obligatoria = d['grado'] == 'Memoria obligatoria'
            for r in filas_prop:
                p = misa(celdas_de(r[5], r[6], r[7], r[9]))
                p['nota'] = nota_propia(r[4])
                if obligatoria:
                    p['n'] = 'Lecturas de la memoria'
                    for m in misas:
                        m['n'] = m['n'] or 'Lecturas de la feria'
                        m['alt'] = True
                    misas.insert(0, p)
                else:
                    p['n'] = 'Si se celebra la memoria: lecturas propias'
                    p['alt'] = True
                    misas.append(p)
    # Fiestas con dos lecturas antes del Evangelio (fiestas del Señor) que no caen en domingo: se elige una (así lo indica el Ordo)
    if d['grado'] == 'Fiesta' and not d['dom']:
        for m in misas:
            roles = [x[0] for x in m['l']]
            if '1.ª lectura' in roles and '2.ª lectura' in roles:
                m['nota'] = 'Cuando la fiesta no cae en domingo, se escoge una sola de las dos lecturas antes del Evangelio.'
    if f == '2027-11-02' or (cl['tipo'] == 'santoral' and cl['id'] == '11-02'):
        misas, nota = [], 'Las lecturas se eligen entre las de las Misas de difuntos del Leccionario.'
    misas = [m for m in misas if m['l']]
    if not misas and not nota: avisos.append(f'SIN LECTURAS {f} {d["titulo"]} {cl}')
    for m in misas:
        for it in m['l']:
            if '?' in it[1] or it[1] in ('', None): avisos.append(f'REVISAR {f} {it}')
    dias[f] = {'m': misas}
    if nota: dias[f]['nota'] = nota

json.dump(dias, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(dias), 'días;', sum(1 for v in dias.values() if v['m']), 'con lecturas;', sum(1 for v in dias.values() if v.get('nota')), 'con nota')
print('\n'.join(avisos))
