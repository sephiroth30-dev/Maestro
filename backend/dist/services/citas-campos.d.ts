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
export declare const LISTA_BLANCA: RegExp;
/** Rutas que parecen identificar personas: se marcan `sensible` y nunca muestran valores. */
export declare const SENSIBLES: RegExp;
/** Texto que delata una reprogramación (se busca en el VALOR de cualquier campo de texto). */
export declare const REPROGRAMACION: RegExp;
export declare const MAX_VALORES_DISTINTOS = 12;
export declare const MAX_LARGO_VALOR = 40;
export type TipoCampo = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array';
export interface RutaCampo {
    ruta: string;
    /** Filas que traen la ruta (aunque sea vacía o nula). */
    filas: number;
    /** Filas donde la ruta trae un valor no vacío. */
    conValor: number;
    tipos: TipoCampo[];
    /** Parece identificar personas: nunca se muestran sus valores. */
    sensible: boolean;
    /** Solo rutas de lista blanca con ≤ 12 valores distintos. */
    valores?: Array<{
        valor: string | number;
        filas: number;
    }>;
    /** Solo rutas de lista blanca: cuántos valores distintos (mostrables) hay. */
    distintos?: number;
}
export interface CoincidenciaReprogramacion {
    ruta: string;
    filas: number;
}
export interface AnalisisCampos {
    totalFilas: number;
    rutas: RutaCampo[];
    coincidenciasReprogramacion: CoincidenciaReprogramacion[];
}
/** Solo para las pruebas (mutación): permite «quitar» las barreras de privacidad. */
export interface OpcionesAnalisis {
    listaBlanca?: RegExp;
    sensibles?: RegExp;
}
/**
 * Aplana TODAS las rutas de campos de las filas y resume cada una.
 * Los arreglos se escriben `campo[]`; sus elementos cuelgan de esa ruta.
 */
export declare function analizarCamposCitas(filas: unknown[], opciones?: OpcionesAnalisis): AnalisisCampos;
export type EstadoDiagnostico = 'I' | 'C' | 'P';
export declare const DIAS_DEFECTO = 14;
export declare const DIAS_MAX = 31;
export declare const LIMITE_DEFECTO = 100;
export declare const LIMITE_MAX = 200;
export interface ParametrosDiagnostico {
    estado: EstadoDiagnostico;
    dias: number;
    limite: number;
    desde: string;
    hasta: string;
}
/**
 * Valida los parámetros (`estado`, `dias`, `limite`) y calcula el rango:
 * [hoy−dias, hoy−1] para incumplidas y cumplidas, [hoy, hoy+dias] para pendientes.
 * Un valor fuera de rango se recorta; uno que no es número o un estado raro se rechaza.
 */
export declare function parametrosDiagnostico(query: {
    estado?: unknown;
    dias?: unknown;
    limite?: unknown;
}, ahora?: Date): ParametrosDiagnostico | {
    error: string;
};
//# sourceMappingURL=citas-campos.d.ts.map