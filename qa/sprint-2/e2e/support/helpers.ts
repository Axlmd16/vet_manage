import { expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export const evidence = (name: string) => fileURLToPath(new URL(`../../reports/e2e/evidencias/${name}.png`, import.meta.url));

export const PASSWORD = 'QaVet2026';
export const API_URL = process.env.QA_API_URL ?? 'http://localhost:3180/api/v1';
export const MAILPIT_URL = process.env.QA_MAILPIT_URL ?? 'http://localhost:59025';

export const USERS = {
  admin: 'qa.admin@vetmanage.test',
  manager: 'qa.gerente@vetmanage.test',
  veterinarian: 'qa.veterinario@vetmanage.test',
  technician: 'qa.tecnico@vetmanage.test',
  receptionist: 'qa.recepcion@vetmanage.test',
  cashier: 'qa.cajero@vetmanage.test',
  warehouse: 'qa.bodeguero@vetmanage.test',
  clientUser: 'qa.cliente@vetmanage.test',
  carlos: 'qa.cperez@vetmanage.test',
  luis: 'qa.lrios@vetmanage.test',
  inactive: 'qa.inactivo@vetmanage.test',
  temporary: 'qa.temporal@vetmanage.test',
  carlosPermisos: 'qa.carlos.permisos@vetmanage.test',
  anaCorreo: 'ana@correo.com',
  luisTorresActive: 'qa.luis.torres@vetmanage.test',
  luisTorresInactive: 'qa.luis.torres.inactivo@vetmanage.test',
  luisTorresDeactivated: 'qa.luis.torres.baja@vetmanage.test',
  anaRuizDual: 'qa.ana.ruiz.dual@vetmanage.test',
} as const;

export async function fillLogin(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.context().clearCookies();
  await page.goto('/login');
  await expect(page.locator('#login-email')).toBeVisible();
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

export const toast = (page: Page) => page.locator('.toast-region');

export async function mailsTo(address: string): Promise<number> {
  const response = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${address}"`)}`);
  return (await response.json()).messages_count as number;
}

export async function apiLogin(email: string): Promise<string> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  return (await response.json()).data.accessToken as string;
}

export async function apiGet<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { headers: { authorization: `Bearer ${token}` } });
  return (await response.json()).data as T;
}
