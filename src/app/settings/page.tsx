'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Bell, ChevronDown, CircleHelp, Files, LayoutDashboard, LogOut, Menu, Settings2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CompanySignatureManager } from '@/components/company-signature-manager';
import { checkAdminSession, logoutAdmin } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void checkAdminSession()
      .then((authenticated) => {
        if (!active) return;
        if (!authenticated) router.replace('/login');
        else setAuthChecked(true);
      })
      .catch(() => {
        if (active) router.replace('/login');
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    await logoutAdmin();
    router.replace('/login');
  }

  if (!authChecked) {
    return <div className="min-h-screen bg-slate-50" />;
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
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
          <nav className="space-y-1">
            <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              <LayoutDashboard className="h-[17px] w-[17px]" /> Overview
            </Link>
            <Link href="/contracts" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              <Files className="h-[17px] w-[17px]" /> All contracts
            </Link>
          </nav>
          <nav className="mt-6 space-y-1">
            <Link href="/settings" aria-current="page" className="flex items-center gap-3 rounded-lg bg-purple-50 px-3 py-2.5 text-sm font-semibold text-[#7510a8]">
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
              <span className="font-semibold text-slate-800">Settings</span>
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
          <div className="mb-7">
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-[#7510a8]">
              <Settings2 className="h-3 w-3" /> Workspace settings
            </p>
            <h1 className="text-[28px] font-bold tracking-tight text-slate-900">Settings</h1>
            <p className="mt-2 text-sm text-slate-500">Manage settings for your workspace.</p>
          </div>
          <div className="max-w-3xl">
            <CompanySignatureManager />
          </div>
        </div>
      </main>
    </div>
  );
}
