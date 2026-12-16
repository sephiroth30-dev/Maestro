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

## Qué NO está resuelto (decisión pendiente)

- **Festivos:** los «días hábiles» son de lunes a viernes y **no descuentan festivos** (afecta meta diaria, proyección de cierre y presupuesto por rango). Ya pasa en diciembre (8 y 25) y pasará con el 1 de enero. Habría que incorporar el calendario de festivos de Colombia, pero solo tiene sentido si la clínica no atiende en festivos.
- Las listas de años de Capacidad y Pacientes llegan hasta 2029.
