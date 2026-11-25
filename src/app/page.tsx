'use client';

import {
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Copy,
  FileCheck2,
  FilePlus2,
  Files,
  LayoutDashboard,
  Menu,
  Send,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ApiError,
  checkAdminSession,
  createContract,
  fetchContracts,
  logoutAdmin,
  type Contract,
} from '@/lib/api';

const initialForm = {
  title: 'Internship Agreement',
  recipientName: '',
  internDateOfBirth: '',
  recipientEmail: '',
  content: '',
  internshipPosition: 'Intern',
  internshipStartDate: '',
  internshipEndDate: '',
  workSchedule: 'Monday to Friday, 11:00 a.m. to 7:00 p.m.',
  compensationTerms:
    'This internship is primarily unpaid. Based on your performance and the value you add to the business through your skills and capabilities, the Company may decide to offer you a stipend as a token of appreciation. Any decision regarding payment will be made at the sole discretion of the Company and communicated to you by the end of the internship period.',
};

export default function Dashboard() {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [copied, setCopied] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const loadContracts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setContracts(await fetchContracts());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load contracts.');
      if (caught instanceof ApiError && caught.status === 401) {
        setAuthenticated(false);
        setContracts([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void checkAdminSession()
      .then(async (hasSession) => {
        if (!active) return;
        setAuthenticated(hasSession);
        setAuthChecking(false);
        if (hasSession) void loadContracts();
        else router.replace('/login');
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to check your session.');
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [loadContracts, router]);

  const stats = useMemo(() => {
    const signed = contracts.filter((item) => item.status === 'signed').length;
    return {
      total: contracts.length,
      signed,
      waiting: contracts.length - signed,
      completion: contracts.length ? Math.round((signed / contracts.length) * 100) : 0,
    };
  }, [contracts]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError('');
    try {
      const result = await createContract(form);
      setCreatedLink(result.signingUrl);
      setEmailSent(result.emailSent);
      setEmailError(result.emailError ?? '');
      setForm(initialForm);
      await loadContracts();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create contract.');
    } finally {
      setCreating(false);
    }
  }

  async function handleLogout() {
    setError('');
    try {
      await logoutAdmin();
      setAuthenticated(false);
      setContracts([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign out.');
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(createdLink);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function closeModal() {
    setModalOpen(false);
    setCreatedLink('');
    setEmailError('');
  }

  if (authChecking || !authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-4">
        <p className="text-sm text-slate-500" role="status">
          {authChecking ? 'Loading your workspace...' : 'Redirecting to sign in...'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:z-10 lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[76px] items-center justify-between gap-3 border-b border-slate-100 px-7">
          <img src="/logo.jpeg" alt="Soft Motive" className="h-10 w-auto" />
          <button aria-label="Close navigation" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileMenuOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1">
            <Link className="flex items-center gap-3 rounded-lg bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#7510a8]" href="/">
              <LayoutDashboard className="h-[17px] w-[17px]" /> Overview
            </Link>
            <Link className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50" href="/contracts">
              <Files className="h-[17px] w-[17px]" /> All contracts
              <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                {stats.total}
              </span>
            </Link>
          </nav>
          <nav className="mt-6 space-y-1">
            <Link className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50" href="/settings">
              <Settings2 className="h-[17px] w-[17px]" /> Settings
            </Link>
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-xl bg-[#f4f7fb] p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#7510a8] shadow-sm">
              <CircleHelp className="h-4 w-4" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Need a hand?</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              We&apos;re here to help you get started.
            </p>
            <a className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#7510a8]" href="mailto:support@example.com">
              Visit help center <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </aside>

      <main className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-semibold text-slate-800">Overview</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
              Sign out
            </Button>
            <button aria-label="Notifications" className="relative hidden h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 sm:flex">
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-[#7510a8] ring-2 ring-white" />
            </button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <button className="hidden items-center gap-2 text-sm text-slate-600 md:flex">
              <span>Help &amp; support</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1420px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#7510a8]">
                <Sparkles className="h-3 w-3" /> Your signing workspace
              </div>
              <h1 className="text-[28px] font-bold tracking-[-0.035em] text-slate-900 sm:text-[32px]">
                Good morning, welcome back
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Here&apos;s what&apos;s happening with your contracts today.
              </p>
            </div>
            <Button className="shrink-0 shadow-sm" onClick={() => setModalOpen(true)}>
              <FilePlus2 className="h-4 w-4" /> Create a contract
            </Button>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total contracts" value={stats.total} icon={<Files />} note="All time" />
            <StatCard label="Awaiting signature" value={stats.waiting} icon={<Clock3 />} note="Ready for review" />
            <StatCard label="Completed" value={stats.signed} icon={<FileCheck2 />} note="Signed contracts" />
            <StatCard label="Completion rate" value={`${stats.completion}%`} icon={<ArrowDownToLine />} note="Of sent contracts" />
          </div>
          <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-[11px] text-slate-400 sm:flex-row">
            <p>© 2025 Signwell. A simpler way to get it signed.</p>
            <div className="flex gap-5"><a href="#">Privacy</a><a href="#">Terms</a><a href="mailto:support@example.com">Support</a></div>
          </footer>
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}>
          <div role="dialog" aria-modal="true" aria-labelledby="create-title" className="my-auto w-full max-w-[520px] rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-[#7510a8]">
                  <FilePlus2 className="h-[18px] w-[18px]" />
                </div>
                <h2 id="create-title" className="text-lg font-bold text-slate-900">Create a contract</h2>
                <p className="mt-1 text-sm text-slate-500">Add the details and we&apos;ll prepare a secure signing link.</p>
              </div>
              <button aria-label="Close dialog" className="rounded-md p-2 text-slate-400 hover:bg-slate-100" onClick={closeModal}>×</button>
            </div>
            {createdLink ? (
              <div className="p-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-purple-50 text-[#7510a8]">
                  <Check className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Contract ready to sign</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {emailSent ? 'We emailed the signing link to the recipient.' : emailError || 'No email provider configured. Copy and send this link to the recipient.'}
                </p>
                <div className="mt-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <span className="min-w-0 flex-1 truncate px-2 text-xs text-slate-600">{createdLink}</span>
                  <Button size="sm" variant="outline" onClick={() => void copyLink()}>
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
                <p className="mt-3 text-xs text-slate-400">This link expires in 7 days and accepts one signature only.</p>
                <Button className="mt-6 w-full" onClick={closeModal}>Done</Button>
              </div>
            ) : (
              <form className="space-y-4 p-6" onSubmit={(event) => void handleCreate(event)}>
                <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                  Contract name
                  <Input required minLength={2} maxLength={160} placeholder="e.g. Design services agreement" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                    Recipient name
                    <Input required minLength={2} maxLength={120} placeholder="Alex Morgan" value={form.recipientName} onChange={(event) => setForm({ ...form, recipientName: event.target.value })} />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                    Intern date of birth
                    <Input required type="date" max={new Date().toISOString().slice(0, 10)} value={form.internDateOfBirth} onChange={(event) => setForm({ ...form, internDateOfBirth: event.target.value })} />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                    Email address
                    <Input required type="email" maxLength={254} placeholder="alex@company.com" value={form.recipientEmail} onChange={(event) => setForm({ ...form, recipientEmail: event.target.value })} />
                  </label>
                </div>
                <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                  Internship position
                  <Input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.internshipPosition}
                    onChange={(event) => setForm({ ...form, internshipPosition: event.target.value })}
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                    Internship start date
                    <Input
                      required
                      type="date"
                      value={form.internshipStartDate}
                      onChange={(event) => setForm({ ...form, internshipStartDate: event.target.value })}
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                    Internship end date
                    <Input
                      required
                      type="date"
                      min={form.internshipStartDate || undefined}
                      value={form.internshipEndDate}
                      onChange={(event) => setForm({ ...form, internshipEndDate: event.target.value })}
                    />
                  </label>
                </div>
                <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                  Responsibilities and additional terms
                  <textarea
                    maxLength={1000}
                    rows={6}
                    placeholder="Describe the intern's responsibilities, learning objectives, and any role-specific terms..."
                    value={form.content}
                    onChange={(event) => setForm({ ...form, content: event.target.value })}
                    className="w-full resize-y rounded-lg border border-border bg-white px-3 py-2.5 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </label>
                <div className="flex items-start gap-2 rounded-lg bg-purple-50 px-3 py-2.5 text-xs leading-5 text-[#7510a8]">
                  <Send className="mt-0.5 h-4 w-4 shrink-0" />
                  A private link will be sent by email when SMTP is configured. Otherwise, you can copy it after creation.
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
                  <Button type="submit" disabled={creating}>
                    {creating ? <Skeleton className="h-4 w-4 rounded-full" /> : <Send className="h-4 w-4" />}
                    {creating ? 'Preparing...' : 'Create & send'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  note,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  note: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        </div>
        <p className="mt-3 text-[26px] font-bold leading-none tracking-tight text-slate-900">{value}</p>
        <p className="mt-2 text-[11px] text-slate-400">{note}</p>
      </CardContent>
    </Card>
  );
}

