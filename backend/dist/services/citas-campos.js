"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIMITE_MAX = exports.LIMITE_DEFECTO = exports.DIAS_MAX = exports.DIAS_DEFECTO = exports.MAX_LARGO_VALOR = exports.MAX_VALORES_DISTINTOS = exports.REPROGRAMACION = exports.SENSIBLES = exports.LISTA_BLANCA = void 0;
exports.analizarCamposCitas = analizarCamposCitas;
exports.parametrosDiagnostico = parametrosDiagnostico;
const agenda_ventana_js_1 = require("./agenda-ventana.js");
/**
 * Diagnóstico de los CAMPOS que trae /citas/listar, sin base de datos ni red.
 *
 * Existe para averiguar si Medifolios expone algo que distinga una cita
 * «reprogramada» de una «incumplida»: el mapeo solo conserva unos pocos campos
 * (`agenda-mapeo.ts`) y el resto se descarta, así que no hay forma de saberlo
 * mirando el código.
 *
 * PRIVACIDAD (obligatoria): la respuesta cruda trae pacientes, documentos y
 * observaciones de texto libre. Aquí NUNCA se devuelve un valor salvo que:
 *  - el último segmento del nombre del campo esté en la lista blanca (`LISTA_BLANCA`),
 *  - la ruta NO parezca identificar a una persona (`SENSIBLES`, gana sobre la lista blanca),
 *  - el valor sea texto o número de ≤ 40 caracteres, y haya ≤ 12 valores distintos.
 * Del resto solo se devuelve presencia, conteo y tipo. El texto que coincide con
 * «reprogramada» etc. se cuenta por ruta, jamás se devuelve.
 */
/** Campos cuyo valor puede mostrarse (se compara con el ÚLTIMO segmento de la ruta). */
exports.LISTA_BLANCA = /estado|motivo|causa|razon|origen|tipo|clase|repro|cancel|aplaz|modalidad|sede/i;
/** Rutas que parecen identificar personas: se marcan `sensible` y nunca muestran valores. */
exports.SENSIBLES = /pacien|nombre|document|cedul|identific|telefono|celular|correo|email|direcc/i;
/** Texto que delata una reprogramación (se busca en el VALOR de cualquier campo de texto). */
exports.REPROGRAMACION = /reprogram|reagend|re-agend|aplaz|cambio de fecha|cambi[a-záéíóúñ]+ de cita/i; // `\w` no cubre «cambió»
exports.MAX_VALORES_DISTINTOS = 12;
exports.MAX_LARGO_VALOR = 40;
function tipoDe(v) {
    if (v === null || v === undefined)
        return 'null';
    if (Array.isArray(v))
        return 'array';
    const t = typeof v;
    if (t === 'string' || t === 'number' || t === 'boolean')
        return t;
    return 'object';
}
function estaVacio(v) {
    if (v === null || v === undefined)
        return true;
    if (typeof v === 'string')
        return v.trim() === '';
    if (Array.isArray(v))
        return v.length === 0;
    if (typeof v === 'object')
        return Object.keys(v).length === 0;
    return false;
}
/**
 * Un nombre de campo normal. Si una clave parece un DATO (un número de documento
 * usado como clave, texto con espacios…) no se copia a la ruta: se agrupa en `*`.
 */
function segmentoSeguro(clave) {
    return /^[A-Za-z_][\w-]{0,59}$/.test(clave) ? clave : '*';
}
/** Último segmento de una ruta (`paciente.nombre` → `nombre`, `obs[]` → `obs`). */
function ultimoSegmento(ruta) {
    const s = ruta.split('.').pop() ?? ruta;
    return s.replace(/\[\]$/, '');
}
/**
 * Aplana TODAS las rutas de campos de las filas y resume cada una.
 * Los arreglos se escriben `campo[]`; sus elementos cuelgan de esa ruta.
 */
function analizarCamposCitas(filas, opciones = {}) {
    const listaBlanca = opciones.listaBlanca ?? exports.LISTA_BLANCA;
    const sensibles = opciones.sensibles ?? exports.SENSIBLES;
    const porRuta = new Map();
    const reprogramacion = new Map();
    for (const fila of filas) {
        // Una ruta cuenta UNA vez por fila aunque aparezca en varios elementos de un arreglo.
        const enFila = new Map();
        const tiposFila = new Map();
        const rutasRepro = new Set();
        const registrar = (ruta, v) => {
            const t = tipoDe(v);
            const e = enFila.get(ruta) ?? { vacio: true, valores: new Set() };
            if (!estaVacio(v))
                e.vacio = false;
            if ((typeof v === 'string' || typeof v === 'number') && !estaVacio(v))
                e.valores.add(v);
            enFila.set(ruta, e);
            const ts = tiposFila.get(ruta) ?? new Set();
            ts.add(t);
            tiposFila.set(ruta, ts);
            if (typeof v === 'string' && exports.REPROGRAMACION.test(v))
                rutasRepro.add(ruta);
        };
        const recorrer = (ruta, v) => {
            if (Array.isArray(v)) {
                const r = `${ruta}[]`;
                if (v.length === 0)
                    registrar(r, v);
                for (const el of v)
                    recorrer(r, el);
                return;
            }
            if (v !== null && typeof v === 'object') {
                const entradas = Object.entries(v);
                if (entradas.length === 0 && ruta !== '')
                    registrar(ruta, v);
                for (const [k, hijo] of entradas)
                    recorrer(ruta ? `${ruta}.${segmentoSeguro(k)}` : segmentoSeguro(k), hijo);
                return;
            }
            registrar(ruta, v);
        };
        // Lo normal es un objeto por fila; algo distinto (texto, arreglo) se agrupa bajo `(fila)`.
        if (fila !== null && typeof fila === 'object' && !Array.isArray(fila))
            recorrer('', fila);
        else if (fila !== null && fila !== undefined)
            recorrer('(fila)', fila);
        for (const [ruta, e] of enFila) {
            const a = porRuta.get(ruta) ?? { filas: 0, conValor: 0, tipos: new Set(), valores: new Map() };
            a.filas += 1;
            if (!e.vacio)
                a.conValor += 1;
            for (const t of tiposFila.get(ruta) ?? [])
                a.tipos.add(t);
            for (const val of e.valores)
                a.valores.set(val, (a.valores.get(val) ?? 0) + 1);
            porRuta.set(ruta, a);
        }
        for (const ruta of rutasRepro)
            reprogramacion.set(ruta, (reprogramacion.get(ruta) ?? 0) + 1);
    }
    const rutas = [...porRuta.entries()].map(([ruta, a]) => {
        const sensible = sensibles.test(ruta);
        const salida = {
            ruta, filas: a.filas, conValor: a.conValor, tipos: [...a.tipos].sort(), sensible,
        };
        const permitida = !sensible && listaBlanca.test(ultimoSegmento(ruta));
        if (permitida) {
            // Solo texto o número cortos: un valor largo puede ser una observación.
            const mostrables = [...a.valores.entries()].filter(([val]) => String(val).length <= exports.MAX_LARGO_VALOR);
            if (mostrables.length > 0) {
                salida.distintos = mostrables.length;
                if (mostrables.length <= exports.MAX_VALORES_DISTINTOS) {
                    salida.valores = mostrables
                        .sort((x, y) => y[1] - x[1] || String(x[0]).localeCompare(String(y[0])))
                        .map(([valor, filasCon]) => ({ valor, filas: filasCon }));
                }
            }
        }
        return salida;
    }).sort((x, y) => x.ruta.localeCompare(y.ruta));
    const coincidenciasReprogramacion = [...reprogramacion.entries()]
        .map(([ruta, n]) => ({ ruta, filas: n }))
        .sort((x, y) => y.filas - x.filas || x.ruta.localeCompare(y.ruta));
    return { totalFilas: filas.length, rutas, coincidenciasReprogramacion };
}
exports.DIAS_DEFECTO = 14;
exports.DIAS_MAX = 31;
exports.LIMITE_DEFECTO = 100;
exports.LIMITE_MAX = 200;
function entero(valor, defecto, max, nombre) {
    if (valor === undefined || valor === null || valor === '')
        return defecto;
    const n = Number(valor);
    if (!Number.isInteger(n))
        return { error: `«${nombre}» debe ser un número entero` };
    return Math.min(max, Math.max(1, n));
}
/**
 * Valida los parámetros (`estado`, `dias`, `limite`) y calcula el rango:
 * [hoy−dias, hoy−1] para incumplidas y cumplidas, [hoy, hoy+dias] para pendientes.
 * Un valor fuera de rango se recorta; uno que no es número o un estado raro se rechaza.
 */
function parametrosDiagnostico(query, ahora = new Date()) {
    const estadoCrudo = query.estado === undefined || query.estado === '' ? 'I' : String(query.estado).toUpperCase();
    if (estadoCrudo !== 'I' && estadoCrudo !== 'C' && estadoCrudo !== 'P') {
        return { error: 'El estado debe ser I (incumplidas), C (cumplidas) o P (pendientes)' };
    }
    const dias = entero(query.dias, exports.DIAS_DEFECTO, exports.DIAS_MAX, 'dias');
    if (typeof dias !== 'number')
        return dias;
    const limite = entero(query.limite, exports.LIMITE_DEFECTO, exports.LIMITE_MAX, 'limite');
    if (typeof limite !== 'number')
        return limite;
    const hoy = (0, agenda_ventana_js_1.hoyEnBogota)(ahora);
    const rango = estadoCrudo === 'P'
        ? { desde: hoy, hasta: (0, agenda_ventana_js_1.diasAntes)(hoy, -dias) }
        : { desde: (0, agenda_ventana_js_1.diasAntes)(hoy, dias), hasta: (0, agenda_ventana_js_1.diasAntes)(hoy, 1) };
    return { estado: estadoCrudo, dias, limite, ...rango };
}
//# sourceMappingURL=citas-campos.js.map