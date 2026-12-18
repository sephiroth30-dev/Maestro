# Changelog

All notable changes to the Neurofic Admin Dashboard are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Sin publicar] - 2026-11-19

### Added
- **Diseño responsive en toda la aplicación** (celular, tableta y escritorio; la TV queda igual). Capa nueva `frontend/src/responsive.css` con puntos de quiebre 1100/1024/900/768/640/400. El menú lateral pasa a cajón desde 1024 px (antes 768, y entre 769 y 1000 px el contenido quedaba sin espacio). Las tablas anchas hacen scroll horizontal con una sombra que avisa que hay más columnas (`.table-scroll`); Auditoría y Usuarios se muestran como tarjetas en ≤640 px (`.tabla-tarjetas`); el menú de Configuración es una barra deslizable; Presupuestos usa mini-tarjetas; botones y campos de ≥44 px en pantallas táctiles y campos a 16 px (iOS no hace zoom al enfocar); celular en horizontal con modales compactos. Corregidos de paso: tablas con `overflow:hidden` que escondían columnas (Honorarios, Auditoría, Usuarios), pie de los modales con `<form>` inalcanzable con poca altura y el lápiz de editar nombre sin hover en táctil. Ver `docs/RESPONSIVE.md`.
- **Preparado para el cambio de año.** El selector «Mes» de Reportes ofrece los 12 meses más recientes con datos (más los próximos con agenda) en vez de solo el año en curso, así que el 1 de enero el histórico de diciembre sigue a un clic. Sin presupuesto cargado el Dashboard, Reportes y la TV dicen «Sin presupuesto cargado para este mes» (con enlace para ADMIN) en lugar de 0 % o «$0 meta». Configuración → Presupuestos y Capacidad tienen «Copiar del año anterior» (rellena sin guardar). Ver `docs/CAMBIO-DE-ANIO.md`.
- **Diagnóstico «Revisar campos de citas»** (Configuración → Diagnóstico de agenda, solo ADMIN): una consulta de solo lectura que muestra qué campos trae Medifolios en las citas (p. ej. incumplidas) y cuántas mencionan «reprogramada», para saber si se pueden separar las reprogramadas de las incumplidas. No muestra datos de pacientes ni texto libre. `GET /api/admin/diagnostico/citas-campos`. Ver `docs/CITAS-INCUMPLIDAS.md`.
- **Agenda de citas hasta 6 meses por delante** (antes solo hasta fin del mes siguiente), configurable con `AGENDA_MESES_ADELANTE` (1–12). El selector «Mes» de Reportes ofrece todos los meses con agenda cargada, también de 2027, y un mes o rango fuera de lo cargado avisa hasta dónde llega la agenda en vez de mostrar «$0». La TV no anuncia como «+N agendadas» lo que simplemente entra al ampliar la ventana. Ver `docs/PROYECCION-AGENDA.md`.
- **Restablecer contraseña de forma autónoma.** «¿Olvidaste tu contraseña?» en el inicio de sesión ahora lleva a una pantalla donde la persona escribe su correo y recibe un **enlace por correo** (válido 30 minutos, de un solo uso) para elegir una contraseña nueva, sin pasar por el administrador. Al cambiarla se cierran todas sus sesiones abiertas. Seguridad: la respuesta es idéntica exista o no el correo; en la base solo se guarda el hash del enlace; el enlace se arma con `APP_URL` y nunca con la petición; límites por IP y por usuario; el token no queda en logs ni en el historial del navegador. Endpoints `POST /api/auth/forgot-password` y `/reset-password`, tabla `password_resets` (migración m31) y dependencia `nodemailer`. **Requiere configurar el correo saliente** (`APP_URL`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`; ver `docs/ENV.md`): sin eso no se envía nada. Ver `docs/API-AUTH.md`.
- **Meses futuros con agenda en el selector de Reportes.** Con la agenda activa, el selector «Mes» ofrece también los meses que ya tienen citas agendadas aunque aún no tengan atenciones (p. ej. «Diciembre 2026 (agenda)»), para ver cuánto hay agendado y el proyectado. El mes por defecto sigue siendo el último con datos, y estos meses no sirven como destino de «Comparar» ni cuentan como año con datos. `GET /api/reportes/meses-disponibles` devuelve `futuro: true` en esos meses (se calculan en cada llamada con el horizonte de la agenda; no se cachean).
- **Agentes de Claude Code del proyecto** (`.claude/agents/`): `explore` (Haiku, solo lectura) y `coder` (Sonnet, implementa un plan ya definido, sin commit ni deploy), y la regla de reparto de modelos en `CLAUDE.md`. Solo afecta al desarrollo, no a la aplicación. Ver `docs/AGENTES.md`.

### Changed
- **Festivos de Colombia en los días hábiles** (la clínica no atiende en festivos). El calendario se calcula solo para cualquier año (Ley Emiliani + Semana Santa), sin tablas que actualizar cada enero. Afecta la meta diaria y las velas de la TV, los «días hábiles restantes» y la proyección de cierre, y el presupuesto por rango. Ejemplo: noviembre 2026 pasa de 21 a 19 días hábiles (2 y 16 de nov), diciembre 2026 a 21, enero 2027 a 19. Reportes recibe los días hábiles del servidor (`dias_habiles` en KPIs) en lugar de contarlos en el navegador. Ver `docs/CAMBIO-DE-ANIO.md`.
- **Mes y año actuales con hora de Colombia** en Reportes, Pacientes y Admisiones: de 7 p. m. a 11:59 p. m. del último día del mes el servidor (UTC) ya veía el mes siguiente y Admisiones mostraba un mes en el encabezado y cifras de otro; los valores por defecto de Reportes además se congelaban al arrancar el proceso. Ahora se calculan por petición (`mesAnioEnBogota`) y el candado de ADMISIONES vive en un solo archivo.
- La ayuda de Usuarios decía que «Restablecer contraseña» genera una temporal; en realidad la escribe el administrador. Corregido.
- **Citas incumplidas en Reportes:** se retiró el porcentaje de incumplimiento (era ambiguo) y el top 3 de EPS de la tarjeta; la tarjeta muestra solo el total y la tabla, el conteo por EPS. La fila de cinco tarjetas ya no se desborda (5 columnas desde 1400 px, 3 + 2 por debajo). Detalle en la entrada 1.9.16 y en `docs/CITAS-INCUMPLIDAS.md`.

---

## [1.9.16] - 2026-11-14

### Added
- **Citas incumplidas en Reportes.** Tarjeta «Citas Incumplidas» (el total del periodo) y **columna «Incumplidas» en la tabla por EPS** (ordenable, con barrita), que siguen **todos los filtros**: mes, año, rango, semana, día, día de la semana y entidad. Una EPS con incumplidas y nada facturado también aparece en la tabla. Va en la exportación. Ver `docs/CITAS-INCUMPLIDAS.md`.
- `GET /api/reportes/incumplidas`; tablas `citas_resumen_dia` (cumplidas e incumplidas por día y EPS, **sin datos de pacientes**) e `incumplidas_sync`.
- **Sin porcentaje, a propósito:** se probó un % de incumplimiento (global y por EPS) y se retiró porque leído sin su definición era ambiguo («32 %»: ¿de las citas de esa EPS o del total?) y depende de qué se cuente como «resuelta» y de cuánto histórico haya cargado. Solo se muestra el conteo, que es un hecho.
- **Carga:** en cada sincronización de citas (mismo candado y credencial, después de la agenda y de la TV, sin estorbarlas) se piden las citas **cumplidas e incumplidas** de la ventana de los últimos 7 días (cada vuelta), el mes anterior (una vez al día) y **un mes más de histórico por vuelta** hasta el 1 de enero del año anterior. Se guarda un **resumen por día y EPS**, no una fila por cita. Unos ~20 s extra por vuelta, ~1 min la pasada diaria. Una respuesta sospechosa (vacía o diezma lo guardado; o, en una primera carga, muchas incumplidas y ninguna cumplida) no se acepta: se conserva lo anterior (el botón manual sí la acepta).
- **Cobertura sin mentir:** lo cargado es un tramo sin huecos; la pasada diaria va antes que la ventana (unos días sin sincronizar no pierden lo cargado) y tras más de un mes sin sincronizar se reinicia en vez de afirmar un mes con semanas vacías. Defectos encontrados por la revisión independiente, con prueba.
- **Honestidad:** sin sincronizar la tarjeta dice «—», nunca «0»; si el periodo empieza antes de lo cargado avisa «Cargado desde…: el conteo puede quedar corto»; el estado y el error se ven en Configuración → Diagnóstico.
- La fila de tarjetas de Reportes pasa a **cinco** a partir de 1400 px de ancho (la primera y la segunda reciben más espacio y ya no se desborda ninguna); por debajo, 3 + 2; en modo compacto (día o EPS), cuatro.

### Fixed (revisión independiente, antes de subir)
- Tarjeta: con el primer intento fallido (sin nada cargado) decía «0»; ahora «—» y el motivo. «La agenda no está activada» ya no sale cuando sí lo está y solo falta sincronizar. Avisa si lleva sin sincronizar más de 2 h en horario de trabajo.
- Exportación: ya no deja fuera las EPS con incumplidas y sin facturación (el total del documento quedaba por debajo del de la tarjeta), y lleva una nota si la cobertura es incompleta.
- Segunda revisión independiente: el orden diaria→ventana evita perder la cobertura tras unos días parado; un periodo cerrado ya no se da por «completo» con el último día sin cargar; la guarda también protege la **primera** carga de cada mes; convenios que difieren solo en mayúsculas o tildes ya no pisan filas al guardar; el aviso de cobertura distingue «falta el principio» de «falta el final»; un periodo anterior a lo cargado dice «—» (tarjeta y tabla); el aviso de «desactualizado» solo salta en horario de trabajo y pasadas 2 h (antes: 12 h, y avisaba cada mañana); el TOTAL y el % de incumplidas de la exportación salen de las mismas filas exportadas.
- La guarda contra respuestas vacías ya no puede bloquear la sincronización para siempre (el botón manual la salta). La caché se vacía también con un fallo parcial. Un empate en el top 3 ya no cambia de orden entre llamadas. Al cambiar de filtro la columna ya no desaparece ni pierde el orden. Orden del CSS de las tarjetas.

### Estado
- **Las consultas SQL nuevas no se pudieron ejecutar en el entorno de desarrollo** (sin MySQL): el primer día en producción es la prueba real. Los meses antiguos tardan en aparecer (un mes por vuelta).

---

## [1.9.15] - 2026-11-12

### Changed
- **Modo TV más grande y legible a distancia.** Todos los textos ×1,25 y la unidad base ~9 % mayor; **4 índices** en vez de 5 (la agenda pendiente ya está en su tarjeta); textos de apoyo más cortos; leyendas del gráfico reducidas; **mapa de EPS con las 10 mayores** (con 15 los cuadros chicos no se leían) y el texto de cada cuadro se decide por su alto y ancho; etiquetas de las velas solo en lunes, hoy y el primer día; etiquetas de hora cada 2 h; las tres tarjetas de abajo del mismo ancho.
- **Velas con tres niveles:** verde si llegó a la meta diaria, **ámbar entre el 80 % y el 99 %** («casi llegó») y rojo por debajo del 80 %. Antes, con la meta real, casi todo salía rojo y no distinguía un 95 % de un 40 %.

### Fixed
- **«Citas de hoy» mostraba las tres cifras apiladas en vertical y las barras por hora aplastadas.** Al limpiar CSS huérfano quedó un selector colgante que se tragó la regla de la cuadrícula (error mío, de la limpieza de la v1.9.14).

---

## [1.9.14] - 2026-11-12

### Changed
- **Modo TV rediseñado como terminal de bolsa.** Índices arriba (facturado hoy ▲▼ vs ayer a esta hora, citas atendidas, meta, proyectado, agenda); **línea de lo facturado acumulado hoy** (un punto real por sincronización, el día anterior de fondo y un tramo «≈» hasta ahora, con la punta pulsando); **mapa de calor de EPS** (área = proyectado, color = variación contra su promedio de 3 meses, gris si no hay historial); **velas diarias** del mes (verde/roja contra la meta diaria = presupuesto ÷ días hábiles); citas de hoy y agenda de 7 días; **cinta de EPS** continua con facturado del mes, variación, hoy y agenda; y **reloj de sesión** («Sesión abierta · cierra en 2 h 29 min»).
- **Parpadeo verde/rojo** en las celdas cuando cambia un dato **real**; la estimación «≈» entre lecturas nunca parpadea, y nada por EPS se inventa.
- La cinta de movimientos («+4 citas atendidas») se retira de la pantalla porque informaba poco; los movimientos se siguen guardando.
- Todo el diseño escala por el lado que limite de la ventana (antes las medidas en `rem` no escalaban y un 4K o una ventana pequeña se veían mal).

### Fixed (revisión independiente, antes de subir)
- **Los lunes el «día anterior» podía ser el domingo en 0** (las sincronizaciones de noche y de domingo también guardaban foto): ahora solo se guardan fotos en horario de trabajo, y el día de comparación es el más reciente con datos.
- La vela de **hoy** pintaba la columna entera (la clase de la barra chocaba con la de la columna); la **línea de meta** quedaba ~10 % por encima de donde acaba una barra igual a la meta (se medía sobre otra altura).
- **Sin presupuesto cargado** todo salía verde y «▼ −100 %»: ahora la meta sale «—», no se juzga ningún día y el proyectado no lleva variación. Un día pasado **sin ningún dato** ya no se pinta de rojo.
- La cifra grande del gráfico (estimada) no llevaba «≈»; «vs ayer» sin dato a esa hora no lo decía; las atendidas comparaban contra 0 antes de leer las citas de hoy.
- La cinta mostraba un monto de hoy con flecha de variación; con pocas EPS dejaba huecos. Tres declaraciones CSS inválidas (`-calc(...)`) desplazaban el punto de «ahora» y la etiqueta de meta. El parpadeo reemplazaba el fondo (un cuadro verde del mapa podía parpadear rojo y la celda saltaba de color al terminar): ahora es una sombra interior que se desvanece.
- Si fallaba la consulta de EPS o de velas diarias, toda la pantalla daba 500: ahora solo esa parte queda vacía. Minutos de cierre de sesión con 1 min de más en 18 minutos del día. CSS huérfano eliminado.

### Added
- Tabla `tv_serie`: una foto de las cifras del día en cada sincronización de citas (60 días, sin pacientes). **El gráfico del día empieza vacío y se llena a medida que se sincroniza; la comparación con el día anterior aparece desde la segunda jornada.**
- `GET /api/tv/estado` suma `serie`, `previa`, `vs_previa`, `eps` (15 principales) y `dias_mes`.

---

## [1.9.13] - 2026-11-12

### Fixed
- **Modo TV: «Citas de hoy» decía «Aún no hay citas de hoy sincronizadas» sin explicar por qué.** Tras un despliegue las citas de hoy no se leían hasta el siguiente ciclo (hasta 15 min), y un fallo de esa lectura solo quedaba en el registro del servidor. Ahora: al arrancar el servidor se sincronizan también si las citas de hoy no están leídas; **el resultado de la lectura queda guardado y se ve en Configuración → Diagnóstico → «Citas de hoy (pantalla de TV)»** (con el error si falló); y la pantalla distingue «esperando la primera lectura» de «no se pudieron leer» (con el motivo en Diagnóstico).
- **Modo TV: la cifra de «Facturado hoy» se cortaba** en ventanas más angostas; ahora se ajusta al ancho de su tarjeta, y todo el diseño escala por el lado que limite (16:9) para que una ventana baja o ancha no recorte ni aplaste las barras.

---

## [1.9.12] - 2026-11-12

### Added
- **Modo TV** (`/tv`, botón en el Inicio): una pantalla completa para el televisor o monitor de la oficina, con la meta del mes, lo facturado hoy, las citas de hoy (atendidas, pendientes, incumplidas, con barras por hora y un marcador de «ahora»), la agenda de los próximos 7 días con un foco rotativo y una cinta de movimientos. Usa la misma sesión con la que ya se entra (sin usuario nuevo), fuera del cierre por inactividad. Ver `docs/MODO-TV.md`.
- **«Vivo honesto».** Los datos reales cambian cada 15–30 min (Medifolios no avisa, solo se consulta). Entre lecturas, los contadores avanzan al **ritmo real del día**, con **tope**, marcados «≈» y con el dato real y su hora visibles; se acomodan —también hacia abajo— cuando llega el dato real. Interruptor para apagarlo.
- Estado de los datos siempre visible (en vivo / Medifolios sin sincronizar / sin conexión, conservando la última lectura), **modo tranquilo** con el resumen del día fuera de horario (L–S 6:00–19:59), Wake Lock y desplazamiento de píxeles, y **autorrecarga** al desplegarse una versión nueva.
- `GET /api/tv/estado` (solo agregados, roles de reportes menos ADMISIONES) y tablas `citas_dia` y `tv_movimientos`. La sincronización de citas pide además las citas de **hoy** cumplidas e incumplidas (dos peticiones pequeñas, mismo candado y credencial); si fallan, la agenda **no** se afecta.
- **Movimientos detectados al sincronizar** («+4 citas atendidas», «+$1,8 M facturados», «+7 agendadas»), rotulados con la hora de detección; se suprimen sin lectura previa, con una lectura de otro día o de más de 3 h, y al cambiar de mes.

### Revisión independiente (corregida antes de subir)
- Una respuesta **vacía o incompleta** de cumplidas/incumplidas se guardaba como verdad y la lectura siguiente las contaba como «+N atendidas» falsas: ahora se arrastran las ya vistas (solo crecen en el día).
- La salud de los datos usaba la sincronización más reciente de consumos **o** citas, y las citas (cada 15 min) escondían que los consumos llevaban horas parados: ahora se evalúan por separado y con la cadencia real de la fuente.
- Los movimientos de «agendadas» no tenían límite de antigüedad: tras una caída larga salía un solo «+N»; ahora también se suprimen con una lectura de más de 3 h.
- Las atendidas se estimaban sin marca «≈» y, a primera hora, podían adelantarse mucho: ahora llevan «≈» y el ritmo no se calcula en la primera hora de jornada.
- La marca de «este equipo es una TV» se escribía antes de comprobar el rol y no se borraba al cerrar sesión a propósito.
- Un día sin citas se mostraba como «aún no hay citas sincronizadas»; el «cierre del día» de madrugada mostraba $0; la lectura y sus movimientos se guardan ahora en una sola transacción; el «ok» de la agenda ya no espera a las peticiones de la TV, que tienen su propio enfriamiento de 30 min tras un fallo; `$1000 mil` ahora sale `$1 M`; el Wake Lock concedido tras cerrar la pantalla se libera; «sin conexión» ya no parpadea al arrancar.

### Estado
- **Las consultas SQL nuevas no se pudieron ejecutar en el entorno de desarrollo** (sin MySQL); el primer día en producción es la prueba. La parte agendada sigue siendo un techo (no descuenta la inasistencia ≈ 23 %); el ajuste está propuesto y pendiente de aprobación.

---

## [1.9.11] - 2026-11-12

### Fixed
- **La sesión se cerraba sola a los ~30 minutos de uso.** El servidor rotaba el refresh token en cada renovación (revocaba el usado y creaba uno nuevo) pero **no devolvía el nuevo**: el navegador seguía con el revocado, y en la segunda renovación (a los ~30 min) el servidor lo tomaba por un robo y **cerraba todas las sesiones del usuario**. La inactividad de 15 min lo disimulaba en el uso normal. Ahora `/auth/refresh` devuelve el `refreshToken` nuevo, el navegador lo guarda y la expiración se desliza (cada renovación emite otro de 7 días).
- **La caducidad del refresh token nunca se aplicaba.** Las fechas llegan de la base como texto y se comparaban en JavaScript, donde `texto < Date` es siempre falso. Ahora «vencido» y «revocado hace menos de 10 s» se calculan en SQL.
- **Dos renovaciones simultáneas con el mismo token** podían bifurcar la sesión en dos cadenas válidas; ahora la revocación es atómica y solo una emite token. Dentro de los 10 s siguientes, la perdedora falla sin cerrar las demás sesiones; pasado ese margen, un token revocado que reaparece sigue siendo un robo y revoca todo.
- Una renovación en vuelo ya no «resucita» una sesión cerrada (dejaba un refresh token vivo tras cerrar sesión).

### Added
- **«Mantener sesión en este equipo»** en el inicio de sesión: guarda la sesión en `localStorage` (opt-in) para que un PC que se reinicia —p. ej. el de la pantalla de la oficina— vuelva a entrar solo. Las pestañas se mantienen sincronizadas.

### Notas
- Límites conocidos (en `docs/API-AUTH.md`): una pestaña duplicada sin «mantener sesión» comparte el token y se cierra en su primera renovación después de la original; si una respuesta de renovación se pierde en la red, la siguiente se lee como robo; no hay tope absoluto de vida de la sesión.

---

## [1.9.10] - 2026-11-11

### Added
- **Proyección por agenda: backend real, y la proyección queda ENCENDIDA.** Reportes ya muestra *Atendido + Agendado = Proyectado* siguiendo todos los filtros (mes, semana, día, rango, día de la semana, entidad), por EPS y en total. Se sincronizan de Medifolios las citas **pendientes** (estado P, origen agenda, de hoy a fin del mes siguiente) con la **misma credencial y el mismo candado** que los consumos: nunca corren a la vez. Cada 15 min en horario de trabajo (lunes a sábado, 6:00–19:59, hora de Colombia) y al final de cada sincronización de consumos.
- **Valoración de cada cita:** mediana de lo facturado por *visita* de su grupo de capacidad a su EPS en los últimos 90 días (respaldos: EPS×grupo con ≥3 casos → grupo → *sin precio*). Una cita sin precio se cuenta y se avisa; nunca suma $0. No se guardan datos de pacientes.
- `GET /api/reportes/agenda` y tablas `citas_agendadas`, `agenda_sync`, `convenios_eps`, `agenda_backtest`.
- **Configuración → Fuentes:** casilla *Agenda de citas* en el conector REST.
- **Configuración → Diagnóstico → Proyección por agenda:** última sincronización, **permisos de la API** (01010202 citas; 01041504 convenios, opcional) con el mensaje de Medifolios si falta uno, citas cargadas, hasta qué fecha llega la agenda, **convenios sin EPS vinculada**, **citas sin precio**, botón *Sincronizar citas ahora* y **backtest** («Evaluar precisión del mes pasado»: valora las citas del último mes cerrado con el historial anterior y compara por EPS contra lo realmente facturado).
- Los errores HTTP del conector REST ahora incluyen el mensaje que devuelve la API (p. ej. el 403 con el permiso que falta).

### Changed
- La sincronización de citas se reintenta como mucho cada 30 min tras un fallo (el botón del Diagnóstico lo salta); con el candado ocupado, el botón y el backtest responden 409 en vez de fingir que arrancaron ni borrar el último resultado.
- `VITE_PROYECCION_AGENDA` pasa a **encendida por omisión** (se apaga compilando con `false`). Si la agenda no está activada, no se ha sincronizado o falló, la pantalla lo avisa.

### Fixed
- Hallazgos de la revisión independiente, todos corregidos con prueba: el cron de la agenda se cancelaba solo al programar los consumos con cualquier frecuencia distinta de «manual»; la agenda y los consumos caían en el mismo minuto y la primera en registrarse ganaba siempre el candado (ahora la agenda corre en los minutos 7, 22, 37 y 52); promesas sin captura que podían terminar el proceso; un backtest podía quedar «corriendo» para siempre; un campo anidado mal mapeado guardaba un JSON como nombre y congelaba la agenda (nombres recortados al ancho de columna y fallo explícito); un fallo del *login* con 403 se mostraba como «sin permiso 01010202»; un catálogo de convenios duplicado o vacío rompía o vaciaba el anterior; fechas con zona horaria (`Z`, `-05:00`) se leían sin convertir; una hora imposible se movía a las 00:00; con la agenda desactivada se seguían sirviendo las citas viejas.
- `flushReportesCache` no borraba **nada** cuando había una fuente activa marcada (las claves llevan el prefijo `f:<id>:`): tras una sincronización los reportes seguían mostrando datos cacheados.

### Estado
- **Primera corrida en producción (10-nov-2026):** permisos 01010202 y 01041504 correctos; 1.011 citas pendientes cargadas hasta el 29-dic en 7 s; 1.005 con precio (las 6 sin precio son insumos «AGUJA MONOPOLAR»); 0 convenios sin EPS. Backtest de octubre: **cobertura ≈ 90 %** (por EPS de 71 % a 119 %). Antes de subir se verificó con 154 pruebas, el código de producción contra un Medifolios simulado y el navegador con API simulada.
- **Limitación principal:** la parte agendada **no descuenta la inasistencia (≈ 23 % de las citas quedan incumplidas)**, así que hoy es un techo y no una cifra esperada. El ajuste (mostrar *Agendado* y *Esperado*) está propuesto y pendiente de aprobación. Las citas de hoy cuya hora ya pasó y siguen «pendientes» también cuentan hasta que Medifolios las marque.
- Ventana conocida: una cita atendida desde la última sincronización puede contarse como agendada hasta 15 min. Ver `docs/PROYECCION-AGENDA.md`.

---

## [1.9.9] - 2026-11-10

### Added
- **Proyección por agenda — parte visual, desplegada APAGADA.** Lo atendido más lo agendado (citas pendientes de Medifolios) por mes, semana o día según el filtro aplicado: ficha de Facturación con *Atendido + Agendado = Proyectado*, cumplimiento «con lo agendado», columnas *Agendado*, *Proyectado* y *vs prom. 3 meses* en la tabla por EPS, lo agendado apilado en trama en los gráficos semanal y diario, y «Atendido + agendado» junto a «Por ritmo» en el Inicio. Ver `docs/PROYECCION-AGENDA.md`.
- **No hay topes ni calificaciones que cargar.** El personal administrativo decide; el dashboard solo da la información. «vs prom. 3 meses» compara cada EPS con su propio promedio de los últimos 3 meses cerrados, con colores neutros, sin definir qué es «pasarse».
- Interruptor de compilación `VITE_PROYECCION_AGENDA` (apagado por omisión; ver `docs/ENV.md`).

### Estado
- **El backend NO existe todavía** (`GET /api/reportes/agenda`, sincronización de citas, valoración): el cliente consume un contrato definido en `frontend/src/api/reportes.ts`. Por eso se despliega **apagado**: en producción no cambia nada ni se hace una sola petición a `/agenda`. Verificado comparando el HTML real de seis pantallas contra el último commit desplegado.
- La precisión de la valoración **no se conoce todavía**: depende de una prueba retrospectiva con datos reales (fase 1).

### Fixed
- La tabla *Facturación por Entidad* recortaba a 10 filas **antes** de ordenar: ordenar por una columna daba las 10 primeras por facturación reordenadas, no el top 10 real. Ahora ordena todo y recorta después.
- Un orden por una columna que desaparece al cambiar de filtro dejaba la tabla sin orden ni flecha; ahora vuelve a «Valor Bruto».
- En «Facturado por día», el realce del mejor día se decidía contra el máximo de la comparación; ahora solo contra lo facturado.

---

## [1.9.8] - 2026-11-09

### Added
- **Sincronización incremental.** En lugar de bajar todo el histórico en cada vuelta (200 filas por página, el máximo de la API: unos 25 minutos con varios años cargados), el conector puede pedir solo desde el inicio de una ventana y reemplazar **solo** las atenciones de esas fechas. Por omisión la ventana son dos meses (el actual y el anterior), porque un consumo puede corregirse hasta que se cierra el mes. Se activa por conector en el formulario (*Sincronización incremental*, *Meses a refrescar*, *Parámetro de fecha de inicio*).
- **Sincronización completa nocturna** (3 a. m., hora de Colombia) para los conectores incrementales, que corrige lo que la ventana no ve: un consumo anulado, borrado o con la fecha cambiada a una anterior. También hay un botón **Completa** en la tarjeta, y `POST /api/connectors/:id/sync?modo=completa`.
- Un conector **sin datos** siempre hace completa, aunque se pida incremental: una incremental sobre un conector vacío cargaría solo dos meses y dejaría el resto del histórico sin traer, sin ningún aviso.

### Corrección a lo dicho en 1.9.7
- Se afirmó que la incremental «exige antes cambiar el `hash_fila`». **No es cierto:** el hash incluye la fecha de la fila, así que las filas de la ventana y las anteriores nunca pueden tener el mismo hash. Basta con filtrar las filas entrantes a la ventana, que es lo que hace el mapeador (`fechaEnVentana`); una fila anterior a la ventana se descarta aunque la API la devuelva, porque ya existe en la base y volver a insertarla chocaría con `atenciones_hash_fila_key`. Sin cambios de esquema ni de hash.

---

## [1.9.7] - 2026-11-09

### Fixed
- **La sincronización de Medifolios fallaba casi siempre.** Del historial salían tres síntomas con una sola causa: `HTTP 401 Unauthorized` a los pocos segundos, `Duplicate entry '…' for key 'atenciones_hash_fila_key'` tras ~25 minutos, y decenas de filas `EN PROCESO` con 0 filas. Nada impedía que una misma fuente se sincronizara varias veces a la vez: cada proceso del servidor programa el mismo cron y lanza además un «catch-up» al arrancar, así que a la hora en punto salían varias sincronizaciones simultáneas (hasta cuatro a las 2:00 p. m.). Se pisaban el token entre ellas, o dos terminaban a la vez e insertaban las mismas filas.
- Ahora `runSync` toma un **candado de MySQL por conector** (`GET_LOCK`) visible para todos los procesos. Se suelta solo si el proceso muere —no hay marca que caduque ni que se quede colgada— y una conexión dedicada lo sostiene con un latido cada 60 s mientras dura la descarga. Quien no lo obtiene se omite sin registrar un fallo.
- Las sincronizaciones que quedaron `EN PROCESO` por un reinicio o despliegue a mitad de la descarga se cierran como *Interrumpida* en la siguiente ronda, en lugar de acumularse para siempre y hacer que la tarjeta parezca estar sincronizando.

### Added
- `docs/MEDIFOLIOS.md`: guía para leer el historial de sincronizaciones (qué significa cada error), y la explicación de por qué una sincronización completa tarda ~25 minutos.

---

## [1.9.6] - 2026-11-09

### Added
- **Filtro por Año en Reportes**, como pestaña propia junto a Mes y Rango. Ofrece todos los años que tengan datos cargados —al subir histórico de años anteriores aparecen solos—, y al elegir uno las tarjetas suman el año completo y los gráficos pasan a **meses completos**: «Cumplimiento mensual» dibuja siempre de enero a diciembre, y los meses que aún no llegan (en el año en curso) quedan vacíos en lugar de comprimir el gráfico. El año en curso se mide **a la fecha** (de enero a hoy); un año pasado, de enero a diciembre.
- **Comparar año contra año.** El año en curso se compara con el mismo tramo del año anterior; un año pasado, completo contra completo. La casilla solo aparece si el año anterior tiene datos. El gráfico mensual dibuja los doce meses de cada año uno junto al otro.
- **`GET /api/reportes/tendencia?anio=YYYY`.** Devuelve los meses de un año concreto con su facturación y presupuesto. El parámetro `meses` solo daba «los N más recientes» (máximo 36), así que con varios años de histórico un año antiguo no se podía ver.

### Changed
- Se retiró el atajo **Año** del modo Rango, sustituido por la pestaña propia. En Rango quedan Hoy, Ayer, Esta semana y Sem. pasada.
- «Meses en Meta» se mide sobre los meses con actividad: contarlo contra meses futuros ya presupuestados habría hecho imposible llegar al 100 % en el año en curso.

### Fixed
- Con **Rango → Año** el gráfico mostraba «Cumplimiento diario» y las tarjetas solo el mes de noviembre, no el año: el atajo dejaba marcado el botón pero el modo anual dependía de un estado que no siempre se activaba. Ahora el año es un modo explícito.

---

## [1.9.5] - 2026-11-05

### Added
- **La primera ficha de Reportes muestra el periodo comparado.** *Facturación Bruta* presenta la cifra del periodo, la del comparado y el **% de crecimiento**, en lugar del «Faltó: X / Meta», que no aportaba (el % de cumplimiento ya lo da la tarjeta contigo). La ficha sigue al periodo elegido: un mes contra un mes, o con el atajo **Año**, lo que va del año contra el mismo tramo del año anterior (1 ene → mismo día), no contra el año completo, que daría un crecimiento negativo falso. El 29 de febrero se recorta al último día de febrero.
- **«Comparar» también en modo Año.** Cubre las tarjetas, el comparativo de totales, las tablas y «Facturado por día». El gráfico de cumplimiento mensual queda sin comparar.

### Changed
- **El selector de mes ofrece solo el año en curso** (si ese año aún no tiene datos, el último con datos). Los meses de años anteriores siguen disponibles como destino de la comparación y en modo Rango.
- **Tarjetas más modernas.** Se eliminó la franja de color del borde izquierdo de las tarjetas (de Reportes y de las mini-tarjetas de Mix Pagador). El color no se pierde: pasa a teñir el icono, que va en un recuadro suave. Bordes casi imperceptibles con sombra difusa, cifras tabulares, y la variación pasa de texto suelto a píldora (verde, roja, o gris sin flecha cuando no hubo cambio). Los gráficos y el comparativo comparten el mismo radio y sombra.

---

## [1.9.4] - 2026-11-05

### Fixed
- **Con una sola fuente marcada, los reportes sumaban las dos y las cifras salían al doble.** Octubre 2026 pasó de $345,8 M a $696,2 M sin que Medifolios sincronizara de nuevo: la base no cambió, lo que falló fue el filtro por fuente. Tres defectos en cómo se conocía la fuente activa, que daban la misma cifra equivocada sin avisar:
  1. **Se leía una sola vez, al arrancar**, y vive en la memoria de cada proceso. Passenger puede tener varios, y el clic en «Usar como fuente» solo actualizaba el que atendía la petición; los demás seguían con el valor viejo.
  2. **Un fallo de lectura se convertía en «no filtrar».** El `catch` dejaba el valor en `null`, que significa «no hay fuente marcada, suma todo». Un hipo de la base al arrancar bastaba para duplicar las cifras de ese proceso hasta el siguiente reinicio.
  3. **Se servían peticiones antes de leerla.** El puerto se abre primero (lo exige el watchdog de Hostinger), así que durante la conexión a la base las consultas corrían sin filtro; el comentario de `index.ts` decía lo contrario.

  Ahora cada petición a `/api/` asegura una lectura de **máximo 5 s** (con una sola consulta compartida entre peticiones simultáneas), un cambio hecho en otro proceso llega solo, y ante un fallo **se conserva el último valor bueno**. Si nunca se ha podido leer, el servidor responde **503** en vez de dar cifras duplicadas, y `sqlFiltroFuente` lanza si se llama sin haberla leído. La única excepción tratada como «sin fuente» es que la columna aún no exista.

---

## [1.9.1] - 2026-11-05

### Added
- **Con «Comparar» activo, los gráficos de Reportes muestran los dos periodos.** «Facturado por día» y «Cumplimiento semanal» dibujan una segunda barra con el mes comparado (lunes con lunes; semana 1 con semana 1), y aparece un bloque **«Comparativo de totales»** con facturación, atenciones y ticket de cada mes en cifras absolutas, su variación, y el desglose por tipo de pagador en gráfico y tabla. Antes la comparación solo llegaba a las tarjetas y a las dos tablas.

### Changed
- El rótulo de tipo de pagador (`tipoLabel`) pasó a un módulo compartido para que Reportes y el comparativo no lo definan por separado.

---

## [1.9.0] - 2026-11-05

### Added
- **Medifolios como fuente del dashboard.** El conector REST admite ahora lo que la API de Medifolios exige y antes no soportaba: autenticación por **login** con renovación automática del token, token **como parámetro de la URL** (no solo cabecera), **paginación** completa y **rutas con punto** en la correspondencia de campos (`eps.nomEps`, `medico.nomMedico`), para respuestas con objetos anidados. Documentado en `docs/MEDIFOLIOS.md`, incluida la razón por la que se usa `/consumos/buscar` y no `/facturacion/buscar`: este último devuelve facturas, no procedimientos, y dejaría el 100 % de las filas sin clasificar.
- **Fuente activa del dashboard** (`conectores.es_fuente_activa`). Con dos orígenes cargados, el dashboard muestra **uno solo**. Es distinto de `activo` —que decide si el conector *se sincroniza*— para poder cargar Medifolios en segundo plano y compararlo en Diagnóstico antes de que sustituya al Sheet. Sin ninguna marcada, los reportes suman todas y la pantalla lo avisa.
- **El selector de mes de Reportes ofrece todos los meses con datos**, no los seis anteriores a hoy. La lista venía del calendario del navegador: ofrecía meses vacíos y escondía el histórico. Ahora sale de `GET /api/reportes/meses-disponibles`, que además respeta la fuente activa.
- **Comparación entre meses en Reportes**, pensada para el caso interanual (Enero 2026 contra Enero 2025, que es el que propone por omisión). Las cuatro tarjetas muestran la variación, y las tablas de entidades y de servicios ganan una columna con la cifra del mes comparado y su variación. La comparación es mes completo contra mes completo: no arrastra el filtro de día ni el de entidad.

### Fixed
- **La pantalla de Fuentes no reflejaba qué fuente alimenta el dashboard.** `mapConector` construye el objeto campo a campo y nunca copió `es_fuente_activa`; la consulta sí la traía y `publicView` hace spread, así que el dato se perdía justo en medio. El efecto: marcar una fuente **sí** la guardaba en la base de datos, pero `GET /api/connectors` no la devolvía, de modo que la etiqueta no aparecía, el botón no desaparecía y el aviso de «ninguna marcada» seguía ahí. El compilador no lo detectó porque el mapeador termina en un `as unknown as Conector`; el mapeo puro se separó a `conectores.map.ts` y quedó cubierto por pruebas.
- **`m20_marcar_fuente_activa_inicial` no podía funcionar.** Su guardia usaba `(SELECT * FROM conectores) x` contra el error 1093 de MySQL, truco que MySQL 5.7+ anula fusionando la subconsulta. Fallaba en cada arranque, se registraba solo como aviso, y por eso ninguna fuente quedó marcada automáticamente — justo lo que debía evitar que el dashboard cambiara de cifras al desplegar. Sustituido por una subconsulta con agregado, que no se puede fusionar.
- **«Usar como fuente» no mostraba sus errores.** Era un `void mutateAsync()` sin `catch`: un 404 o un 500 giraban el botón y no decían nada. Ahora el fallo sale en la tarjeta con su código HTTP y el mensaje del servidor, que es lo que distingue «backend sin desplegar» de «columna ausente».

### Changed
- La fuente activa se distingue a simple vista: borde azul y cabecera tintada; las demás, atenuadas y con la línea *No alimenta el dashboard*. `activo` y `es_fuente_activa` llevan estilos distintos a propósito — una fuente que sincroniza bien no debe parecer apagada.
- `jest` puede ahora importar módulos de `src/`: el mapeo puro quedó en un módulo sin acceso a base de datos, así que se prueba sin levantar el pool.

---

## [1.8.14] - 2026-09-04

### Fixed
- **"Sin Entidad" preguntaba siempre por el mes calendario de hoy, sin selector.** Al validar el cargue de agosto en septiembre, la pantalla decía "Todo está bien clasificado" — un falso negativo, porque en realidad estaba consultando septiembre, no agosto. Una entidad real sin reconocer (**CENTRO DE DIAGNOSTICO Y TRATAMIENTO CENDIATRA SOCIEDAD POR ACCIONES SIMPLIFICADA**) quedaba invisible: no había forma de verla, crearla ni vincularla, y el total de agosto no cuadraba sin ninguna señal de por qué.
- El aviso del ítem "Sin Entidad" en el menú lateral tenía el mismo problema: solo miraba el mes de hoy, así que un cargue mal clasificado del mes anterior no encendía ninguna alerta.

### Added
- Selector de mes/año en Configuración → Sin Entidad (mismo componente que ya usan Capacidad y Cap. Instalada), para poder revisar cualquier período, no solo el actual.
- El endpoint `GET /api/diagnostico/sin-entidad` ahora acepta `start_date`/`end_date` opcionales — mismo patrón que el resto de endpoints de reportes — y el aviso del menú lateral los usa para vigilar una ventana de 2 meses (actual + anterior) en vez de solo hoy.

---

## [1.8.13] - 2026-08-06

### Fixed
- **Ninguna atención podía etiquetarse como "pediatría", en ningún reporte.** El grupo de capacidad "Consulta Neurología Pediátrica" existía en pantalla pero era inalcanzable: comparaba `servicios.nombre LIKE '%PEDIATRI%'`, y el catálogo de servicios no tenía ninguna entrada con ese nombre — solo `CONSULTA PRIMERA VEZ NEUROLOGIA` y `CONSULTA DE CONTROL NEUROLOGIA`, genéricas. Detectado al revisar por qué las consultas del Dr. Santiago Cruz (neurólogo pediatra) no aparecían bajo ningún filtro de pediatría.
- La especialidad de un profesional (`profesionales.especialidad`) solo admitía `NEUROLOGIA`, `FISIATRIA` u `OTRO` — no había forma de marcar a alguien como pediatra, así que sus consultas genéricas (`CONSULTA PRIMERA VEZ` / `CONSULTA DE CONTROL`, sin la especialidad en el texto) nunca se podían "subir" al servicio correcto, aunque el mecanismo para Neurología/Fisiatría ya existía.

### Added
- **Neurología Pediátrica** como especialidad asignable en Configuración → Profesionales, y dos servicios nuevos en el catálogo (`CONSULTA PRIMERA VEZ NEUROLOGIA PEDIATRICA`, `CONSULTA DE CONTROL NEUROLOGIA PEDIATRICA`). Con la especialidad asignada, las consultas genéricas de ese profesional se reclasifican solas — en la próxima sincronización, o de inmediato con el botón **Reclasificar**.

### Fixed (hallado durante la prueba, no corregido — fuera de alcance de este cambio)
- **`CONSULTA DE CONTROL NEUROLOGIA` se clasifica hoy como `CONSULTA PRIMERA VEZ NEUROLOGIA`** (y lo mismo para Fisiatría): el catch-all `NEUROLOG` de la entrada "primera vez" se revisa antes que "control neurología" en el orden del catálogo, así que cualquier texto con "neurolog" cae ahí primero. Es un defecto preexistente, independiente de este cambio — los dos servicios pediátricos nuevos se ordenaron a propósito para no repetirlo. No se corrigió el adulto porque cambiaría la clasificación de atenciones ya existentes en producción.

---

## [1.8.9] - 2026-08-05

### Fixed
- **Las tarjetas de Reportes no se actualizaban tras sincronizar** aunque los valores ya estuvieran en la base. Tres causas se sumaban: `useTriggerSync` no invalidaba ninguna consulta de reportes; con `refetchOnWindowFocus: false` y un temporizador de 10 minutos independiente por consulta, los paneles se refrescaban de forma dispar; y el botón ↺ solo refrescaba 4 de las 6 consultas de la página, omitiendo «Mix por Servicio» y la tendencia. Ahora existe `invalidarReportes()` con la lista completa de claves, y la sincronización la llama al completarse.
- **El caché de reportes en el servidor no se vaciaba nunca.** `reportes.controller.ts` no tenía una sola llamada a `flushReportesCache()` y el TTL era de 30 a 60 minutos, así que un cambio de presupuesto o de clasificación podía tardar media hora en verse. TTL reducido a 60 s y vaciado explícito en los 8 puntos que modifican datos.
- **Capacidad y «Mix por Servicio» daban cifras distintas del mismo servicio sin explicar por qué.** En Potenciales Evocados, junio: la pantalla mostraba 56 y el área reportaba 151 — visitas contra estudios, unas 2,7 modalidades por cita. Ninguna de las dos era un error, pero Capacidad mostraba una sola cifra rotulada «sesiones» sin decir cuál. Ahora cada grupo declara su **base de conteo**, la tarjeta rotula el sustantivo («151 estudios») y muestra la otra cifra debajo.
- **Un registro sin identificación de paciente colapsaba el día entero en una visita.** La llave de sesión era `CONCAT(fecha,'|',COALESCE(nombre,''),'|',COALESCE(documento,''))`, que para todas las filas anónimas de un día se reducía a `'2026-06-03||'`. Con una fuente sin columna de paciente —hay una con 0 % de cobertura— la ocupación de sus grupos quedaba reducida al número de días distintos del mes, en silencio. Sin identificación ya no se deduplica, y `sinPaciente` reporta cuántas filas están así.
- El grupo «Ecografía como Guía» no podía recibir nada: el catálogo de servicios tiene una entrada llamada `ECOGRAFIA` a secas, que no encajaba en `ECOGRAFIA%GUIA%` ni en `ECOGRAFIA%PROCEDIMIENTO%`.
- **Las rayas y las elipsis desaparecían de todos los PDF.** `toPdfSafe` borra lo que queda fuera de Latin-1 y no tenía regla para `—`, `–` ni `…`, así que la etiqueta de un rango salía como «Enero 2026 Agosto 2026», dos fechas pegadas sin separador. El pie decía «Pagina» sin tilde.
- El diálogo de exportación decía «secciónes»; el plural de «sección» no lleva tilde.

### Added
- **Filtro por rango de meses en Capacidad**, con la tabla «Utilización mes a mes» en pantalla y en el archivo exportado. Resuelto en una sola consulta agrupando por (año, mes, grupo) en vez de repetir la consulta mensual N veces; tope de 36 meses.
- **Base de conteo configurable por grupo** en Configuración → Cap. Instalada, columna «Se compara contra». Por omisión Potenciales Evocados se mide en estudios y el resto en visitas.
- `GET /api/capacidad/grupos` — catálogo de grupos y su base por omisión, para que la pantalla de configuración deje de llevar su propia copia de la lista.
- `GET /api/capacidad/utilizacion/rango` — una fila por grupo y mes.
- Las respuestas de utilización devuelven ahora `pacientes`, `estudios`, `base` y `sinPaciente` además de `sesiones`.

### Changed
- Las reglas de capacidad —los doce grupos, los patrones que clasifican cada servicio y la base de cada grupo— viven en `backend/src/config/capacidad-grupos.ts`. Estaban duplicadas como SQL crudo en las dos consultas del repositorio y una tercera vez, sin las bases, en la pantalla de configuración.
- La llave canónica de paciente se movió a `repositories/paciente-key.ts` y la comparten Pacientes y Capacidad. Si las dos pantallas discrepan sobre qué cuenta como una persona, sus cifras no se pueden conciliar.
- El exportable de Capacidad pasó a orientación horizontal: son nueve columnas.
- El runner de migraciones acepta `columna: { tabla, columna }` y consulta `information_schema` en vez de confiar en `ADD COLUMN IF NOT EXISTS`, que es sintaxis de MariaDB y MySQL 8 rechaza en silencio.

---

## [1.8.7] - 2026-08-03

### Fixed
- **Un conector REST sincronizaba en verde e insertaba cero filas.** La escritura a `atenciones` estaba condicionada a `tipo === 'GOOGLE_SHEETS'`, así que cualquier fuente REST se creaba, probaba conexión, reportaba filas leídas y no guardaba nada — sin un solo error a la vista. El mapeador siempre fue agnóstico del origen; simplemente no se le llamaba.
- La sincronización informaba como «filas nuevas» las filas **leídas**, no las escritas.
- Cuando el mapeador no reconoce ninguna columna se rendía en silencio y la sincronización quedaba «Completada» con cero filas, indistinguible de un período sin actividad. Ahora falla con las columnas recibidas en el mensaje.
- «Probar conexión» comprobaba solo la URL base: daba verde aunque el endpoint no existiera o no autorizara. Ahora prueba la ruta real que usará la sincronización.

### Added
- **Ruta del endpoint** y parámetros de consulta en los conectores REST. Antes solo se podía pedir la URL base tal cual, lo que hacía imposible apuntar a un recurso concreto.
- **Autenticación por cabecera propia** (`Token en cabecera propia`), para las APIs que no usan `Authorization` — como Medifolios, que autentica con `X-Auth-Token`.
- **Correspondencia de campos** configurable. El mapeador detecta columnas con expresiones pensadas para hojas en español y falla con nombres como `valor_total` (`\b` no coincide antes de `_`) o `nombreConvenio`; sin traducirlos, el valor bruto entraría en cero.
- Ruta al listado dentro del JSON (`dataPath`) y tiempo máximo de espera configurable.

### Security
- **`GET /api/connectors` devolvía el `config` íntegro** —con la clave privada de Google y los tokens— a cualquier sesión de administrador. Ahora se enmascaran credenciales y cabeceras sensibles. Al editar, el valor enmascarado se repone en el servidor para que guardar un cambio de nombre no borre el token.
- Las credenciales **siguen guardándose sin cifrar** en la base de datos; el enmascaramiento cubre la API, no un volcado.

---

## [1.8.6] - 2026-08-03

### Added
- **Centro de ayuda contextual dentro de la aplicación.** Botón **?** en el encabezado de Dashboard, Reportes, Pacientes, Honorarios, Capacidad, Auditoría y Configuración: abre un panel lateral con la ayuda de esa pantalla. En Configuración el artículo se elige según la pestaña activa.
  - **Buscador global** dentro del panel: abre en el artículo de la pantalla, pero busca en todos. Ignora las tildes, porque «liquidacion» y «facturacion» se teclean sin ellas a diario.
  - **Filtrado por módulo**: quien no tiene el módulo `honorarios` no ve ese artículo, ni en la lista ni en los resultados. El recorte se aplica antes de construir el índice.
  - 15 artículos cortos que fusionan los dos manuales anteriores. El detalle a fondo va en bloques desplegables, cerrados por defecto.
  - Todo en diferido: el panel, el contenido y `marked` van en chunks aparte. El paquete principal crece 1,7 kB pese a tener el botón en ocho páginas.

### Changed
- **Los artículos de ayuda son ahora la única fuente de la documentación de usuario.** Los manuales en PDF se generan a partir de ellos (`scripts/md-a-pdf.py --manual breve|completo`), así que por construcción no pueden contradecir a la aplicación. Los mismos bloques desplegables producen los dos niveles: el manual breve los omite y el completo los expande.
- `docs/MANUAL_USUARIO.md` y `docs/Manual_Neurofic_Dashboard_v2_2.md` dejan de editarse a mano y quedan como punteros a `frontend/src/help/content/`. Mantener el mismo texto en dos sitios era la causa de que el manual declarara «Versión 1.6 · Mayo 2026» tres versiones más tarde.
- La regla de acceso por módulos estaba implementada dos veces con formas distintas (`App.tsx` y `Sidebar.tsx`); se unifica en `lib/permisos.ts`, que ahora comparten esos dos y la ayuda.

### Fixed
- **`.modal-close` no existía en el CSS** pese a usarse en todos los modales: el botón de cerrar se pintaba con el estilo por defecto del navegador, como un recuadro con borde. Afectaba al diálogo de exportación, al de cambio de contraseña y a los de Honorarios.

---

## [1.8.0] - 2026-08-02

### Added
- **Analítica de pacientes** (nueva página `/pacientes`, módulo `pacientes`): pacientes únicos, nuevos vs. recurrentes, distribución de frecuencia de visitas, retención mes a mes, y pacientes por tipo de pagador y por servicio. Endpoint `GET /api/reportes/pacientes`.
  - **Barra de cobertura siempre visible**: la base solo guarda `paciente_nombre` y `paciente_documento`, ambos opcionales, así que la página informa qué porcentaje de los registros trae identificación —y el desglose por fuente— antes de mostrar ninguna cifra. Todo se calcula únicamente sobre esos registros.
  - Los conteos por pagador y por servicio **no suman** el total de pacientes únicos (una persona atendida por dos pagadores cuenta en ambos); se advierte en pantalla y en el archivo exportado, y se representan como tabla y no como torta.
  - No hay demografía poblacional: el sistema no almacena edad, sexo, ciudad ni régimen. La página lo dice explícitamente para que nadie la busque.
- **Exportación del detalle de atenciones** (`GET /api/reportes/detalle-atenciones`): una fila por atención del período —fecha, paciente, documento, entidad, profesional, servicio y valor—, disponible con el botón **Detalle** en Reportes. Es lo que los manuales ya prometían y no existía.
- **Exportación de reportes a PDF, Excel y CSV** en Dashboard, Reportes, Honorarios, Capacidad Instalada y Auditoría. Botón "Exportar" en el encabezado de cada página.
- **Diálogo de exportación** con casilla por sección y por columna (todo marcado por defecto), resumen de filas a exportar y elección de orientación para el PDF.
- **Presets de exportación**: `Todo`, `Vista médicos (sin valores)` — oculta de un clic toda columna monetaria para quienes solo necesitan cantidades —, `Solo tablas` y `Resumen ejecutivo`.
- **PDF con marca**: banda azul con el logosímbolo Neurofic, título, período, filtros aplicados, tarjetas de indicadores, tablas con cebreado y fila de totales, gráficas incrustadas y pie con fecha de generación y numeración de páginas.
- **Excel analizable**: una hoja por sección más una portada con el período y los filtros; encabezado fijo y con autofiltro, anchos de columna, y valores guardados como número o fecha reales con formato COP — se pueden sumar y usar en tablas dinámicas.
- **Honorarios** exporta dos pivotes paralelos por categoría: uno de montos y otro de cantidades. El preset "Vista médicos" descarta el primero y deja exactamente el que le sirve al profesional.
- **Auditoría** descarga todos los eventos del filtro activo (no solo la página visible) paginando de a 200 en peticiones secuenciales, con tope de 2.000 registros indicado en el archivo.

### Security
- La exportación **respeta los permisos de rol**: los roles sin acceso a información financiera (ADMISIONES) reciben siempre la versión sin valores. La restricción se aplica en el generador, no solo en la interfaz, y también **sustituye las gráficas por su tabla equivalente** — recharts dibuja las cifras en pesos dentro del SVG, así que incrustar la imagen habría filtrado los montos.
- Las celdas de CSV que empiezan por `=`, `+`, `-` o `@` se neutralizan para evitar la ejecución de fórmulas al abrir el archivo en Excel.

### Changed
- Las librerías de generación (jsPDF, ExcelJS) se cargan bajo demanda al pulsar Exportar; el bundle inicial crece solo ~35 kB en lugar de ~400 kB.
- `ChartMixPagador` exporta `aggregateMix` para que el detalle del PDF reutilice la misma agregación que dibuja el donut, en vez de reimplementarla.
- La contribución por médico se consulta desde la página de Honorarios y no al desplegar la sección, para que la exportación no dependa de que el usuario la haya abierto antes.

### Fixed
- **Migración a `dashboard.neurofic.com`**: el pie de los PDFs (tanto los nuevos como el comprobante de honorarios) seguía imprimiendo el dominio anterior, y el manual daba la URL vieja. El despliegue ya no fija el directorio a un dominio concreto: busca el checkout real y se puede forzar con el secreto `APP_DIR`; antes, mover el sitio habría dejado el despliegue actualizando en silencio la ubicación abandonada.
- `descargarPDF` no insertaba el enlace en el DOM antes de pulsarlo; algunas versiones de Firefox no disparaban la descarga. La utilidad compartida `saveBlob` lo corrige.
- **Las migraciones de índice nunca se aplicaban en MySQL**: `CREATE INDEX IF NOT EXISTS` es sintaxis de MariaDB y MySQL 8 la rechaza con error de sintaxis, así que `m07` fallaba en cada arranque —incluso la primera vez— y el índice sobre `atenciones(servicio_id)` no llegaba a crearse. El runner ahora consulta `information_schema` y emite el `CREATE` sin la cláusula, que ambos motores aceptan.
- Los manuales afirmaban que los reportes ya se podían exportar y que la tabla de detalle era descargable. Ahora es cierto; la documentación se reescribió para describir el diálogo real.

### Security
- **Admisiones podía saltarse el candado de período.** `enforceAdmisionesPeriod` solo reescribía `mes_idx`/`anio`, pero `buildDateWhere` prefiere `start_date`/`end_date` y descarta el mes cuando ambas fechas vienen: bastaba `?start_date=2020-01-01&end_date=2030-12-31` para obtener el histórico completo. Ahora el guardia anula también el rango, en los seis endpoints afectados. En `/detalle-atenciones` esto habría expuesto nombres y documentos de paciente de todos los tiempos.

### Deployment
- El despliegue automático por GitHub Actions queda **desactivado**: el servidor se actualiza por la integración con Git de Hostinger, y el flujo solo fallaba en el paso de SSH generando una notificación de error por commit. Se conserva como ejecución manual (`workflow_dispatch`) con instrucciones para reactivarlo.
- Nuevo flujo `version.yml` que asume lo que sí hacía falta del anterior y no necesita secretos: sube la versión de parche y valida que ambos proyectos compilen. Además **verifica que `backend/dist` corresponda al código fuente** — está versionado porque Hostinger no compila, y olvidar regenerarlo deja al servidor ejecutando la versión anterior sin ningún síntoma visible.

### Migrations
- `m16`: concede el módulo `pacientes` a los usuarios que ya tenían `reportes`. Sin esto, `hasModuleAccess` falla cerrado y todo usuario con lista de módulos explícita perdería la página nueva hasta que un administrador se la marcara una por una. La condición `NOT LIKE '%"pacientes"%'` es obligatoria: el runner reejecuta la lista completa en cada arranque y sin ella cada reinicio añadiría otra copia hasta desbordar la columna.

---

## [1.7.1] - 2026-07-17

### Added
- **Profesional en nómina (`es_nomina`)**: nuevo toggle en Configuración > Profesionales para marcar a un profesional como empleado de nómina fija (ej. Álvaro Tellez). Al activarse, el sistema calcula sus honorarios de forma **simulada** usando las mismas reglas que cualquier fisiatra, pero la liquidación queda marcada como `es_simulado = true`.
- **Análisis de rentabilidad para nómina**: las liquidaciones simuladas aparecen en la pantalla de Honorarios con badge morado "Nómina", estilo diferenciado y etiqueta "Ref. rentabilidad". Los botones Aprobar/Pagar están deshabilitados para estas filas.
- **Contribución con desglose simulado**: en la sección "Contribución por profesional", los montos simulados se muestran en morado con sufijo "(sim.)" para distinguirlos de honorarios reales. Las KPIs de resumen (total honorarios, margen) excluyen los montos simulados.
- **"Copiar desde…" en Reglas de Honorarios**: los profesionales sin reglas configuradas ahora muestran un botón morado "Copiar desde…" que abre un modal para seleccionar un profesional origen y copiar todas sus reglas en un clic. Los candidatos se ordenan por cantidad de reglas (mayor a menor).
- **`DuplicarModal` bidireccional**: refactorizado para soportar `mode='copy-to'` (origen fijo, elige destino) y `mode='copy-from'` (destino fijo, elige origen). Mismo endpoint backend `POST /api/reglas-honorarios/duplicar`.
- **Migración m13** (`liquidaciones.es_simulado`): nueva columna `TINYINT(1) DEFAULT 0` en la tabla `liquidaciones`. Se establece en `1` automáticamente cuando el profesional tiene `es_nomina = true`.

### Changed
- `PATCH /api/profesionales/:id` ahora acepta el campo `es_nomina` (boolean) para actualizar el tipo de pago del profesional.
- La propagación de `es_nomina` recorre toda la cadena: repo → service → controller → liquidaciones → frontend.

---

## [1.7.0] - 2026-07-08

### Added
- **Profesional_nombre_raw**: nueva columna en la tabla `atenciones` (migración m12) que almacena el nombre literal del profesional leído desde el Google Sheet. Permite diagnosticar y corregir registros donde el profesional no pudo ser identificado sin esperar a la próxima sincronización.
- **Panel "Sin profesional"** en Configuración > Profesionales: sección ámbar que muestra los nombres de profesionales del Sheet que no están dados de alta en el catálogo — con recuento de atenciones y valor total afectado. Cada fila tiene un botón de creación en 1 clic.
- **Creación de nuevo profesional en 1 clic** desde el panel "Sin profesional": crea el profesional en el catálogo y reclasifica sus atenciones históricas en un solo paso. Muestra estado de carga, éxito y error inline por fila — sin modal adicional.
- **Modal "Nuevo profesional"** disponible también desde el botón "Agregar manualmente" para flujos donde se necesita ingresar campos opcionales (nombre completo, especialidad, nombres raw adicionales).
- **Endpoint `POST /api/profesionales`**: crea un profesional con `nombre`, `nombre_completo`, `especialidad` y `nombres_raw`. Retorna el nuevo `id`.
- **Endpoint `GET /api/diagnostico/sin-profesional`**: devuelve los `profesional_nombre_raw` sin asignar, agrupados por nombre con conteo y valor total.
- **Endpoint `POST /api/admin/reclasificar-profesionales`**: re-aplica los `nombres_raw` del catálogo sobre las atenciones con `profesional_id = NULL`, asignando el profesional correcto a todos los registros existentes.
- **Lista dinámica de profesionales** en Reglas de Honorarios: la matriz ya no es una lista fija — se genera a partir de los profesionales con reglas en la base de datos más los que se agreguen manualmente en la sesión.
- **"Agregar profesional" en el encabezado** de la tarjeta de Reglas de Honorarios: dropdown con búsqueda para añadir cualquier profesional del catálogo a la matriz de reglas. Botón siempre visible, posición prominente.
- **Duplicar reglas entre profesionales**: botón por columna que abre un modal para seleccionar el profesional destino y copiar todas sus reglas activas de una vez. Endpoint `POST /api/reglas-honorarios/duplicar` con INSERT...ON DUPLICATE KEY UPDATE.
- **`useDuplicarReglas()`** en el API frontend para la operación de duplicación.

### Changed
- Honorarios: el botón "Duplicar reglas" siempre visible (opacity 0.45 en reposo, completo al pasar el cursor) — antes estaba oculto hasta el hover, lo que lo hacía imposible de descubrir.
- Honorarios: jerarquía visual mejorada — "Agregar profesional" es el botón primario en el encabezado; los controles secundarios están bien diferenciados.
- `sheet-atencion-mapper.ts`: ahora inserta `profesional_nombre_raw` junto a `profesional_id` en cada sincronización.

---

## [1.6.0] - 2026-06-15

### Added
- **Gráfica "Cumplimiento Diario"** (ChartCumplimientoDiario): en modo rango de fechas, muestra barras diarias con semáforo de color (verde ≥ 100%, amarillo ≥ 80%, rojo < 80% del presupuesto diario esperado). Permite identificar de un vistazo qué días del período estuvieron por debajo de la meta.
- **Alerta Flujo de Caja**: banner en el panel de reportes cuando el porcentaje de Particulares cae por debajo del 20% del total facturado — señal de alerta para la liquidez de la clínica.

### Fixed
- **Cache flush post-sincronización**: después de cada sync exitoso, se invalidan las claves de caché relevantes. Solucionaba que los filtros mostraran $0 en el primer render tras una sincronización reciente.
- **Cron catch-up al reiniciar el servidor**: si el servidor estuvo caído durante más de 1 hora (ej. ventana de 18 horas en Hostinger), el cron lanza una sincronización compensatoria al arrancar, en lugar de esperar al próximo intervalo programado.

---

## [1.5.6] - 2026-05-28

### Added
- **Nombre en reportes** editable por servicio (campo `nombre_display`, migración 0005). Permite cambiar cómo aparece el procedimiento en Mix por Servicio sin tocar las palabras clave de matching. El nombre interno (`nombre`) se muestra en gris como subtítulo.
- **Panel de agrupaciones** por servicio: botón ojo en cada fila que despliega todas las descripciones literales del Sheet que están siendo agrupadas bajo ese procedimiento, con conteo y valor. Incluye las sesiones de telemetría hora por hora.
- Endpoint `GET /api/diagnostico/servicio-agrupaciones` (ADMIN).
- El mix report usa `COALESCE(nombre_display, nombre)` para mostrar el nombre personalizado.

---

## [1.5.5] - 2026-05-28

### Changed
- **Presupuestos** rediseñado como tabla compacta: los 12 meses en lista, campos siempre visibles, guardado automático al salir del campo (blur) o con Enter/Tab. Muestra total anual en la cabecera.
- **Búsqueda + orden** (A → Z / Z → A) agregado a Entidades, Profesionales y Procedimientos.

---

## [1.5.4] - 2026-05-28

### Added
- Campo **Nombre completo** editable en la pestaña Profesionales: icono de lápiz por fila, input inline con Enter para guardar y Escape para cancelar. Se muestra como nombre principal; el código de matching del Sheet queda como subtítulo.
- Campo `nombre_completo VARCHAR(200) NULL` en la tabla `profesionales` (migración 0004).
- Endpoint `PATCH /api/profesionales/:id` ahora acepta tanto `especialidad` como `nombre_completo` en el mismo request.

---

## [1.5.3] - 2026-05-27

### Added
- **Pestaña "Profesionales"** en Configuración: lista todos los profesionales importados del Sheet con un selector de especialidad (Neurología / Fisiatría / Otra). Se ordena por volumen de registros.
- Campo `especialidad` en la tabla `profesionales` (migración 0003).
- Endpoints `GET /api/profesionales` y `PATCH /api/profesionales/:id` (ADMIN).
- **Clasificación inteligente por especialidad**: cuando la descripción del Sheet es genérica ("CONSULTA PRIMERA VEZ" o "CONSULTA DE CONTROL"), el sistema revisa la especialidad del profesional y asigna automáticamente `CONSULTA PRIMERA VEZ NEUROLOGIA`, `CONSULTA PRIMERA VEZ FISIATRA`, etc. Aplica tanto en nuevas sincronizaciones del Sheet como en el botón "Reclasificar registros".

### Changed
- `reclasificarServicios` usa la especialidad del profesional para hacer upgrade de consultas genéricas.
- `mapRowsToAtenciones` aplica la misma lógica en cada sincronización futura.

---

## [1.5.2] - 2026-05-27

### Added
- **PRUEBA DE LATENCIA MULTIPLE** (orden 22): captura `LATENCIA MULTIPLE`, `PRUEBA LATENCIA MULTIPLE`, `MSLT`.
- **DERECHOS DE SALA** (orden 23): captura `DERECHOS SALA`, `DERECHO SALA`.

---

## [1.5.1] - 2026-05-27

### Added
- **PRUEBA ESTIMULO REPETITIVO** (orden 20): captura `ESTIMULO REPETITIVO`, `ESTIMULACION REPETITIVA` y variantes.
- **ECOGRAFIA** (orden 21): captura `ECOGRAFIA`, `ULTRASONIDO`, `ULTRASONOGRAFIA`, `ECOGRAFICO`.

### Changed
- **REFLEJO H** agrega `ONDA F` — queda junto con Reflejo H y Reflejo F en el mismo grupo.

---

## [1.5.0] - 2026-05-27

### Changed
- **REFLEJO H** agrega palabra clave `REFLEJO F` — Reflejo H (H-reflex) y Reflejo F (F-wave) quedan en el mismo servicio.
- **INFILTRACION** agrega `SUSTANCIA TERAPEUTICA` — captura "INYECCION DE SUSTANCIA TERAPEUTICA" y variantes.
- **POTENCIALES EVOCADOS** agrega `POTENCIAL` como catch-all — captura todos los tipos: auditivos, somatosensoriales, visuales, motores, etc.

---

## [1.4.9] - 2026-05-27

### Added
- **INFILTRACION** (orden 16): nuevo servicio que agrupa todas las infiltraciones articulares, perirarticulares y de esteroide: `INFILTRACION`, `INYECCION O INFILTRACION`, `INFILTRACION ESTEROIDE`, `INFILTRACION ARTICULAR`, `INFILTRACION INTRAARTICULAR`, `INFILTRACION PERIARTICULAR`, `INYECCION ESTEROIDE`.

### Changed
- Junta Médica, Polisomnografía y Potenciales Evocados renumerados (+1) para dar paso al nuevo servicio.

---

## [1.4.8] - 2026-05-27

### Added
- **ELECTROENCEFALOGRAMA PORTATIL** (orden 8): nuevo servicio para estudios realizados en UCI o domicilio. Al tener orden menor que el genérico, se evalúa primero.

### Changed
- **ELECTROENCEFALOGRAMA COMPUTARIZADO** amplía sus palabras clave a `ELECTROENCEFALOGRAMA COMPUTARIZADO`, `ELECTROENCEFALOGRAMA CONVENCIONAL` y `ELECTROENCEFALOGRAMA` (catch-all para cualquier EEG ambulatorio no portátil). Captura descripciones como "ELECTROENCEFALOGRAMA CONVENCIONAL . NUA."
- **POLISOMNOGRAFIA** agrega palabra clave `POLISOMNOGRAMA` para capturar variantes como "POLISOMNOGRAMA EN TITULACION DE DISPOSITIVO MEDICO".
- Ordenes renumerados: ELECTROMIOGRAFIA pasa a 10, resto de servicios +1 hasta POTENCIALES EVOCADOS en 18.
- **Acción recomendada**: tras desplegar, hacer clic en "Reclasificar registros" en Configuración > Procedimientos para re-mapear los 159 registros actualmente sin clasificar.

---

## [1.4.7] - 2026-05-27

### Added
- **Botón "Reclasificar registros"** en Configuración > Procedimientos: re-aplica las palabras clave del catálogo a todos los registros históricos en la base de datos. Necesario cuando se agregan nuevos servicios (como CONSULTA DE CONTROL NEUROLOGIA/FISIATRIA) para que los registros anteriores queden asignados correctamente sin esperar a la próxima sincronización del Sheet.
- Endpoint `POST /api/admin/reclasificar-servicios` (ADMIN) que retorna `{ total, updated, sin_clasificar }`.

---

## [1.4.6] - 2026-05-27

### Added
- **CONSULTA DE CONTROL NEUROLOGIA** (orden 3) y **CONSULTA DE CONTROL FISIATRIA** (orden 4) en el catálogo. El registro genérico `CONSULTA DE CONTROL` queda en orden 5 como comodín para otros controles médicos.
- **Panel "Sin clasificar"** en la pestaña Procedimientos de Configuración: sección colapsable que muestra las descripciones del Sheet que no encontraron coincidencia en el catálogo — con recuento de registros y valor total. Facilita identificar qué palabras clave hay que agregar sin necesidad de consultar la base de datos directamente.
- Endpoint `GET /api/diagnostico/sin-servicio` (ADMIN) que devuelve las descripciones sin clasificar ordenadas por frecuencia.

---

## [1.4.5] - 2026-05-27

### Added
- **3 nuevos servicios** en el catálogo de procedimientos:
  - `CONSULTA PRIMERA VEZ FISIATRA` (orden 1) — captura variantes con "FISIATRA".
  - `CONSULTA PRIMERA VEZ NEUROLOGIA` (orden 2) — captura variantes con "NEUROLOG".
  - `CONSULTA DE CONTROL` (orden 3) — captura "CONTROL NEUROLOG", "CONTROL FISIATRA", "CONTROL MEDICO".
  - El servicio genérico `CONSULTA PRIMERA VEZ` se desplazó al orden 4 como comodín.

### Changed
- **Mix por Servicio simplificado**: eliminadas las agrupaciones por categoría, los chips de filtro y la columna "Categoría". La tabla ahora muestra un listado plano ordenado por valor facturado, sin "Sin categoría".

---

## [1.4.4] - 2026-05-27

### Fixed
- **Mix por Servicio responde a todos los filtros activos**: filtro de día de semana, rango de fechas y entidad ahora se aplican también al bloque de procedimientos. Antes sólo actualizaban KPIs y tabla de entidades.

---

## [1.4.3] - 2026-05-27

### Added
- **Pestaña "Procedimientos"** en Configuración: tabla con todos los servicios del catálogo y toggle **Unidad / Sesión** por procedimiento. El modo Sesión agrupa los registros del mismo paciente en la misma fecha como 1 cita — correcto para monitoreo continuo (telemetría, video-EEG, polisomnografía) donde el Sheet genera una fila por hora.
- Endpoints `GET /api/servicios` y `PATCH /api/servicios/:id` (ADMIN) para gestionar el catálogo de procedimientos.

### Fixed
- El seed de servicios ya **no sobreescribe** `tipo_conteo` en reinicios — los cambios hechos desde la UI de Procedimientos persisten.
- Nuevas palabras clave para capturar variantes de Video-EEG / Videotabiometría: `VIDEO EEG`, `VIDEOTELEMETRIA`, `VIDEOTABIOMETRIA`, `VIDEO TABIOMETRIA`, `VIDEOENCEFALOGRAFIA`, `MONITOREO CONTINUO EEG`, `MONITORIZACION CONTINUA`.

---

## [1.4.2] - 2026-05-27

### Added
- **"¿Olvidaste tu contraseña?"** en la pantalla de login: muestra un aviso inline indicando que el administrador puede restablecer la contraseña desde el panel de Usuarios.
- **Filtro por entidad en Mix por Servicio**: al hacer clic en una entidad de la tabla de facturación, el Mix por Servicio se filtra automáticamente para mostrar solo los procedimientos prestados a esa entidad.
- **Agrupación por categoría en Mix por Servicio**: los servicios se agrupan bajo encabezados de categoría colapsables. Chips de filtro en la barra superior permiten aislar una categoría específica. Cada grupo muestra subtotales de cantidad, valor y porcentaje.
- **Columna "Categoría"** visible en la vista plana (cuando se filtra por una categoría específica).
- `categoria` expuesto en `GET /api/reportes/servicios` y aceptado como filtro `entidad_id`.

### Changed
- Versión visible en sidebar y en todos los `package.json` bumpeada a `1.4.2`.

---

## [1.4.1] - 2026-05-27

### Added
- **7 entidades nuevas** en el catálogo (identificadas desde la pestaña "Sin Entidad"):
  REGIONAL DE ASEGURAMIENTO EN SALUD NO4, GRUPO MEDICO LABORAL GML IPS SAS,
  NEUROLOGOS DEL VALLE SAS, ALLIANZ SEGUROS DE VIDA, ALLIANZ CARE,
  PROYECTOSINVERSIONES EN SOLUCIONES MEDICAS SAS, TARIFA EMPLEADOS NEUROFIC.
- **Editor de nombres alternativos** en la pestaña Entidades de Configuración: botón "Nombres" por fila abre un modal para agregar/eliminar los textos que el sistema busca en el Google Sheet al sincronizar. Los cambios persisten en base de datos y sobreviven reinicios.
- Campo `nombres_raw` expuesto en `GET /api/entidades` y aceptado en `PATCH /api/entidades/:id`.

---

## [1.4.0] - 2026-05-26

### Added
- **Gestión de usuarios** (ADMIN): crear, editar, activar/desactivar usuarios desde `/admin/usuarios`.
- Controles de contraseña: cambio de contraseña por admin y auto-cambio en primer login.

---

## [1.3.0] - 2026-05-23

### Added
- **Vista anual**: selector "Año" en Reportes muestra gráficas mensuales Ene–Dic con comparativa de presupuesto.
- **Mix por Servicio**: sección de análisis de volumen (atenciones) y rentabilidad (valor bruto) por tipo de servicio.
- **Diagnóstico "Sin Entidad"**: nueva pestaña en Configuración que lista los nombres del Sheet que no pudieron ser identificados, con conteo de atenciones y valor bruto afectado.
- **Checkboxes de selección masiva** en tabla de Entidades + persistencia del campo `tipo` en edición.
- **Filtro de grupo desde Mix Pagador**: hacer clic en EPS/Convenio/ARL/Particular filtra la tabla de entidades del mismo reporte.

### Fixed
- Zona horaria Colombia (UTC-5) aplicada en frontend y backend para fechas y cron.
- Fix deadlock en sync simultáneos y timezone del pool MySQL.
- Orden de meses en vista anual corregido (Ene → Dic).
- `getServiciosAgg` resiliente ante columnas faltantes en la base de datos.

---

## [1.2.4] - 2026-05-25

### Added
- **Filtro por día de semana**: hacer clic en una barra del widget "Facturado por día" filtra todos los indicadores (KPIs, Mix Pagador, Cumplimiento, tabla de entidades) al día más reciente de esa jornada dentro del período seleccionado. Clic nuevamente quita el filtro (toggle). Badge azul visible con fecha exacta y botón ✕ para limpiar.
- **Filtros rápidos**: "Ayer" y "Semana pasada" (lunes a domingo) en el selector de rango. La semana pasada calcula automáticamente el lunes y domingo de la semana anterior.
- **Widget "Facturado por día"**: mini gráfica de barras verticales (recharts) dentro de la segunda fila de KPIs, con barra destacada en azul oscuro para el día de mayor facturación. Reemplaza la tarjeta "Cierre Proyectado" que generaba confusión.
- Endpoint `/api/reportes/dias-semana` ahora acepta `start_date`/`end_date` para reflejar el rango seleccionado.

### Changed
- **Tabla "Facturación por Entidad"** ocupa ahora el **100% del ancho** de la página (antes compartía espacio con el gráfico de días de semana).
- **Gráfica "Promedio por Día de Semana"** eliminada — reemplazada por el mini-widget compacto en la fila de KPIs.
- **Mix Pagador** rediseñado: donut con slices individuales (EPS, Convenio, ARL, Particular, Caja) + dos resúmenes debajo: "Cobro a entidades" (EPS + ARL + Convenios) y "Flujo de caja" (Particulares + Caja) con total y porcentaje de cada grupo.
- KPI Row 2 usa estilo compacto (`kpi-grid--sm`) con fuente reducida para dar menos protagonismo a las métricas secundarias.
- Cambiar mes, preset o fechas limpia automáticamente el filtro de día activo.

---

## [1.2.3] - 2026-05-24

### Fixed
- **Discrepancia de facturación resuelta**: la app usaba `VALOR BRUTO` (tarifa por unidad) en lugar de `VALOR BRUTO POR CANTIDAD` (tarifa × cantidad de sesiones = total real facturado). Diferencia era ~2.7% (~$6.83M en enero). Ahora coincide con el Excel maestro.
- Detección de columna valor con sistema de prioridades P0–P4: P0=`VALOR BRUTO POR CANTIDAD`, P1=`VALOR BRUTO` exacto, P2=`VALOR BRUTO *` sin exclusiones (neto/copago/cuota), P3=cualquier `VALOR BRUTO *`, P4=columna genérica.
- Detección de columnas **por fila** (no solo desde `rows[0]`): en modo carpeta donde distintos archivos tienen distintos nombres de columna, cada fila ahora detecta su propio mapeo en caché. Evitaba `valor_bruto = 0` en filas de archivos 2-5.

### Added
- **Tab "Diagnóstico"** en Configuración con tabla por conector y mes: atenciones, valor bruto total, sin entidad (%), sin valor (%).
- **Botón "Columnas"** en cada tarjeta de conector (Google Sheets): muestra qué columna fue detectada para cada campo semántico (fecha, descripción, valor, entidad, profesional, autorización) y los totales por mes directamente desde la base de datos.
- Endpoint `GET /api/connectors/:id/column-diagnostico` lee la tabla `atenciones` directamente (sin Redis) — fiable en Hostinger donde Redis no está disponible de forma consistente.
- Endpoint `GET /api/reportes/diagnostico` y `GET /api/entidades` + `PATCH /api/entidades/:id`.
- Hook `useDiagnostico()` y `useColumnDiagnostico()` en el frontend.

---

## [1.2.2] - 2026-05-23

### Added
- Configuración con 4 pestañas: Fuentes de datos, Entidades, Presupuestos, Diagnóstico.
- Gestión de entidades desde la UI (activar/desactivar, editar nombres raw).
- Mix Pagador diferencia CAJA (es_grupo_caja) del resto de particulares.

### Fixed
- KPIs revertidos a sumar TODOS los registros (sin filtrar por es_grupo_caja), lo que excluía incorrectamente ~$7.9M de particulares.
- Unificación de entidades PARTICULAR y ALIANZA.

---

## [1.2.1] - 2026-05-23

### Added
- Auto-seed de entidades al arrancar el servidor: 40+ entidades (EPS, ARL, Convenios) con sus variantes de nombre para matching automático.
- Número de versión visible en el sidebar inferior (`v1.2.1`), leído desde `package.json` raíz.

### Fixed
- Sábados excluidos correctamente del cálculo de días hábiles en KPIs.
- Detección inicial de `VALOR BRUTO` mejorada para archivos con encabezados variantes.
- Matching de entidades corregido: 25+ entidades adicionales y ajuste de over-matching en nombres cortos.

---

## [1.2.0] - 2026-05-22

### Added
- Conector Google Sheets en modo carpeta: lee todos los `.xlsx` de una carpeta de Drive y combina las filas en un solo dataset.
- `sheet-atencion-mapper.ts`: detección automática de columnas (fecha, descripción, valor bruto, entidad, profesional, autorización), parseo de fechas (DD/MM/YYYY, serial Excel) y valores (formato colombiano 1.234.567,89).
- Hash SHA-256 por fila para deduplicación en inserts.
- Botón "Wipe data" por conector (borra atenciones y permite resincronizar).
- Endpoint `DELETE /api/connectors/data/orphan` para limpiar registros sin conector.
- Sync asíncrono (202 + polling del historial) para no superar timeout proxy de Hostinger (~30s).

### Changed
- SyncService: modo full-refresh (borra y reinserta) en lugar de insert incremental.
- Proxy Hostinger timeout workaround: el sync devuelve 202 inmediatamente.

---

## [0.3.1] - 2026-05-22

### Changed
- Database: migrated from PostgreSQL to MySQL for Hostinger compatibility
- Redis: replaced ioredis with in-memory cache (Redis can be added later)
- Frontend: served as static files from backend in production (single Hostinger site)
- Added @fastify/static for serving React SPA
- Added mysql2 driver for Prisma
- Frontend API client uses relative /api path in production

### Added
- docs/DEPLOY.md with Hostinger deployment guide
- Root package.json with monorepo convenience scripts
- tsconfig.build.json for production builds

---

## [0.3.0] - 2026-05-22

### Added
- Core data models: Atencion, Entidad, Profesional, Servicio, PresupuestoMensual
- NormalizacionService: exact replica of Apps Script V10.2 algorithm
- ReportesService: all Tier 1 & Tier 2 KPIs with Redis caching
- API endpoints: /api/reportes/kpis, /entidades, /cumplimiento/semanal, /dias-semana, /tendencia, /presupuestos
- Seed: entidades, profesionales, presupuestos 2026, 30 sample atenciones for mayo 2026
- Frontend: KpiCard, ChartCumplimiento, ChartMixPagador, ChartDiasSemana, TablaEntidades widgets
- Reportes page with month selector, live KPIs and all charts
- Dashboard updated with live KPI preview
- Auto-refresh every 10 minutes
- recharts@2 and @tanstack/react-table@8 added to frontend dependencies
- API documentation: docs/API-REPORTES.md

---

## [0.2.0] - 2026-05-22

### Added
- DataConnector abstraction layer (BaseConnector interface)
- Google Sheets connector (googleapis)
- REST API connector (native fetch, Node 20)
- ConnectorService with Zod config validation per type
- SyncService with Redis caching (configurable TTL)
- CronService with schedules: 30min, 1h, 4h, daily 8pm, manual
- Full CRUD API for connectors (/api/connectors)
- Manual sync trigger endpoint
- Sync history log
- Admin UI: Fuentes de Datos page with connector cards
- Add/Edit connector modal with step-by-step form
- Real-time connection test with latency display
- Sync history drawer
- Sidebar navigation with role-based menu items
- Responsive layout with collapsible sidebar
- `frecuenciaSync` field added to Conector model
- `initCron()` / `stopCron()` called in server lifecycle

---

## [0.1.0] - 2026-05-22

### Added
- Monorepo structure (backend + frontend)
- MySQL schema con Prisma 5 (migrado desde PostgreSQL)
- Authentication system (JWT + Refresh tokens)
- RBAC con 6 roles: ADMIN, GERENCIA, DIRECCION, FACTURACION, COORDINADORA, ADMISIONES
- Seed with test users
- Health check endpoint
- Frontend base con React 18 + Vite + TypeScript
- Login page with protected routes
- Zustand auth store con auto token refresh
- Fastify 4 API con CORS, Helmet, rate limiting
- JWT access tokens (15 min) + SHA256-hashed refresh tokens (7 days)
- Bcrypt password hashing (rounds=12)
- Rate limiting on login: 5 req/min per IP
- Winston structured logging con request IDs
- Zod environment validation on startup
- Graceful shutdown (SIGTERM, SIGINT)
- Global error handler (no stack traces in production)


### Changed
- Database: migrated from PostgreSQL to MySQL for Hostinger compatibility
- Redis: replaced ioredis with in-memory cache (Redis can be added later)
- Frontend: served as static files from backend in production (single Hostinger site)
- Added @fastify/static for serving React SPA
- Added mysql2 driver for Prisma
- Frontend API client uses relative /api path in production

### Added
- docs/DEPLOY.md with Hostinger deployment guide
- Root package.json with monorepo convenience scripts
- tsconfig.build.json for production builds

---

## [0.3.0] - 2026-05-22

### Added
- Core data models: Atencion, Entidad, Profesional, Servicio, PresupuestoMensual
- NormalizacionService: exact replica of Apps Script V10.2 algorithm
- ReportesService: all Tier 1 & Tier 2 KPIs with Redis caching
- API endpoints: /api/reportes/kpis, /entidades, /cumplimiento/semanal, /dias-semana, /tendencia, /presupuestos
- Seed: entidades, profesionales, presupuestos 2026, 30 sample atenciones for mayo 2026
- Frontend: KpiCard, ChartCumplimiento, ChartMixPagador, ChartDiasSemana, TablaEntidades widgets
- Reportes page with month selector, live KPIs and all charts
- Dashboard updated with live KPI preview
- Auto-refresh every 10 minutes
- recharts@2 and @tanstack/react-table@8 added to frontend dependencies
- API documentation: docs/API-REPORTES.md

---

## [0.2.0] - 2026-05-22

### Added
- DataConnector abstraction layer (BaseConnector interface)
- Google Sheets connector (googleapis)
- REST API connector (native fetch, Node 20)
- ConnectorService with Zod config validation per type
- SyncService with Redis caching (configurable TTL)
- CronService with schedules: 30min, 1h, 4h, daily 8pm, manual
- Full CRUD API for connectors (/api/connectors)
- Manual sync trigger endpoint
- Sync history log
- Admin UI: Fuentes de Datos page with connector cards
- Add/Edit connector modal with step-by-step form
- Real-time connection test with latency display
- Sync history drawer
- Sidebar navigation with role-based menu items
- Responsive layout with collapsible sidebar
- `frecuenciaSync` field added to Conector model
- Redis client (ioredis) with graceful fallback
- `initCron()` / `stopCron()` called in server lifecycle

---

## [0.1.0] - 2026-05-22

### Added

- Monorepo structure (backend + frontend)
- PostgreSQL schema with Prisma 5
- Authentication system (JWT + Refresh tokens)
- RBAC with 6 roles: ADMIN, GERENCIA, DIRECCION, FACTURACION, COORDINADORA, ADMISIONES
- Seed with test users
- Docker Compose for local development (PostgreSQL 16 + Redis 7)
- Health check endpoint
- Frontend base with React 18 + Vite + TypeScript
- Login page with protected routes
- Zustand auth store with auto token refresh

### Backend

- Fastify 4 API with CORS, Helmet, rate limiting
- JWT access tokens (15 min) + SHA256-hashed refresh tokens (7 days)
- Automatic token rotation on refresh
- Token reuse detection with full revocation
- Bcrypt password hashing (rounds=12)
- Rate limiting on login: 5 req/min per IP
- Winston structured logging with request IDs
- Zod environment validation on startup
- Graceful shutdown (SIGTERM, SIGINT)
- Prisma schema: Usuario, RefreshToken, Conector, Sincronizacion, Dashboard, Widget, AuditLog
- Global error handler (no stack traces in production)
- Unit tests for password hashing, token generation, input validation

### Frontend

- Vite 5 + React 18 + TypeScript strict
- React Router v6 with protected and public routes
- Zustand auth store with sessionStorage persistence
- Axios client with automatic token refresh interceptor (retry once on 401)
- Login page: email/password form, show/hide password, error messages in Spanish
- Dashboard page: user info cards, logout button, role display
- CSS custom properties design system (no external UI library dependency)
- Responsive layout

### Infrastructure

- Docker Compose: PostgreSQL 16-alpine + Redis 7-alpine
- Health checks for both services
- Named volumes for data persistence

---

## [Unreleased]

### Planned for Stage 2

- Connector system (Google Sheets integration)
- KPI widgets (admissions, billing, compliance)
- Role-based dashboard configuration
- Redis caching layer
- Audit log viewer
