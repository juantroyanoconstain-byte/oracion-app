import sys,re,html
def filas(fn):
    t=open(fn,encoding='utf-8',errors='replace').read()
    out=[]
    for r in re.findall(r'<tr[^>]*>(.*?)</tr>',t,re.S|re.I):
        cells=[]
        for m in re.finditer(r'<t([dh])([^>]*)>(.*?)</t[dh]>',r,re.S|re.I):
            span=re.search(r'colspan="?(\d+)',m.group(2),re.I)
            txt=re.sub(r'\s+',' ',html.unescape(re.sub(r'<br\s*/?>',' | ',re.sub(r'<(?!br)[^>]+>',' ',m.group(3))))).strip()
            cells.append(txt)
            for _ in range(int(span.group(1))-1 if span else 0): cells.append('<<')
        out.append(cells)
    return out
if __name__=='__main__':
    for fn in sys.argv[1:]:
        rows=filas(fn); print('=====',fn,len(rows))
        for r in rows[:14]: print(r)
