import {
  PublicClientApplication,
  InteractionRequiredAuthError,
} from "@azure/msal-browser";
const env = import.meta.env;
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const authConfigured =
  guid.test(env.VITE_ENTRA_TENANT_ID ?? "") &&
  guid.test(env.VITE_ENTRA_SPA_CLIENT_ID ?? "") &&
  /^api:\/\/.+\/.+$/.test(env.VITE_ENTRA_API_SCOPE ?? "");
const scopes = [env.VITE_ENTRA_API_SCOPE ?? ""];
const msal = authConfigured
  ? new PublicClientApplication({
      auth: {
        clientId: env.VITE_ENTRA_SPA_CLIENT_ID,
        authority: `https://login.microsoftonline.com/${env.VITE_ENTRA_TENANT_ID}`,
        redirectUri: `${window.location.origin}/redirect.html`,
        postLogoutRedirectUri: window.location.origin,
      },
      cache: { cacheLocation: "sessionStorage" },
    })
  : undefined;
let initialization: Promise<boolean> | undefined;
export function initializeAuth(): Promise<boolean> {
  return (initialization ??= initializeOnce());
}
async function initializeOnce(): Promise<boolean> {
  if (!msal) return false;
  await msal.initialize();
  const result = await msal.handleRedirectPromise();
  if (result) msal.setActiveAccount(result.account);
  return !!msal.getActiveAccount();
}
export async function login(): Promise<void> {
  if (!msal) throw new Error("Přihlášení není nakonfigurováno.");
  await msal.loginRedirect({ scopes });
}
export async function logout(): Promise<void> {
  await msal?.logoutRedirect();
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!msal?.getActiveAccount()) throw new Error("Přihlaste se znovu.");
  let token: string;
  try {
    token = (
      await msal.acquireTokenSilent({
        scopes,
        account: msal.getActiveAccount()!,
      })
    ).accessToken;
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) {
      await msal.acquireTokenRedirect({ scopes });
    }
    throw new Error("Relace vypršela. Přihlaste se znovu.");
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
    signal: init.signal ?? AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error(
      (
        {
          400: "Zkontrolujte zadané údaje.",
          401: "Přihlaste se znovu.",
          403: "Pro tuto operaci nemáte oprávnění.",
          404: "Záznam není dostupný.",
          413: "Požadavek je příliš velký. Uložte méně položek najednou.",
          429: "Příliš mnoho požadavků. Počkejte chvíli a opakujte akci.",
          503: "Služba není dočasně dostupná.",
          409: "Záznam se změnil nebo operace porušuje pravidla. Obnovte seznam.",
        } as Record<number, string>
      )[response.status] ?? "Operaci se nepodařilo dokončit. Zkuste to znovu.",
    );
  return response.json() as Promise<T>;
}
