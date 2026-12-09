import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const API_URL = 'http://localhost:3180/api/v1';
export const PASSWORD = 'QaVet2026';
export const JWT_SECRET = 'vetmanage-staging-jwt-secret-qa-sprint-1-0123456789';
export const STAGING_DB = 'vet_manage_staging';

const composeFile = '../qa/staging/docker-compose.staging.yml';
const tokens = new Map<string, string>();
const evidenceDataDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  `../../../../qa/${process.env.QA_API_SPRINT ?? 'sprint-2'}/reports/api/evidencias/data`,
);

type ApiEvidenceCall = {
  method: string;
  path: string;
  status: number | null;
  durationMs: number;
  request: { body?: unknown };
  response: { body?: unknown };
  error?: string;
};

type ApiEvidenceCheck = {
  name: string;
  passed: boolean;
  detail?: string;
};

let apiEvidenceCalls: ApiEvidenceCall[] = [];
let apiEvidenceChecks: ApiEvidenceCheck[] = [];

export function initApiEvidence(): void {
  rmSync(evidenceDataDir, { recursive: true, force: true });
  mkdirSync(evidenceDataDir, { recursive: true });
}

export function beginApiEvidence(): void {
  apiEvidenceCalls = [];
  apiEvidenceChecks = [];
}

export function addApiEvidenceCheck(name: string, passed: boolean, detail?: unknown): void {
  const text = detail === undefined ? undefined : typeof detail === 'string' ? detail : JSON.stringify(sanitize(detail), null, 2);
  apiEvidenceChecks.push({ name, passed, ...(text ? { detail: text } : {}) });
}

export function writeApiEvidence(testName: string): void {
  const cp = /(CP-\d{3})/.exec(testName)?.[1];
  if (!cp) return;
  mkdirSync(evidenceDataDir, { recursive: true });
  writeFileSync(
    join(evidenceDataDir, `${cp}.json`),
    JSON.stringify(
      {
        cp,
        testName,
        generatedAt: new Date().toISOString(),
        checks: apiEvidenceChecks,
        calls: apiEvidenceCalls,
      },
      null,
      2,
    ),
  );
}

export type ApiResult = { status: number; body: any };

export async function api(method: string, path: string, options: { token?: string; body?: unknown } = {}): Promise<ApiResult> {
  const startedAt = Date.now();
  const requestBody = options.body === undefined ? undefined : sanitize(options.body);
  try {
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
    apiEvidenceCalls.push({
      method,
      path,
      status: response.status,
      durationMs: Date.now() - startedAt,
      request: { body: requestBody },
      response: { body: sanitize(body) },
    });
    return { status: response.status, body };
  } catch (error) {
    apiEvidenceCalls.push({
      method,
      path,
      status: null,
      durationMs: Date.now() - startedAt,
      request: { body: requestBody },
      response: { body: null },
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

function sanitize(value: any): any {
  if (typeof value === 'string') {
    return value.length > 8000 ? `${value.slice(0, 8000)}…[truncado]` : value;
  }
  if (Array.isArray(value)) return value.map((item) => sanitize(item));
  if (value && typeof value === 'object') {
    const secretKeys = new Set(['password', 'currentpassword', 'newpassword', 'confirmpassword', 'accesstoken', 'refreshtoken', 'token', 'authorization']);
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, secretKeys.has(key.toLowerCase()) ? '[REDACTED]' : sanitize(item)]),
    );
  }
  return value;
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
  return psqlDatabase(STAGING_DB, sql);
}

export function psqlDatabase(database: string, sql: string): string {
  return postgresCommand('psql', ['-U', 'vetmanage', '-h', '127.0.0.1', '-d', database, '-p', '56432', '-tAc', sql]);
}

export function psqlDatabaseJson<T = any>(database: string, sql: string): T | null {
  const value = psqlDatabase(database, sql);
  return value ? (JSON.parse(value) as T) : null;
}

export function postgresCommand(command: string, args: string[]): string {
  return compose('exec', '-T', 'postgres', command, ...args);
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

export function jwtPayload(token: string): any {
  const [, payload] = token.split('.');
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
}

function signJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function expiredJwt(token: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = { ...jwtPayload(token), iat: now - 7200, exp: now - 3600 };
  return signJwt(payload);
}

export function tamperedJwt(token: string): string {
  const last = token.slice(-1);
  return `${token.slice(0, -1)}${last === 'a' ? 'b' : 'a'}`;
}

export function databaseSnapshot(): unknown {
  return psqlJson(
    `SELECT jsonb_build_object(
      'persons', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'phone', phone,
        'address', address, 'firstName', first_name, 'lastName', last_name) ORDER BY id), '[]'::jsonb) FROM persons),
      'clients', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'status', status,
        'reason', deactivation_reason) ORDER BY id), '[]'::jsonb) FROM clients),
      'users', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'status', status,
        'reason', deactivation_reason, 'personId', person_id) ORDER BY id), '[]'::jsonb) FROM users),
      'species', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'isActive', is_active) ORDER BY id), '[]'::jsonb) FROM species),
      'breeds', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'isActive', is_active) ORDER BY id), '[]'::jsonb) FROM breeds),
      'rolePermissions', (SELECT coalesce(jsonb_agg(jsonb_build_object('roleId', role_id, 'permissionId', permission_id)
        ORDER BY role_id, permission_id), '[]'::jsonb) FROM role_permissions)
    )::text`,
  );
}

export function tableCount(database: string, table: string): number {
  return Number(psqlDatabase(database, `SELECT count(*) FROM ${table}`) || '0');
}

export function tableChecksum(database: string, table: string, columns: string[]): string {
  return psqlDatabase(
    database,
    `SELECT coalesce(md5(string_agg(concat_ws('|', ${columns.map((column) => `"${column}"`).join(', ')}), E'\\n' ORDER BY id)), '') FROM ${table}`,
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
