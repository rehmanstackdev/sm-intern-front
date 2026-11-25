export type Contract = {
  id: string;
  title: string;
  recipientName: string;
  internDateOfBirth?: string | null;
  recipientEmail?: string;
  content: string;
  internshipPosition?: string;
  internshipStartDate?: string;
  internshipEndDate?: string;
  workSchedule?: string;
  compensationTerms?: string;
  status: 'pending' | 'signed';
  createdAt?: string;
  tokenExpiresAt?: string;
  signedAt?: string | null;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
const ADMIN_SESSION_CACHE_KEY = 'soft-motive-admin-session';

function cacheAdminSession(authenticated: boolean) {
  if (typeof window === 'undefined') return;
  if (authenticated) {
    window.sessionStorage.setItem(ADMIN_SESSION_CACHE_KEY, 'authenticated');
  } else {
    window.sessionStorage.removeItem(ADMIN_SESSION_CACHE_KEY);
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function readError(response: Response) {
  const body = await response.json().catch(() => null);
  const message = body?.message;
  return Array.isArray(message)
    ? message.join(', ')
    : message ?? `Request failed (${response.status}).`;
}

async function ensureOk(response: Response) {
  if (!response.ok) {
    if (response.status === 401) cacheAdminSession(false);
    throw new ApiError(await readError(response), response.status);
  }
}

export async function loginAdmin(username: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  await ensureOk(response);
  cacheAdminSession(true);
}

export async function checkAdminSession(): Promise<boolean> {
  if (
    typeof window !== 'undefined' &&
    window.sessionStorage.getItem(ADMIN_SESSION_CACHE_KEY) === 'authenticated'
  ) {
    return true;
  }

  const response = await fetch(`${API_URL}/auth/session`, {
    credentials: 'include',
    cache: 'no-store',
  });
  await ensureOk(response);
  const result = (await response.json()) as { authenticated: boolean };
  cacheAdminSession(result.authenticated);
  return result.authenticated;
}

export async function logoutAdmin() {
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  await ensureOk(response);
  cacheAdminSession(false);
}

export async function fetchContracts(): Promise<Contract[]> {
  const response = await fetch(`${API_URL}/contracts`, {
    credentials: 'include',
    cache: 'no-store',
  });
  await ensureOk(response);
  return response.json();
}

export async function deleteContract(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/contracts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await ensureOk(response);
}

export async function fetchCompanySignature(): Promise<{ signatureDataUrl: string | null }> {
  const response = await fetch(`${API_URL}/contracts/company-signature`, {
    credentials: 'include',
    cache: 'no-store',
  });
  await ensureOk(response);
  return response.json();
}

export async function saveCompanySignature(signatureDataUrl: string): Promise<{ warning?: string }> {
  const response = await fetch(`${API_URL}/contracts/company-signature`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ signatureDataUrl }),
  });
  await ensureOk(response);
  return response.json();
}

export async function deleteCompanySignature(): Promise<void> {
  const response = await fetch(`${API_URL}/contracts/company-signature`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await ensureOk(response);
}

export async function createContract(
  input: Pick<
    Contract,
    | 'title'
    | 'recipientName'
    | 'internDateOfBirth'
    | 'recipientEmail'
    | 'content'
    | 'internshipPosition'
    | 'internshipStartDate'
    | 'internshipEndDate'
    | 'workSchedule'
    | 'compensationTerms'
  >,
) {
  const response = await fetch(`${API_URL}/contracts`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });
  await ensureOk(response);
  return (await response.json()) as {
    contract: Contract;
    signingUrl: string;
    emailSent: boolean;
    emailError?: string;
  };
}

export async function fetchPublicContract(token: string) {
  const response = await fetch(`${API_URL}/contracts/public/${encodeURIComponent(token)}`, {
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json() as Promise<Contract>;
}

export async function submitSignature(
  token: string,
  input: {
    signatureDataUrl: string;
    cnicFrontDataUrl: string;
    cnicBackDataUrl: string;
  },
) {
  const response = await fetch(
    `${API_URL}/contracts/public/${encodeURIComponent(token)}/sign`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json() as Promise<{ status: 'signed'; signedAt: string }>;
}

export async function downloadSignedLetter(token: string): Promise<Blob> {
  const response = await fetch(
    `${API_URL}/contracts/public/${encodeURIComponent(token)}/download`,
    { cache: 'no-store' },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.blob();
}
