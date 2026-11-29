# Orar y Amar

App web de oración católica para uso personal, pensada para Colombia. El nombre es provisional: está en `js/config.js` y en `manifest.webmanifest`.

Se instala en el teléfono como una app y **funciona sin conexión**. Todo lo que escribes se guarda solo en tu teléfono.

## Qué hace (versión 0.1)

- **Hoy**: el día litúrgico de la Iglesia en Colombia, con el tiempo, la semana, el color, la celebración, su grado, la semana del salterio y los ciclos (B y I en 2026-2027).
- **Ahora**: la Hora de la Liturgia de las Horas que toca según la hora de Bogotá, con acceso a ePrex. Los horarios se pueden cambiar.
- **La Palabra**: las citas de las lecturas de cada día. Al tocarlas se abre la Sagrada Biblia de la Conferencia Episcopal Española dentro de la app, si hay conexión. Sin conexión, puedes leerlas en tu Biblia impresa.
- **El Catecismo de este domingo**: los números que el Directorio Homilético relaciona con las lecturas del domingo, enlazados al Catecismo en vatican.va.
- **Intención del Papa** de cada mes.
- **Calendario** del mes con los colores litúrgicos.
- **Orar**: examen de la noche, lectio divina con el Evangelio del día y un cuaderno personal.
- **Mi Ordo**: importas tu transcripción del Ordo colombiano (.md) y la app usa sus datos oficiales y te muestra en qué se diferencia del cálculo.
- **Copia de seguridad** en un archivo, que puedes proteger con una frase.
- **Sello de procedencia** en cada dato: calculado, Ordo, Leccionario, Santa Sede, tuyo.

## Instalarla en Android

1. Abre la dirección de la app en **Chrome**.
2. Toca el menú **⋮** y elige **«Instalar aplicación»** (o «Agregar a la pantalla principal»).
3. Ábrela una vez con conexión. Desde entonces funciona también sin internet.

Cuando haya una versión nueva, la app lo avisa con el botón **«Actualizar»**.

## Fuentes y derechos

La app **no copia textos litúrgicos ni bíblicos con derechos**: ni la Biblia, ni el Leccionario, ni la Liturgia de las Horas, ni el Ordo, ni los textos de vatican.va. Muestra **citas y números**, que son referencias, y enlaza a la fuente oficial. Si la Conferencia Episcopal de Colombia o la Española dan permiso, esos textos se podrán guardar en el teléfono para leerlos sin conexión.

| Qué | De dónde sale |
|---|---|
| Calendario | Cálculo propio con las Normas universales sobre el año litúrgico, el Calendario Romano General y el Calendario Litúrgico Propio de Colombia (CEC, 2023). Cotejado día por día con el Ordo 2026. |
| Citas de las lecturas 2026-2027 | Tablas del Leccionario del P. Felix Just, S.J.: «Material provided by Rev. Felix Just, S.J., at https://catholic-resources.org». Adaptadas al calendario de Colombia. Verificadas con otras dos fuentes. Si importas tu Ordo, la app usa las citas del Ordo. |
| Biblia | Sagrada Biblia, versión oficial de la Conferencia Episcopal Española, en su sitio web. Se abre solo cuando tocas una cita. |
| Catecismo del domingo | Directorio Homilético (Congregación para el Culto Divino, 2014), Apéndice I. Solo números; el texto se abre en vatican.va. |
| Intenciones del Papa | Documentos oficiales de la Red Mundial de Oración del Papa (popesprayer.va), 2026 y 2027. |
| Examen de la noche | San Ignacio de Loyola, Ejercicios Espirituales, n. 43. |
| Lectio divina | Benedicto XVI, *Verbum Domini*, n. 87. |

El Ordo que importas se lee y se guarda **solo en tu teléfono**. Nunca se sube a este repositorio.

## Privacidad

Sin cuentas, sin anuncios y sin rastreo. La app no envía datos a ningún servidor ni a una inteligencia artificial. Solo se conecta a otro sitio cuando tocas un enlace, por ejemplo una cita bíblica o el Ordo web.

## Para mantenerla

- No necesita compilación: son archivos estáticos (HTML, CSS y módulos de JavaScript).
- Pruebas: `node pruebas/calendario.test.mjs`.
- Al publicar cambios, sube el número de `VERSION` en `sw.js` y la versión en `js/config.js`. Así los teléfonos descargan los archivos nuevos.
- Cómo se construyeron los datos de `data/`, y cómo preparar el año 2027-2028 (ciclo C, año II): `herramientas/LEEME.md`.
