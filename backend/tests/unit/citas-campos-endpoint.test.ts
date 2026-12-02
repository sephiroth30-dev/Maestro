import Fastify, { type FastifyInstance } from 'fastify';

/**
 * GET /api/admin/diagnostico/citas-campos con el conector, el candado y la red
 * simulados: ADMIN requerido, 409 sin esperar si el candado está ocupado, UNA sola
 * petición, candado liberado siempre, y ningún valor de paciente en la respuesta.
 */

jest.mock('../../src/config/logger', () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } }));
jest.mock('../../src/middlewares/auth.middleware', () => ({
  // La autenticación real verifica un JWT; aquí el rol sale de una cabecera de prueba.
  requireAuth: async (req: { headers: Record<string, string | undefined>; authenticatedUser: unknown }) => {
    req.authenticatedUser = { id: 'u1', email: 'a@b.c', rol: req.headers['x-rol'] ?? 'ADMIN' };
  },
}));
jest.mock('../../src/repositories/conectores.repo', () => ({ conectoresRepo: { findAllActive: jest.fn() } }));
jest.mock('../../src/repositories/agenda.repo', () => ({}));
jest.mock('../../src/repositories/incumplidas.repo', () => ({}));
jest.mock('../../src/services/agenda-backtest.service', () => ({ iniciarBacktest: jest.fn() }));
jest.mock('../../src/services/connector.service', () => ({ connectorService: { getById: jest.fn() } }));
jest.mock('../../src/services/sync-lock.service', () => ({ adquirirCandadoSync: jest.fn() }));
jest.mock('../../src/services/citas-sync.service', () => ({
  agendaActiva: jest.fn(),
  sincronizarCitasConCandado: jest.fn(),
  configAgenda: jest.fn(),
  pedirCitasCrudas: jest.fn(),
}));

import { agendaRoutes } from '../../src/controllers/agenda.controller';
import { adquirirCandadoSync } from '../../src/services/sync-lock.service';
import { agendaActiva, configAgenda, pedirCitasCrudas } from '../../src/services/citas-sync.service';
import { conectoresRepo } from '../../src/repositories/conectores.repo';
import { connectorService } from '../../src/services/connector.service';

const candadoMock = adquirirCandadoSync as jest.Mock;
const pedirMock = pedirCitasCrudas as jest.Mock;
const configMock = configAgenda as jest.Mock;

let app: FastifyInstance;
const URL = '/api/admin/diagnostico/citas-campos';
const liberar = jest.fn();

beforeAll(async () => {
  app = Fastify();
  await app.register(agendaRoutes, { prefix: '/api' });
  await app.ready();
});
afterAll(async () => { await app.close(); });
beforeEach(() => {
  // jest.config tiene `resetMocks: true`: cada prueba vuelve a armar sus simulacros.
  (conectoresRepo.findAllActive as jest.Mock).mockResolvedValue([{ id: 'c1', nombre: 'Medifolios', tipo: 'REST_API', config: { agenda: { activo: true } } }]);
  (connectorService.getById as jest.Mock).mockResolvedValue({ id: 'c1', nombre: 'Medifolios', tipo: 'REST_API', config: {} });
  (agendaActiva as jest.Mock).mockReturnValue(true);
  liberar.mockResolvedValue(undefined);
  candadoMock.mockResolvedValue({ liberar });
  configMock.mockReturnValue({ endpointCitas: 'citas/listar', endpointConvenios: 'catalogos/convenios' });
  pedirMock.mockResolvedValue([
    { codAsignacion: 1, estadoCita: { codEstado: 'I' }, paciente: { nombre: 'MARIA PEREZ' }, observacion: 'cita reprogramada' },
  ]);
});

describe('GET /api/admin/diagnostico/citas-campos', () => {
  it('exige ADMIN: otro rol recibe 403 y no se toca ni el candado ni la red', async () => {
    const r = await app.inject({ method: 'GET', url: URL, headers: { 'x-rol': 'GERENCIA' } });
    expect(r.statusCode).toBe(403);
    expect(candadoMock).not.toHaveBeenCalled();
    expect(pedirMock).not.toHaveBeenCalled();
  });

  it('candado ocupado: 409 con el mensaje acordado, sin esperar ni pedir nada', async () => {
    candadoMock.mockResolvedValue(null);
    const r = await app.inject({ method: 'GET', url: URL });
    expect(r.statusCode).toBe(409);
    expect(r.json().message).toBe('Hay una sincronización en curso; inténtalo en unos minutos');
    expect(candadoMock).toHaveBeenCalledTimes(1);
    expect(pedirMock).not.toHaveBeenCalled();
  });

  it('hace UNA petición con el estado y el rango pedidos, libera el candado y no filtra datos de pacientes', async () => {
    const r = await app.inject({ method: 'GET', url: `${URL}?estado=c&dias=7&limite=50` });
    expect(r.statusCode).toBe(200);
    expect(pedirMock).toHaveBeenCalledTimes(1);
    const [, , filtros, limite] = pedirMock.mock.calls[0]!;
    expect(filtros).toMatchObject({ estadoCita: 'C' });
    expect(filtros.fechaInicial < filtros.fechaFinal).toBe(true);
    expect(limite).toBe(50);
    expect(liberar).toHaveBeenCalledTimes(1);

    const cuerpo = r.json();
    expect(cuerpo).toMatchObject({ estado: 'C', totalFilas: 1, coincidenciasReprogramacion: [{ ruta: 'observacion', filas: 1 }] });
    expect(cuerpo.rango.desde).toBe(filtros.fechaInicial);
    expect(typeof cuerpo.ejecutadoEn).toBe('string');
    expect(r.body).not.toMatch(/MARIA|PEREZ|reprogramada/);
  });

  it('si la petición falla: 502 con el mensaje y el candado se libera igual', async () => {
    pedirMock.mockRejectedValue(new Error('REST API error: HTTP 403 Forbidden — sin permiso'));
    const r = await app.inject({ method: 'GET', url: URL });
    expect(r.statusCode).toBe(502);
    expect(r.json().message).toContain('HTTP 403');
    expect(liberar).toHaveBeenCalledTimes(1);
  });

  it('parámetros inválidos: 400 sin tocar el candado', async () => {
    const r = await app.inject({ method: 'GET', url: `${URL}?estado=Z` });
    expect(r.statusCode).toBe(400);
    expect(candadoMock).not.toHaveBeenCalled();
  });

  it('agenda no activada en el conector: 400 y se libera el candado', async () => {
    configMock.mockReturnValue(null);
    const r = await app.inject({ method: 'GET', url: URL });
    expect(r.statusCode).toBe(400);
    expect(pedirMock).not.toHaveBeenCalled();
    expect(liberar).toHaveBeenCalledTimes(1);
  });
});
