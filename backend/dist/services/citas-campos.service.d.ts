import { type AnalisisCampos, type EstadoDiagnostico, type ParametrosDiagnostico } from './citas-campos.js';
/**
 * Diagnóstico de campos de /citas/listar (solo lectura). Ver `citas-campos.ts` para
 * lo que se devuelve y la política de privacidad.
 *
 * Hace UNA petición (una página de `limite` filas) con el candado compartido del
 * conector —comparte token con las sincronizaciones y Medifolios emite uno solo por
 * usuario—. Si el candado está ocupado NO espera. No escribe en la base de negocio.
 */
export interface ResultadoCamposCitas extends AnalisisCampos {
    estado: EstadoDiagnostico;
    rango: {
        desde: string;
        hasta: string;
    };
    ejecutadoEn: string;
}
export type RespuestaCamposCitas = {
    ok: true;
    resultado: ResultadoCamposCitas;
} | {
    ok: false;
    motivo: 'ocupado' | 'sin_agenda';
    mensaje: string;
};
export declare const MENSAJE_OCUPADO = "Hay una sincronizaci\u00F3n en curso; int\u00E9ntalo en unos minutos";
export declare function revisarCamposCitas(conectorId: string, params: ParametrosDiagnostico, ahora?: Date): Promise<RespuestaCamposCitas>;
//# sourceMappingURL=citas-campos.service.d.ts.map