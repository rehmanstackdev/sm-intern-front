'use client';

import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  CircleHelp,
  FileCheck2,
  FileSignature,
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Trash2,
  Settings2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DeleteContractDialog } from '@/components/delete-contract-dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, checkAdminSession, deleteContract, fetchContracts, logoutAdmin, type Contract } from '@/lib/api';

function formatDate(date?: string) {
  if (!date) return '—';
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : new Date(date);
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsedDate);
}

export default function AllContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Contract['status']>('all');
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [contractToDelete, setContractToDelete] = useState<Contract | null>(null);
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
        setAuthChecked(true);
        if (hasSession) await loadContracts();
        else setLoading(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(caught instanceof Error ? caught.message : 'Unable to check your session.');
        setAuthChecked(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadContracts]);

  const filteredContracts = useMemo(() => {
    const search = query.trim().toLowerCase();
    return contracts.filter((contract) => {
      const matchesSearch = `${contract.title} ${contract.recipientName} ${contract.recipientEmail ?? ''}`
        .toLowerCase()
        .includes(search);
      return matchesSearch && (statusFilter === 'all' || contract.status === statusFilter);
    });
  }, [contracts, query, statusFilter]);

  async function handleLogout() {
    try {
      await logoutAdmin();
      setAuthenticated(false);
      setContracts([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign out.');
    }
  }

  async function handleDelete() {
    if (!contractToDelete) return;
    const contract = contractToDelete;
    setDeletingId(contract.id);
    setError('');
    try {
      await deleteContract(contract.id);
      setContracts((current) => current.filter((item) => item.id !== contract.id));
      setContractToDelete(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete contract.');
    } finally {
      setDeletingId('');
    }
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
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-7">
          <Link href="/" aria-label="Soft Motive dashboard">
            <img src="/logo.jpeg" alt="Soft Motive" className="h-10 w-auto" />
          </Link>
          <button aria-label="Close navigation" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileMenuOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1">
            <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              <LayoutDashboard className="h-[17px] w-[17px]" /> Overview
            </Link>
            <Link href="/contracts" aria-current="page" className="flex items-center gap-3 rounded-lg bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#7510a8]">
              <Files className="h-[17px] w-[17px]" /> All contracts
              <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-600">
                {contracts.length}
              </span>
            </Link>
          </nav>
          <nav className="mt-6 space-y-1">
            <Link href="/settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              <Settings2 className="h-[17px] w-[17px]" /> Settings
            </Link>
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-xl bg-purple-50 p-4">
            <CircleHelp className="mb-2 h-5 w-5 text-[#7510a8]" />
            <p className="text-sm font-semibold text-slate-800">Need a hand?</p>
            <a className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#7510a8]" href="mailto:support@example.com">
              Contact support <ArrowUpRight className="h-3 w-3" />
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
              <span className="font-semibold text-slate-800">All contracts</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            <Bell className="hidden h-[18px] w-[18px] text-slate-500 sm:block" />
            <ChevronDown className="hidden h-4 w-4 text-slate-500 md:block" />
          </div>
        </header>

        <div className="mx-auto max-w-[1420px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#7510a8]">
                <FileCheck2 className="h-3 w-3" /> Contract library
              </p>
              <h1 className="text-[28px] font-bold tracking-tight text-slate-900">All contracts</h1>
              <p className="mt-2 text-sm text-slate-500">Search and review every contract in your workspace.</p>
            </div>
            <Button variant="outline" onClick={() => void loadContracts()} disabled={loading || !authenticated}>
              Refresh
            </Button>
          </div>

          {!authChecked ? (
            <Card className="space-y-5 p-6" role="status" aria-label="Checking admin session">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-56 w-full" />
            </Card>
          ) : !authenticated ? (
            <Card className="p-8 text-center">
              <h2 className="text-lg font-semibold text-slate-900">Admin sign-in required</h2>
              <p className="mt-2 text-sm text-slate-500">Sign in to view your contracts.</p>
              <Button className="mt-5" onClick={() => { window.location.href = '/login'; }}>Go to sign in</Button>
            </Card>
          ) : (
            <>
              {error && (
                <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <Card className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div>
                    <h2 className="text-[15px] font-bold text-slate-900">{contracts.length} contract{contracts.length === 1 ? '' : 's'}</h2>
                    <p className="mt-1 text-xs text-slate-500">Filter by title, recipient, or status.</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative sm:w-64">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        aria-label="Search contracts"
                        className="h-10 pl-9"
                        placeholder="Search contracts..."
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </div>
                    <select
                      aria-label="Filter by status"
                      className="h-10 rounded-lg border border-border bg-white px-3 text-sm text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
                    >
                      <option value="all">All statuses</option>
                      <option value="pending">Awaiting signature</option>
                      <option value="signed">Signed</option>
                    </select>
                  </div>
                </div>
                {loading ? (
                  <div className="space-y-5 p-6" role="status" aria-label="Loading contracts">
                    {Array.from({ length: 5 }, (_, index) => (
                      <div className="flex items-center gap-4" key={index}>
                        <Skeleton className="h-9 w-9 rounded-lg" />
                        <Skeleton className="h-4 flex-1" />
                        <Skeleton className="hidden h-4 w-36 sm:block" />
                        <Skeleton className="h-6 w-20 rounded-full" />
                      </div>
                    ))}
                  </div>
                ) : filteredContracts.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                          <th className="px-6 py-3.5">Contract</th>
                          <th className="px-4 py-3.5">Recipient</th>
                          <th className="px-4 py-3.5">Created</th>
                          <th className="px-4 py-3.5">Signed</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredContracts.map((contract) => (
                          <tr key={contract.id} className="hover:bg-purple-50/30">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-[#7510a8]">
                                  <FileSignature className="h-4 w-4" />
                                </span>
                                <span className="max-w-[240px] truncate text-sm font-semibold text-slate-800">{contract.title}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <p className="text-sm font-medium text-slate-700">{contract.recipientName}</p>
                              <p className="mt-0.5 text-xs text-slate-400">{contract.recipientEmail}</p>
                              <p className="mt-0.5 text-xs text-slate-400">DOB: {formatDate(contract.internDateOfBirth ?? undefined)}</p>
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-500">{formatDate(contract.createdAt)}</td>
                            <td className="px-4 py-4 text-xs text-slate-500">{formatDate(contract.signedAt ?? undefined)}</td>
                            <td className="px-4 py-4">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${contract.status === 'signed' ? 'bg-purple-50 text-[#7510a8]' : 'bg-amber-50 text-amber-700'}`}>
                                {contract.status === 'signed' ? 'Signed' : 'Awaiting signature'}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${contract.title}`}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                disabled={deletingId === contract.id}
                                onClick={() => {
                                  setError('');
                                  setContractToDelete(contract);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete</span>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
                    <Files className="mb-4 h-8 w-8 text-slate-300" />
                    <p className="font-semibold text-slate-800">{contracts.length ? 'No matching contracts' : 'No contracts yet'}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {contracts.length ? 'Adjust your search or status filter.' : 'Contracts you create will appear here.'}
                    </p>
                  </div>
                )}
                <div className="border-t border-slate-100 px-5 py-3.5 text-xs text-slate-400 sm:px-6">
                  Showing {filteredContracts.length} of {contracts.length} contract{contracts.length === 1 ? '' : 's'}
                </div>
              </Card>
            </>
          )}
        </div>
      </main>
      <DeleteContractDialog
        contract={contractToDelete}
        deleting={Boolean(deletingId)}
        error={error}
        onCancel={() => {
          if (deletingId) return;
          setContractToDelete(null);
          setError('');
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
