import { execFileSync } from 'node:child_process';

export const API_URL = 'http://localhost:3180/api/v1';
export const PASSWORD = 'QaVet2026';

const composeFile = '../qa/staging/docker-compose.staging.yml';
const tokens = new Map<string, string>();

export type ApiResult = { status: number; body: any };

export async function api(method: string, path: string, options: { token?: string; body?: unknown } = {}): Promise<ApiResult> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      connection: 'close',
      ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  const text = await response.text();
  let body: any = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { status: response.status, body };
}

export async function loginAs(email: string): Promise<string> {
  const cached = tokens.get(email);
  if (cached) return cached;
  const response = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
  if (response.status !== 200 || !response.body?.data?.accessToken) {
    throw new Error(`No se pudo iniciar sesión como ${email}: ${response.status} ${JSON.stringify(response.body)}`);
  }
  const token = response.body.data.accessToken as string;
  tokens.set(email, token);
  return token;
}

export function clearLoginCache(): void {
  tokens.clear();
}

export async function permissionsOf(token: string): Promise<string[]> {
  const response = await api('GET', '/auth/me', { token });
  if (response.status !== 200) throw new Error(`No se pudo consultar /auth/me: ${response.status}`);
  return (response.body?.data?.user?.permissions ?? []) as string[];
}

function compose(...args: string[]): string {
  return execFileSync('docker', ['compose', '-f', composeFile, ...args], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function psql(sql: string): string {
  return compose('exec', '-T', 'postgres', 'psql', '-U', 'vetmanage', '-d', 'vet_manage_staging', '-p', '56432', '-tAc', sql);
}

export function psqlJson<T = any>(sql: string): T | null {
  const value = psql(sql);
  return value ? (JSON.parse(value) as T) : null;
}

export function psqlNumber(sql: string): number {
  return Number(psql(sql) || '0');
}

export function restoreStaging(): void {
  execFileSync('bash', ['../qa/staging/scripts/restore-staging.sh'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export function applyHu56Overrides(): void {
  compose(
    'exec',
    '-T',
    'postgres',
    'psql',
    '-v',
    'ON_ERROR_STOP=1',
    '-U',
    'vetmanage',
    '-d',
    'vet_manage_staging',
    '-p',
    '56432',
    '-f',
    '/qa-seed/qa-seed-hu56-overrides.sql',
  );
}

export function literal(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function userId(email: string): string {
  return psql(
    `SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.email = ${literal(email)} LIMIT 1`,
  );
}

export function clientId(email: string): string {
  return psql(
    `SELECT c.id FROM clients c JOIN persons p ON p.id = c.person_id WHERE p.email = ${literal(email)} LIMIT 1`,
  );
}

export function speciesId(name: string): string {
  return psql(`SELECT id FROM species WHERE name = ${literal(name)} LIMIT 1`);
}

export function breedId(name: string): string {
  return psql(`SELECT id FROM breeds WHERE name = ${literal(name)} LIMIT 1`);
}

export function roleId(name: string): string {
  return psql(`SELECT id FROM roles WHERE name = ${literal(name)} LIMIT 1`);
}

export function auditOf(where: string): any {
  return psqlJson(
    `SELECT coalesce(jsonb_build_object('action', action, 'module', module, 'userId', user_id, 'role', role,
      'previousValue', previous_value, 'newValue', new_value)::text, '')
     FROM audit_logs WHERE ${where} ORDER BY occurred_at DESC LIMIT 1`,
  );
}

export function auditCount(where: string): number {
  return psqlNumber(`SELECT count(*) FROM audit_logs WHERE ${where}`);
}
