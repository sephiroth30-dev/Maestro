/**
 * `AGENDA_MESES_ADELANTE` en la configuración: opcional, entero 1–12, por defecto 6.
 * Un valor mal escrito NO debe tirar la app (no hay `process.exit`).
 */

jest.mock('dotenv', () => ({ __esModule: true, default: { config: jest.fn() } }));

const BASE = {
  DATABASE_URL: 'mysql://u:p@localhost:3306/db',
  JWT_SECRET: 'x'.repeat(40),
};

function cargarEnv(valor: string | undefined): number {
  const anterior = { ...process.env };
  try {
    process.env = { ...BASE } as NodeJS.ProcessEnv;
    if (valor !== undefined) process.env['AGENDA_MESES_ADELANTE'] = valor;
    let resultado = -1;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      resultado = (require('../../src/config/env') as { env: { AGENDA_MESES_ADELANTE: number } }).env.AGENDA_MESES_ADELANTE;
    });
    return resultado;
  } finally {
    process.env = anterior;
  }
}

describe('env.AGENDA_MESES_ADELANTE', () => {
  let exit: jest.SpyInstance;
  beforeEach(() => { exit = jest.spyOn(process, 'exit').mockImplementation((() => { throw new Error('exit'); }) as never); });
  afterEach(() => exit.mockRestore());

  it('sin definir o vacío → 6', () => {
    expect(cargarEnv(undefined)).toBe(6);
    expect(cargarEnv('')).toBe(6);
    expect(cargarEnv('   ')).toBe(6);
  });

  it('un entero entre 1 y 12 se respeta', () => {
    expect(cargarEnv('6')).toBe(6);
    expect(cargarEnv('1')).toBe(1);
    expect(cargarEnv('12')).toBe(12);
  });

  it('fuera de rango o no numérico → 6, sin tirar la app', () => {
    for (const malo of ['0', '13', '-1', 'abc', '6.5']) expect(cargarEnv(malo)).toBe(6);
    expect(exit).not.toHaveBeenCalled();
  });
});
