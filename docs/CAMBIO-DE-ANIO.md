# Cambio de año (checklist)

El sistema está pensado para que el 1 de enero sea **un mes más**: no hay nada que se rompa ni que haya que reiniciar. Lo que sí hay que hacer a mano cada año es cargar los datos de configuración del año nuevo.

## Qué ya funciona solo

- **Selector «Mes» de Reportes:** ofrece los **12 meses más recientes con datos** (más los próximos con agenda), sin depender del año calendario. El 1 de enero sigue abriendo en el último mes con datos (diciembre) y, cuando entra la primera atención de enero, enero pasa a ser el mes por defecto y diciembre sigue a un clic. El modo **Año** lista los años que tienen datos.
- **Comparar / mismo mes del año anterior**, «mes anterior» (enero → diciembre del año previo) y tendencias cruzan el año sin cambios.
- **Hora de Colombia:** el «mes en curso» y el «año actual» se calculan con la hora de Colombia (UTC-5), por petición. Antes, de 7 p. m. a 11:59 p. m. del último día del mes el servidor ya veía el mes siguiente (Admisiones y Pacientes mostraban un mes y cifras de otro).
- **Citas incumplidas:** el histórico se recorta/avanza solo (hasta el 1 de enero del año anterior) y no pierde lo cargado.
- **Agenda:** la ventana de citas (`AGENDA_MESES_ADELANTE`) cruza el año sola; el selector ofrece meses de 2027 con agenda.

## Qué hay que cargar a mano (diciembre)

1. **Presupuestos del año nuevo:** Configuración → Presupuestos → año 2027. El botón **«Copiar del año anterior»** rellena los 12 meses con los montos de 2026 **sin guardar**; se revisan, se ajustan y se pulsa «Guardar presupuesto 2027». Sin presupuesto, el Dashboard, Reportes y la TV dicen «Sin presupuesto cargado para este mes» en lugar de mostrar 0 %.
2. **Capacidad instalada:** Configuración → Cap. Instalada → año 2027 → «Copiar de 2026» (prellena, no guarda) → «Guardar configuración completa». Sin capacidad, la ocupación y lo disponible salen vacíos.

## Festivos de Colombia

La clínica **no atiende en festivos**, así que los «días hábiles» son de lunes a viernes **sin festivos**. El calendario no es una tabla por año: se **calcula** para cualquier año (`backend/src/services/festivos-co.ts`) con la Ley Emiliani (fijos: 1-ene, 1-may, 20-jul, 7-ago, 8-dic, 25-dic; trasladados al lunes: 6-ene, 19-mar, 29-jun, 15-ago, 12-oct, 1-nov, 11-nov) y la Semana Santa según el Domingo de Pascua (Jueves y Viernes Santo; Ascensión, Corpus Christi y Sagrado Corazón trasladados al lunes). Así que 2027 y los años siguientes no requieren ningún cambio.

- Se usa en: meta diaria y velas de la TV, días hábiles restantes y proyección de cierre, y presupuesto por rango. El frontend no duplica el calendario: recibe los días hábiles del servidor.
- 2027 (verificado contra la lista oficial): 1-ene, 11-ene, 22-mar, 25 y 26-mar, 10-may, 31-may, 7-jun, 5-jul, 20-jul, 16-ago, 18-oct, 1-nov, 15-nov, 8-dic (más 1-may, 7-ago y 25-dic, que caen en sábado).
- El cron y las sincronizaciones **no** se detienen en festivos (siguen de lunes a sábado en horario de trabajo): sincronizar de más es inofensivo.
- Si la ley cambiara un festivo, se ajusta en ese único archivo (y su prueba).

## Pendiente menor

- Las listas de años de Capacidad y Pacientes llegan hasta 2029.
