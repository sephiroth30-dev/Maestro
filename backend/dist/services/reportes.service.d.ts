import { type AgendaResultado, type MesDisponibleFila } from './agenda-periodo.js';
import { type IncumplidasResultado } from './incumplidas-plan.js';
export interface KpisResult {
    facturacion_bruta: number;
    presupuesto: number;
    cumplimiento_pct: number;
    atenciones: number;
    ticket_promedio: number;
    proyeccion_cierre: number;
    proyeccion_cumplimiento_pct: number;
    dias_transcurridos: number;
    dias_restantes: number;
    /** Días hábiles (lunes a viernes sin festivos) del periodo: el rango pedido o el mes completo. */
    dias_habiles: number;
    facturacion_hoy: number;
    promedio_diario: number;
    semanas_en_meta: number;
    semanas_total: number;
}
export interface EntidadRow {
    id: string | null;
    entidad: string;
    tipo: string;
    es_grupo: boolean;
    cantidad: number;
    valor_bruto: number;
    participacion_pct: number;
}
export interface SemanaRow {
    numero: number;
    fecha_ini: string;
    fecha_fin: string;
    estimado: number;
    venta: number;
    cumplimiento_pct: number;
    estado: 'CERRADA' | 'EN_CURSO' | 'FUTURA';
}
export interface DiaSemanaRow {
    dia: string;
    dia_num: number;
    promedio: number;
    total: number;
    atenciones: number;
}
export interface ServicioRow {
    id: string;
    nombre: string;
    tipo_conteo: 'unidad' | 'sesion';
    orden: number;
    categoria: string | null;
    cantidad: number;
    horas: number | null;
    valor_bruto: number;
}
export interface ServiciosResult {
    rows: ServicioRow[];
    sin_clasificar: number;
    valor_sin_clasificar: number;
    alerta_emg_neuro: boolean;
    emg_count: number;
    neuro_count: number;
}
declare class ReportesService {
    getKpis(params: {
        mesIdx: number;
        anio: number;
        entidadId?: string;
        startDate?: Date;
        endDate?: Date;
        diaSemana?: number;
    }): Promise<KpisResult>;
    getEntidades(params: {
        mesIdx: number;
        anio: number;
        startDate?: Date;
        endDate?: Date;
        diaSemana?: number;
    }): Promise<{
        rows: EntidadRow[];
        total: number;
    }>;
    getCumplimientoSemanal(params: {
        mesIdx: number;
        anio: number;
        startDate?: Date;
        endDate?: Date;
    }): Promise<{
        semanas: SemanaRow[];
    }>;
    getDiasSemana(params: {
        mesIdx: number;
        anio: number;
        startDate?: Date;
        endDate?: Date;
    }): Promise<DiaSemanaRow[]>;
    getTendencia(params: {
        meses: number;
        anio?: number;
    }): Promise<Array<{
        mes: string;
        anio: number;
        mesIdx: number;
        total: number;
        presupuesto: number;
    }>>;
    /**
     * Los meses de un año concreto, con su facturación y su presupuesto.
     *
     * Incluye un mes si tiene datos **o** presupuesto: así el año en curso muestra
     * también los meses futuros ya presupuestados, y un año histórico sin
     * presupuesto cargado solo muestra los meses con actividad. Los meses sin nada
     * de ninguno de los dos se omiten; el gráfico completa el eje de enero a
     * diciembre por su cuenta.
     */
    private getTendenciaDeAnio;
    getServicios(params: {
        mesIdx: number;
        anio: number;
        startDate?: Date;
        endDate?: Date;
        entidadId?: string;
        diaSemana?: number;
    }): Promise<ServiciosResult>;
    /**
     * La parte AGENDADA de la proyección: citas pendientes del periodo, valoradas
     * con lo facturado antes. La pantalla la suma a lo ya atendido.
     *
     * Sigue el mismo filtro que los KPIs (mes o rango, entidad, día de la semana).
     * Un periodo ya terminado devuelve vacío sin tocar la tabla de citas.
     *
     * La caché lleva `hoy` en la clave: al cambiar de día, el recorte «desde hoy»
     * cambia y no puede servirse el de ayer.
     */
    getAgenda(params: {
        mesIdx: number;
        anio: number;
        startDate?: string;
        endDate?: string;
        entidadId?: string;
        diaSemana?: number;
    }): Promise<AgendaResultado>;
    /**
     * Citas INCUMPLIDAS (estado I de Medifolios) por EPS, siguiendo el mismo filtro que los KPIs: mes o rango,
     * entidad y día de la semana. Cuenta citas por el día de la CITA. No depende de la fuente activa de consumos.
     *
     * Sin la agenda activada no hay nada guardado (o lo guardado quedó viejo): se responde vacío con
     * `cobertura.estado = null`, para que la pantalla diga «sin sincronizar» y no «0 incumplidas».
     */
    getIncumplidas(params: {
        mesIdx: number;
        anio: number;
        startDate?: string;
        endDate?: string;
        entidadId?: string;
        diaSemana?: number;
    }): Promise<IncumplidasResultado>;
    /**
     * Meses con datos, para el selector de Reportes.
     *
     * Se cachea como todo lo demás —y con el mismo prefijo de fuente— porque es
     * un agrupado sobre la tabla entera y lo pide cada carga de la pantalla.
     *
     * Con la agenda activa se suman los meses futuros que ya tienen citas (marcados
     * `futuro: true`, con 0 facturado): así se puede ver cuánto hay agendado antes
     * de que exista una sola atención. Esa parte NO se cachea: el horizonte cambia
     * con cada sincronización (cada 15 min) y la caché solo guarda lo del repositorio.
     */
    getMesesDisponibles(): Promise<MesDisponibleFila[]>;
}
export declare const reportesService: ReportesService;
export {};
//# sourceMappingURL=reportes.service.d.ts.map