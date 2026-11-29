# Cómo se construyen los datos de `data/`

Estos programas se usan una vez al año, en un computador. La app no los necesita. Ninguno guarda textos con derechos, solo citas, números y fechas.

## `lecturas-2027.json`: citas de las lecturas de cada día

1. Descarga las tablas del Leccionario del P. Felix Just, S.J. (https://catholic-resources.org/Lectionary/). Para 2026-2027 se usaron: `1998USL-Advent`, `-Christmas`, `-Lent`, `-Easter`, `-OrdinaryB`, `-Solemnities`, `2002USL-Weekdays-AdventChristmas`, `-Lent`, `-Easter`, `-OT-I` y `2002USL-Sanctoral` (archivos `.htm`).
2. Vuelca el calendario colombiano calculado para el año litúrgico:
   `node herramientas/volcar-calendario.mjs 2026-11-29 2027-11-27 > calendario.json`
3. Construye las citas:
   `python3 herramientas/construir_lecturas.py <carpeta_tablas> calendario.json data/lecturas-2027.json`
   El programa avisa de los días sin citas o con citas que no entiende.

**Para 2027-2028 (ciclo C, año II):** usa `1998USL-OrdinaryC` y `2002USL-Weekdays-OT-II`. Cambia en `construir_lecturas.py` las referencias al ciclo B por el C. Luego vuelve a comprobar las citas con las de otra fuente; en 2026-2027 se usaron las páginas en español de la USCCB y el proyecto abierto Liturgical Calendar. Añade el archivo nuevo a `sw.js` y a `js/app.js`. Cuando llegue el Ordo del año, sus citas tienen prioridad.

## `dh-ccc.json`: el Catecismo de cada domingo

Del PDF del Directorio Homilético (vatican.va), Apéndice I: `pdftotext -layout directorio.pdf dh.txt` y después `python3 herramientas/dh_ccc.py dh.txt data/dh-ccc.json`. Guarda solo los números del Catecismo de los ciclos A, B y C, y de cinco solemnidades fijas. No cambia de un año a otro.

## `ccc-paginas.json`: en qué página de vatican.va está cada número del Catecismo

Con las páginas del Catecismo en español descargadas de vatican.va (`archive/catechism_sp/`) y su lista `pages.txt`: `python3 herramientas/mapa_ccc.py <carpeta> data/ccc-paginas.json`.

## `intenciones.json`: intenciones del Papa

Del texto de los PDF oficiales de la Red Mundial de Oración del Papa: `python3 herramientas/intenciones.py 2026.txt 2027.txt data/intenciones.json`. Cada año hay que añadir el PDF nuevo.
