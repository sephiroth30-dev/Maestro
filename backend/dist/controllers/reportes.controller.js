"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerReportesController = registerReportesController;
const zod_1 = require("zod");
const reportes_service_js_1 = require("../services/reportes.service.js");
const repo = __importStar(require("../repositories/reportes.repo.js"));
const honorarios_service_js_1 = require("../services/honorarios.service.js");
const prisma_js_1 = require("../config/prisma.js");
const ajustes_service_js_1 = require("../services/ajustes.service.js");
const liquidaciones_service_js_1 = require("../services/liquidaciones.service.js");
const auth_middleware_js_1 = require("../middlewares/auth.middleware.js");
const rbac_middleware_js_1 = require("../middlewares/rbac.middleware.js");
const auditoria_repo_js_1 = require("../repositories/auditoria.repo.js");
const redis_js_1 = require("../config/redis.js");
const fuente_activa_service_js_1 = require("../services/fuente-activa.service.js");
const agenda_ventana_js_1 = require("../services/agenda-ventana.js");
const periodo_admisiones_js_1 = require("../services/periodo-admisiones.js");
// ─── Constants ────────────────────────────────────────────────────────────────
const REPORTES_ROLES = ['ADMIN', 'GERENCIA', 'DIRECCION', 'FACTURACION', 'COORDINADORA', 'ADMISIONES'];
// ADMISIONES solo ve el mes en curso (hora de Colombia): ver periodo-admisiones.ts.
// ─── Zod schemas ──────────────────────────────────────────────────────────────
// Los valores por defecto se calculan por petición (no al cargar el módulo) y con
// la hora de Colombia: un proceso vivo al cambiar de mes seguiría con el mes viejo,
// y el reloj UTC del servidor adelanta el mes entre las 7 p. m. y las 11:59 p. m.
const mesAnioSchema = zod_1.z.object({
    mes_idx: zod_1.z
        .string()
        .optional()
        .transform((v) => (v ? parseInt(v, 10) : (0, agenda_ventana_js_1.mesAnioEnBogota)().mes))
        .pipe(zod_1.z.number().min(1).max(12)),
    anio: zod_1.z
        .string()
        .optional()
        .transform((v) => (v ? parseInt(v, 10) : (0, agenda_ventana_js_1.mesAnioEnBogota)().anio))
        .pipe(zod_1.z.number().min(2020).max(2100)),
});
const diaSemanaField = zod_1.z.string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : undefined))
    .pipe(zod_1.z.number().min(2).max(6).optional()); // MySQL DAYOFWEEK: 2=Lun … 6=Vie
const kpisQuerySchema = mesAnioSchema.extend({
    entidad_id: zod_1.z.string().optional(),
    start_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    end_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dia_semana: diaSemanaField,
});
const mesAnioDateSchema = mesAnioSchema.extend({
    start_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    end_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dia_semana: diaSemanaField,
});
const tendenciaQuerySchema = zod_1.z.object({
    meses: zod_1.z
        .string()
        .optional()
        .transform((v) => (v ? parseInt(v, 10) : 6))
        .pipe(zod_1.z.number().min(1).max(36)),
    // Un año concreto (p. ej. 2025). Si viene, `meses` se ignora y se devuelven los
    // meses de ESE año. Existe porque `meses` solo mira «los N más recientes» y
    // con histórico cargado no alcanza para ver un año antiguo.
    anio: zod_1.z
        .string()
        .optional()
        .transform((v) => (v ? parseInt(v, 10) : undefined))
        .pipe(zod_1.z.number().int().min(2000).max(2100).optional()),
});
const patchEntidadBodySchema = zod_1.z
    .object({
    nombre: zod_1.z.string().min(1).max(200).optional(),
    es_grupo_caja: zod_1.z.boolean().optional(),
    tipo: zod_1.z.enum(['EPS', 'ARL', 'CONVENIO', 'PARTICULAR', 'OTRO']).optional(),
    nombres_raw: zod_1.z.array(zod_1.z.string().min(1)).min(1).optional(),
})
    .refine((d) => d.nombre !== undefined || d.es_grupo_caja !== undefined || d.tipo !== undefined || d.nombres_raw !== undefined, { message: 'Se requiere al menos un campo: nombre, es_grupo_caja, tipo o nombres_raw' });
const crearEntidadFromRawBodySchema = zod_1.z.object({
    nombre: zod_1.z.string().min(1).max(200),
    tipo: zod_1.z.enum(['EPS', 'ARL', 'CONVENIO', 'PARTICULAR', 'OTRO']),
    nombre_raw: zod_1.z.string().min(1),
});
const presupuestoBodySchema = zod_1.z.object({
    anio: zod_1.z.number().int().min(2020).max(2100),
    mes: zod_1.z.number().int().min(1).max(12),
    monto: zod_1.z.number().positive(),
    notas: zod_1.z.string().optional(),
});
// ─── Controller registration ──────────────────────────────────────────────────
async function registerReportesController(fastify) {
    // GET /api/reportes/kpis
    fastify.get('/api/reportes/kpis', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = kpisQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol = request.user?.rol ?? '';
        const { mes_idx, anio, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol, parsed.data);
        const { entidad_id, dia_semana } = parsed.data;
        const result = await reportes_service_js_1.reportesService.getKpis({
            mesIdx: mes_idx,
            anio,
            entidadId: entidad_id,
            startDate: start_date ? new Date(start_date) : undefined,
            endDate: end_date ? new Date(end_date) : undefined,
            diaSemana: dia_semana,
        });
        return reply.send(result);
    });
    /**
     * GET /api/reportes/meses-disponibles
     *
     * Los meses que el selector de Reportes puede ofrecer. Antes esa lista se
     * calculaba en el navegador como "los seis anteriores a hoy", sin mirar los
     * datos: ofrecía meses vacíos y escondía el historial, que es justo lo que
     * hace falta para comparar contra el mismo mes del año pasado.
     */
    fastify.get('/api/reportes/meses-disponibles', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (_request, reply) => {
        const meses = await reportes_service_js_1.reportesService.getMesesDisponibles();
        return reply.send(meses);
    });
    /**
     * GET /api/reportes/agenda
     *
     * La parte AGENDADA de la proyección (citas pendientes valoradas con lo
     * facturado antes). Mismos parámetros que /kpis para que la proyección siga el
     * filtro aplicado. Devuelve solo lo agendado: lo atendido ya lo tiene la pantalla.
     *
     * ADMISIONES queda atado al mes en curso, como en los demás endpoints.
     */
    fastify.get('/api/reportes/agenda', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = kpisQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol = request.user?.rol ?? '';
        const { mes_idx, anio, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol, parsed.data);
        const result = await reportes_service_js_1.reportesService.getAgenda({
            mesIdx: mes_idx,
            anio,
            startDate: start_date,
            endDate: end_date,
            entidadId: parsed.data.entidad_id,
            diaSemana: parsed.data.dia_semana,
        });
        return reply.send(result);
    });
    /**
     * GET /api/reportes/incumplidas
     *
     * Citas incumplidas (estado I de Medifolios) por EPS, con los mismos parámetros que /kpis: siguen mes, rango,
     * entidad y día de la semana. ADMISIONES queda atado al mes en curso, como en los demás endpoints.
     */
    fastify.get('/api/reportes/incumplidas', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = kpisQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol = request.user?.rol ?? '';
        const { mes_idx, anio, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol, parsed.data);
        const result = await reportes_service_js_1.reportesService.getIncumplidas({
            mesIdx: mes_idx,
            anio,
            startDate: start_date,
            endDate: end_date,
            entidadId: parsed.data.entidad_id,
            diaSemana: parsed.data.dia_semana,
        });
        return reply.send(result);
    });
    // GET /api/reportes/entidades
    fastify.get('/api/reportes/entidades', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = mesAnioDateSchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol2 = request.user?.rol ?? '';
        const { mes_idx: mes_idx2, anio: anio2, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol2, parsed.data);
        const { dia_semana } = parsed.data;
        const result = await reportes_service_js_1.reportesService.getEntidades({
            mesIdx: mes_idx2,
            anio: anio2,
            startDate: start_date ? new Date(start_date) : undefined,
            endDate: end_date ? new Date(end_date) : undefined,
            diaSemana: dia_semana,
        });
        return reply.send(result);
    });
    // GET /api/reportes/cumplimiento/semanal
    fastify.get('/api/reportes/cumplimiento/semanal', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = mesAnioDateSchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol3 = request.user?.rol ?? '';
        const { mes_idx: mes_idx3, anio: anio3, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol3, parsed.data);
        const result = await reportes_service_js_1.reportesService.getCumplimientoSemanal({
            mesIdx: mes_idx3,
            anio: anio3,
            startDate: start_date ? new Date(start_date) : undefined,
            endDate: end_date ? new Date(end_date) : undefined,
        });
        return reply.send(result);
    });
    // GET /api/reportes/dias-semana
    fastify.get('/api/reportes/dias-semana', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = mesAnioDateSchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol4 = request.user?.rol ?? '';
        const { mes_idx: mes_idx4, anio: anio4, start_date: sd4, end_date: ed4 } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol4, parsed.data);
        const result = await reportes_service_js_1.reportesService.getDiasSemana({
            mesIdx: mes_idx4,
            anio: anio4,
            startDate: sd4 ? new Date(sd4) : undefined,
            endDate: ed4 ? new Date(ed4) : undefined,
        });
        return reply.send(result);
    });
    // GET /api/reportes/tendencia
    fastify.get('/api/reportes/tendencia', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const parsed = tendenciaQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const result = await reportes_service_js_1.reportesService.getTendencia({ meses: parsed.data.meses, anio: parsed.data.anio });
        return reply.send(result);
    });
    // GET /api/reportes/servicios
    fastify.get('/api/reportes/servicios', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (request, reply) => {
        const serviciosQuerySchema = mesAnioDateSchema.extend({
            entidad_id: zod_1.z.string().optional(),
        });
        const parsed = serviciosQuerySchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const userRol5 = request.user?.rol ?? '';
        const { mes_idx: mes_idx5, anio: anio5, start_date, end_date } = (0, periodo_admisiones_js_1.enforceAdmisionesPeriod)(userRol5, parsed.data);
        const { entidad_id, dia_semana } = parsed.data;
        const result = await reportes_service_js_1.reportesService.getServicios({
            mesIdx: mes_idx5,
            anio: anio5,
            startDate: start_date ? new Date(start_date) : undefined,
            endDate: end_date ? new Date(end_date) : undefined,
            entidadId: entidad_id,
            diaSemana: dia_semana,
        });
        return reply.send(result);
    });
    // GET /api/reportes/servicios/diagnostico (ADMIN — seed status + classification coverage)
    fastify.get('/api/reportes/servicios/diagnostico', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const diag = await repo.getServiciosDiagnostico();
        return reply.send(diag);
    });
    // GET /api/reportes/diagnostico (ADMIN — totals per connector per month for validation)
    fastify.get('/api/reportes/diagnostico', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.getDiagnosticoConectores();
        return reply.send(rows);
    });
    // GET /api/diagnostico/sin-servicio (ADMIN — unclassified service descriptions)
    fastify.get('/api/diagnostico/sin-servicio', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.getSinServicioDiagnostico();
        return reply.send(rows);
    });
    // POST /api/admin/reclasificar-servicios (ADMIN — re-run service classification on all atenciones)
    fastify.post('/api/admin/reclasificar-servicios', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const result = await repo.reclasificarServicios();
        (0, redis_js_1.flushReportesCache)();
        return reply.send(result);
    });
    // GET /api/profesionales (ADMIN — list all with specialty)
    fastify.get('/api/profesionales', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.listProfesionales();
        return reply.send(rows);
    });
    // POST /api/profesionales (ADMIN — create a new professional)
    fastify.post('/api/profesionales', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const body = request.body;
        const nombresRaw = (body.nombres_raw ?? [])
            .map((n) => String(n).trim().toUpperCase())
            .filter((n) => n.length > 0);
        if (nombresRaw.length === 0) {
            return reply.status(400).send({ error: 'Bad Request', message: 'Se requiere al menos un nombre en el sheet', statusCode: 400 });
        }
        const allowed = ['NEUROLOGIA', 'FISIATRIA', 'PEDIATRIA', 'OTRO', null, undefined];
        if (!allowed.includes(body.especialidad ?? null)) {
            return reply.status(400).send({ error: 'Bad Request', message: 'especialidad inválida', statusCode: 400 });
        }
        const especialidad = (body.especialidad ?? null);
        const nc = body.nombre_completo;
        const nombreCompleto = (typeof nc === 'string' && nc.trim() !== '') ? nc.trim() : null;
        const result = await repo.createProfesional(nombresRaw[0], nombreCompleto, especialidad, nombresRaw);
        return reply.status(201).send(result);
    });
    // GET /api/diagnostico/sin-profesional (ADMIN — unmatched professional names)
    fastify.get('/api/diagnostico/sin-profesional', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.getSinProfesionalDiagnostico();
        return reply.send(rows);
    });
    // POST /api/admin/reclasificar-profesionales (ADMIN — reassign profesional_id from nombres_raw)
    fastify.post('/api/admin/reclasificar-profesionales', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const result = await repo.reclasificarProfesionales();
        (0, redis_js_1.flushReportesCache)();
        return reply.send(result);
    });
    // PATCH /api/profesionales/:id (ADMIN — set especialidad and/or nombre_completo)
    fastify.patch('/api/profesionales/:id', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const { id } = request.params;
        const body = request.body;
        const fields = {};
        if ('especialidad' in body) {
            const allowed = ['NEUROLOGIA', 'FISIATRIA', 'PEDIATRIA', 'OTRO', null];
            if (!allowed.includes(body.especialidad ?? null)) {
                (0, redis_js_1.flushReportesCache)();
                return reply.status(400).send({ error: 'Bad Request', message: 'especialidad must be NEUROLOGIA, FISIATRIA, PEDIATRIA, OTRO or null', statusCode: 400 });
            }
            fields.especialidad = (body.especialidad ?? null);
        }
        if ('nombre_completo' in body) {
            const nc = body.nombre_completo;
            fields.nombre_completo = (typeof nc === 'string' && nc.trim() !== '') ? nc.trim() : null;
        }
        if ('es_nomina' in body) {
            fields.es_nomina = Boolean(body.es_nomina);
        }
        await repo.patchProfesional(id, fields);
        return reply.send({ ok: true });
    });
    // GET /api/diagnostico/sin-entidad (ADMIN — unmatched entity names breakdown)
    fastify.get('/api/diagnostico/sin-entidad', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const parsed = mesAnioDateSchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const { mes_idx, anio, start_date, end_date } = parsed.data;
        const rows = await repo.getSinEntidadDiagnostico(mes_idx, anio, start_date ? new Date(start_date) : undefined, end_date ? new Date(end_date) : undefined);
        return reply.send(rows);
    });
    // POST /api/diagnostico/sin-entidad/crear-entidad (ADMIN — create entity from unmatched raw name)
    fastify.post('/api/diagnostico/sin-entidad/crear-entidad', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const parsed = crearEntidadFromRawBodySchema.safeParse(request.body);
        if (!parsed.success) {
            (0, redis_js_1.flushReportesCache)();
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const { nombre, tipo, nombre_raw } = parsed.data;
        const result = await repo.createEntidadFromRaw(nombre, tipo, nombre_raw);
        return reply.status(201).send(result);
    });
    // GET /api/entidades (catalog for config UI — ADMIN only)
    fastify.get('/api/entidades', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.listEntidades();
        return reply.send(rows);
    });
    // PATCH /api/entidades/:id (toggle es_grupo_caja — ADMIN only)
    fastify.patch('/api/entidades/:id', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const { id } = request.params;
        const parsed = patchEntidadBodySchema.safeParse(request.body);
        if (!parsed.success) {
            (0, redis_js_1.flushReportesCache)();
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        await repo.patchEntidad(id, {
            nombre: parsed.data.nombre,
            es_grupo_caja: parsed.data.es_grupo_caja,
            tipo: parsed.data.tipo,
            nombres_raw: parsed.data.nombres_raw,
        });
        return reply.status(200).send({ ok: true });
    });
    // POST /api/entidades/reclasificar (re-match all atenciones against current nombres_raw — ADMIN only)
    fastify.post('/api/entidades/reclasificar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const result = await repo.reclasificarEntidades();
        (0, redis_js_1.flushReportesCache)();
        return reply.send(result);
    });
    // DELETE /api/entidades/:id (ADMIN only — nullifies atenciones so they can be reclassified)
    fastify.delete('/api/entidades/:id', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const { id } = request.params;
        const result = await repo.deleteEntidad(id);
        return reply.send(result);
    });
    // GET /api/servicios (catalog for config UI — ADMIN only)
    fastify.get('/api/servicios', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const rows = await repo.listServiciosCatalog();
        return reply.send(rows);
    });
    // PATCH /api/servicios/:id (update tipo_conteo and/or nombre_display — ADMIN only)
    fastify.patch('/api/servicios/:id', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const { id } = request.params;
        const body = request.body;
        const fields = {};
        if ('tipo_conteo' in body) {
            const parsed = zod_1.z.enum(['unidad', 'sesion']).safeParse(body.tipo_conteo);
            if (!parsed.success)
                return reply.status(400).send({ error: 'Bad Request', message: 'tipo_conteo must be unidad or sesion', statusCode: 400 });
            fields.tipo_conteo = parsed.data;
        }
        if ('nombre_display' in body) {
            const nd = body.nombre_display;
            fields.nombre_display = (typeof nd === 'string' && nd.trim() !== '') ? nd.trim() : null;
        }
        await repo.patchServicio(id, fields);
        (0, redis_js_1.flushReportesCache)();
        return reply.status(200).send({ ok: true });
    });
    // GET /api/diagnostico/servicio-agrupaciones (ADMIN — actual raw descriptions per service)
    fastify.get('/api/diagnostico/servicio-agrupaciones', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (_request, reply) => {
        const data = await repo.getServicioAgrupaciones();
        return reply.send(data);
    });
    // GET /api/reportes/presupuestos
    fastify.get('/api/reportes/presupuestos', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...REPORTES_ROLES)] }, async (_request, reply) => {
        const result = await repo.listPresupuestos();
        (0, redis_js_1.flushReportesCache)();
        return reply.send(result);
    });
    // POST /api/reportes/presupuestos (ADMIN only)
    fastify.post('/api/reportes/presupuestos', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN')] }, async (request, reply) => {
        const parsed = presupuestoBodySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.status(400).send({
                error: 'Bad Request',
                message: parsed.error.issues.map((i) => i.message).join(', '),
                statusCode: 400,
            });
        }
        const { anio, mes, monto, notas } = parsed.data;
        const result = await repo.upsertPresupuesto(anio, mes, monto, notas);
        return reply.status(200).send(result);
    });
    // GET /api/honorarios?mes_idx=1&anio=2026
    fastify.get('/api/honorarios', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'FACTURACION', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const parsed = mesAnioSchema.safeParse(request.query);
        if (!parsed.success) {
            return reply.status(400).send({ error: 'Bad Request', statusCode: 400 });
        }
        const { mes_idx, anio } = parsed.data;
        const result = await (0, honorarios_service_js_1.calcularHonorarios)(mes_idx, anio);
        return reply.send(result);
    });
    // GET /api/honorarios/contribucion?fecha_desde=2026-05-01&fecha_hasta=2026-05-31
    // Returns factured value per doctor (EPS vs Particular) for the given period
    fastify.get('/api/honorarios/contribucion', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'FACTURACION', 'GERENCIA', 'DIRECCION', 'RECURSOS_HUMANOS')] }, async (request, reply) => {
        const rangoQ = zod_1.z.object({
            fecha_desde: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            fecha_hasta: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        }).safeParse(request.query);
        if (!rangoQ.success)
            return reply.status(400).send({ error: 'Bad Request' });
        const [rows] = await prisma_js_1.pool.query(`SELECT
          COALESCE(p.nombre_completo, p.nombre)                                                          AS profesional_nombre,
          SUM(CASE WHEN e.tipo = 'PARTICULAR' THEN COALESCE(a.valor_bruto, 0) ELSE 0 END)               AS total_particular,
          SUM(CASE WHEN COALESCE(e.tipo,'') != 'PARTICULAR' THEN COALESCE(a.valor_bruto, 0) ELSE 0 END) AS total_entidad,
          SUM(COALESCE(a.valor_bruto, 0))                                                                AS total_bruto
        FROM atenciones a
        INNER JOIN profesionales p ON p.id = a.profesional_id
        LEFT  JOIN entidades     e ON e.id = a.entidad_id
        WHERE DATE(a.fecha_dia) BETWEEN ? AND ?
          AND a.profesional_id IS NOT NULL${(0, fuente_activa_service_js_1.sqlFiltroFuente)('a')[0]}
        GROUP BY p.id, COALESCE(p.nombre_completo, p.nombre)
        ORDER BY total_bruto DESC`, [rangoQ.data.fecha_desde, rangoQ.data.fecha_hasta, ...(0, fuente_activa_service_js_1.sqlFiltroFuente)()[1]]);
        return reply.send(rows.map((r) => ({
            profesional_nombre: r.profesional_nombre,
            total_particular: Number(r.total_particular),
            total_entidad: Number(r.total_entidad),
            total_bruto: Number(r.total_bruto),
        })));
    });
    // ─── Liquidaciones ────────────────────────────────────────────────────────
    const rangoSchema = zod_1.z.object({
        fecha_desde: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        fecha_hasta: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    });
    const HON_ROLES = ['ADMIN', 'FACTURACION', 'GERENCIA', 'DIRECCION', 'RECURSOS_HUMANOS'];
    // GET /api/liquidaciones?fecha_desde=2026-05-01&fecha_hasta=2026-05-31
    fastify.get('/api/liquidaciones', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const parsed = rangoSchema.safeParse(request.query);
        if (!parsed.success)
            return reply.status(400).send({ error: 'Bad Request' });
        const rows = await (0, liquidaciones_service_js_1.getLiquidacionesByPeriodo)(parsed.data.fecha_desde, parsed.data.fecha_hasta);
        return reply.send(rows);
    });
    // POST /api/liquidaciones/generar  { fecha_desde, fecha_hasta }
    fastify.post('/api/liquidaciones/generar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const parsed = rangoSchema.safeParse(request.body);
        if (!parsed.success)
            return reply.status(400).send({ error: 'Bad Request' });
        const user = request.user;
        const rows = await (0, liquidaciones_service_js_1.generarLiquidaciones)(parsed.data.fecha_desde, parsed.data.fecha_hasta);
        void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.LIQUIDACION_GENERADA, ip: request.ip, detalle: { fecha_desde: parsed.data.fecha_desde, fecha_hasta: parsed.data.fecha_hasta, count: rows.length } }).catch(() => { });
        return reply.status(200).send(rows);
    });
    // POST /api/liquidaciones/:id/aprobar
    fastify.post('/api/liquidaciones/:id/aprobar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        const liq = await (0, liquidaciones_service_js_1.aprobarLiquidacion)(id, user.sub);
        if (!liq)
            return reply.status(404).send({ error: 'No encontrada o ya aprobada' });
        void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.LIQUIDACION_APROBADA, entidadTipo: 'liquidacion', entidadId: id, ip: request.ip }).catch(() => { });
        return reply.send(liq);
    });
    // POST /api/liquidaciones/:id/pagar   { notas?: string }
    fastify.post('/api/liquidaciones/:id/pagar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        const body = zod_1.z.object({ notas: zod_1.z.string().optional() }).safeParse(request.body);
        const notas = body.success ? body.data.notas : undefined;
        const liq = await (0, liquidaciones_service_js_1.pagarLiquidacion)(id, user.sub, notas);
        if (!liq)
            return reply.status(404).send({ error: 'No encontrada o no está aprobada' });
        void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.LIQUIDACION_PAGADA, entidadTipo: 'liquidacion', entidadId: id, ip: request.ip, detalle: notas ? { notas } : undefined }).catch(() => { });
        return reply.send(liq);
    });
    // POST /api/liquidaciones/aprobar-lote  { ids: string[] }
    fastify.post('/api/liquidaciones/aprobar-lote', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const parsed = zod_1.z.object({ ids: zod_1.z.array(zod_1.z.string()).min(1) }).safeParse(request.body);
        if (!parsed.success)
            return reply.status(400).send({ error: 'Bad Request' });
        const user = request.user;
        await (0, liquidaciones_service_js_1.aprobarLote)(parsed.data.ids, user.sub);
        return reply.send({ ok: true });
    });
    // POST /api/liquidaciones/pagar-lote  { ids: string[] }
    fastify.post('/api/liquidaciones/pagar-lote', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const parsed = zod_1.z.object({ ids: zod_1.z.array(zod_1.z.string()).min(1) }).safeParse(request.body);
        if (!parsed.success)
            return reply.status(400).send({ error: 'Bad Request' });
        const user = request.user;
        await (0, liquidaciones_service_js_1.pagarLote)(parsed.data.ids, user.sub);
        return reply.send({ ok: true });
    });
    // POST /api/liquidaciones/:id/revertir  { razon: string }
    fastify.post('/api/liquidaciones/:id/revertir', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        const body = zod_1.z.object({ razon: zod_1.z.string().min(5, 'La razón es obligatoria (mín. 5 caracteres)') }).safeParse(request.body);
        if (!body.success)
            return reply.status(400).send({ error: body.error.issues[0].message });
        const liq = await (0, liquidaciones_service_js_1.revertirLiquidacion)(id, user.sub, body.data.razon);
        if (!liq)
            return reply.status(404).send({ error: 'No encontrada o ya está en estado PAGADO' });
        void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.LIQUIDACION_REVERTIDA, entidadTipo: 'liquidacion', entidadId: id, ip: request.ip, detalle: { razon: body.data.razon } }).catch(() => { });
        return reply.send(liq);
    });
    // ─── Ajustes manuales ────────────────────────────────────────────────────
    const ajusteBodySchema = zod_1.z.object({
        categoria: zod_1.z.string().min(2),
        descripcion: zod_1.z.string().min(3).max(255),
        cantidad: zod_1.z.number().int().min(-999).max(999).refine(n => n !== 0, 'La cantidad no puede ser cero'),
        valor_unitario: zod_1.z.number().min(1),
        justificacion: zod_1.z.string().min(10, 'Justificación mínimo 10 caracteres'),
        referencia_doc: zod_1.z.string().max(255).optional(),
    });
    // GET /api/liquidaciones/:id/ajustes
    fastify.get('/api/liquidaciones/:id/ajustes', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const { id } = request.params;
        const ajustes = await (0, ajustes_service_js_1.getAjustesByLiquidacion)(id);
        return reply.send(ajustes);
    });
    // POST /api/liquidaciones/:id/ajustes  — crear ajuste
    fastify.post('/api/liquidaciones/:id/ajustes', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        const parsed = ajusteBodySchema.safeParse(request.body);
        if (!parsed.success)
            return reply.status(400).send({ error: parsed.error.issues[0].message });
        try {
            const ajuste = await (0, ajustes_service_js_1.crearAjusteLiquidacion)(id, user.sub, parsed.data);
            void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.AJUSTE_CREADO, entidadTipo: 'ajuste', entidadId: ajuste.id, ip: request.ip, detalle: { liquidacionId: id, categoria: parsed.data.categoria } }).catch(() => { });
            return reply.status(201).send(ajuste);
        }
        catch (e) {
            const err = e;
            return reply.status(err.statusCode ?? 500).send({ error: err.message });
        }
    });
    // POST /api/ajustes/:id/autorizar
    fastify.post('/api/ajustes/:id/autorizar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        try {
            const ajuste = await (0, ajustes_service_js_1.autorizarAjusteLiquidacion)(id, user.sub);
            void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.AJUSTE_AUTORIZADO, entidadTipo: 'ajuste', entidadId: id, ip: request.ip }).catch(() => { });
            return reply.send(ajuste);
        }
        catch (e) {
            const err = e;
            return reply.status(err.statusCode ?? 500).send({ error: err.message });
        }
    });
    // POST /api/ajustes/:id/rechazar  { motivo }
    fastify.post('/api/ajustes/:id/rechazar', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)('ADMIN', 'GERENCIA', 'DIRECCION')] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        const body = zod_1.z.object({ motivo: zod_1.z.string().min(5) }).safeParse(request.body);
        if (!body.success)
            return reply.status(400).send({ error: 'Motivo requerido' });
        try {
            const ajuste = await (0, ajustes_service_js_1.rechazarAjusteLiquidacion)(id, user.sub, body.data.motivo);
            void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.AJUSTE_RECHAZADO, entidadTipo: 'ajuste', entidadId: id, ip: request.ip, detalle: { motivo: body.data.motivo } }).catch(() => { });
            return reply.send(ajuste);
        }
        catch (e) {
            const err = e;
            return reply.status(err.statusCode ?? 500).send({ error: err.message });
        }
    });
    // DELETE /api/ajustes/:id
    fastify.delete('/api/ajustes/:id', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const { id } = request.params;
        const user = request.user;
        try {
            await (0, ajustes_service_js_1.eliminarAjusteLiquidacion)(id, user.sub);
            void auditoria_repo_js_1.auditoriaRepo.insert({ usuarioId: user.sub, accion: auditoria_repo_js_1.ACCION.AJUSTE_ELIMINADO, entidadTipo: 'ajuste', entidadId: id, ip: request.ip }).catch(() => { });
            return reply.send({ ok: true });
        }
        catch (e) {
            const err = e;
            return reply.status(err.statusCode ?? 500).send({ error: err.message });
        }
    });
    // GET /api/liquidaciones/:id/pdf
    fastify.get('/api/liquidaciones/:id/pdf', { preHandler: [auth_middleware_js_1.requireAuth, (0, rbac_middleware_js_1.requireRole)(...HON_ROLES)] }, async (request, reply) => {
        const { id } = request.params;
        try {
            const buf = await (0, liquidaciones_service_js_1.generarPDFLiquidacion)(id);
            return reply
                .header('Content-Type', 'application/pdf')
                .header('Content-Disposition', `attachment; filename="honorarios-${id.substring(0, 8)}.pdf"`)
                .send(buf);
        }
        catch {
            return reply.status(404).send({ error: 'Liquidación no encontrada' });
        }
    });
}
//# sourceMappingURL=reportes.controller.js.map