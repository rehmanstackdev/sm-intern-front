'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { checkAdminSession, loginAdmin } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void checkAdminSession()
      .then((authenticated) => {
        if (active && authenticated) router.replace('/');
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to check your session.');
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginAdmin(identifier, password);
      router.replace('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-4">
        <Card className="w-full max-w-md space-y-4 p-7 sm:p-9" role="status" aria-label="Checking admin session">
          <Skeleton className="mx-auto h-16 w-40" />
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-4 py-10">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <div className="mb-8 flex justify-center">
          <img src="/logo.jpeg" alt="Soft Motive" className="h-14 w-auto sm:h-16" />
        </div>
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-[#7510a8] text-white">
          <LockKeyhole className="h-5 w-5" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7510a8]">
          Admin workspace
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sign in with your admin account to manage contracts.
        </p>
        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <form className="mt-6 space-y-4" onSubmit={(event) => void handleLogin(event)}>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Email or username
            <Input
              autoComplete="username"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Password
            <Input
              autoComplete="current-password"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <Button className="w-full" type="submit" disabled={submitting}>
            {submitting && <Skeleton className="h-4 w-4 rounded-full" />}
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
