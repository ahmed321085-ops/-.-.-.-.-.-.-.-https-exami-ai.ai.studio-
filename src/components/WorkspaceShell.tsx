import React, { useState } from 'react';
import {
  Bell,
  CreditCard,
  FileSpreadsheet,
  FolderOpen,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { t } from '../i18n/translations.ts';
import type { ExamLanguage, UserProfile } from '../types/exam.ts';

export type WorkspaceView =
  | 'admin'
  | 'dashboard'
  | 'generator'
  | 'editor'
  | 'preview'
  | 'exams'
  | 'files'
  | 'templates'
  | 'pricing'
  | 'settings';

interface WorkspaceShellProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  lang: ExamLanguage;
  theme: 'light' | 'dark';
  user: UserProfile | null;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
  pendingAdminCount?: number;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeView,
  onSelectView,
  lang,
  theme,
  user,
  onToggleLang,
  onToggleTheme,
  onSignOut,
  pendingAdminCount = 0,
  children,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{
    id: WorkspaceView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    ...(user?.isAdmin
      ? [{ id: 'admin' as WorkspaceView, label: copy.menuAdmin, icon: ShieldCheck }]
      : []),
    { id: 'dashboard', label: copy.menuDashboard, icon: LayoutDashboard },
    { id: 'generator', label: copy.menuGenerator, icon: Sparkles },
    { id: 'exams', label: copy.menuExams, icon: FileSpreadsheet },
    { id: 'files', label: copy.menuFiles, icon: FolderOpen },
    { id: 'templates', label: copy.menuTemplates, icon: LayoutTemplate },
    { id: 'pricing', label: copy.menuPricing, icon: CreditCard },
    { id: 'settings', label: copy.menuSettings, icon: Settings },
  ];

  const activeTitle =
    navItems.find((item) => item.id === activeView)?.label ||
    (activeView === 'editor'
      ? copy.editorTitle
      : activeView === 'preview'
        ? copy.previewTitle
        : copy.menuDashboard);

  const handleNav = (id: WorkspaceView) => {
    onSelectView(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070d1a] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[260px] lg:shrink-0 flex-col border-e border-slate-200 dark:border-slate-800 bg-[#0b162c] text-slate-100">
        <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="text-lg font-bold tracking-tight text-white cursor-pointer whitespace-nowrap"
          >
            Examify AI
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => handleNav('generator')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.newExamBtn}</span>
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'admin' && pendingAdminCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] font-mono-num font-bold rounded bg-red-600 text-white">
                    {pendingAdminCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {user && (
          <div className="p-4 border-t border-slate-800/80 space-y-3">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>{copy.monthlyQuota}</span>
              <span className="font-mono-num text-slate-200">
                {user.isAdmin
                  ? isRtl
                    ? 'غير محدود (المالك)'
                    : 'Unlimited (Owner)'
                  : `${user.examsGeneratedThisMonth} / ${user.monthlyLimit}`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all"
                style={{
                  width: user.isAdmin
                    ? '100%'
                    : `${Math.min(
                        100,
                        Math.round(
                          (user.examsGeneratedThisMonth /
                            Math.max(1, user.monthlyLimit)) *
                            100,
                        ),
                      )}%`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{copy.signOut}</span>
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0b162c] text-slate-100 flex flex-col h-full">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="text-lg font-bold text-white">Examify AI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <button
                type="button"
                onClick={() => handleNav('generator')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-violet-600 rounded-lg"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.newExamBtn}</span>
              </button>
            </div>
            <nav className="flex-1 px-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg ${
                      isActive ? 'bg-white/10 text-white' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300"
              >
                <LogOut className="w-4 h-4" />
                <span>{copy.signOut}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-20 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0b1324]/95 backdrop-blur-sm px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ms-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
                Examify AI
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {activeTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user?.isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                title={
                  isRtl ? 'إشعارات وطلبات الدفع' : 'Payment Requests & Owner Console'
                }
                className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {pendingAdminCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold rounded bg-red-600 text-white leading-none">
                    {pendingAdminCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => handleNav('settings')}
                className="flex items-center gap-2.5 ps-2 cursor-pointer"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-violet-600 text-white text-xs font-bold flex items-center justify-center border border-slate-200 dark:border-slate-700 uppercase">
                    {(user.displayName || user.email || 'T').slice(0, 2)}
                  </div>
                )}
                <div className="hidden md:block text-start">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white leading-tight truncate max-w-[130px]">
                    {user.displayName}
                  </div>
                  <div className="text-[11px] font-mono-num uppercase">
                    {user.isAdmin ? (
                      <span className="text-violet-700 dark:text-violet-400 font-semibold">
                        {isRtl ? 'مالك المنصة · OWNER' : 'OWNER'}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        {user.plan}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
