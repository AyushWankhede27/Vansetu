import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileText,
  Gavel,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Settings,
  Shield,
  SlidersHorizontal,
  Sun,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_NAMES } from '../shared/i18n';
import { ROLE_LABELS } from '../shared/rules';
import type { LanguageCode, UserRole } from '../shared/types';
import { BrandMark } from './BrandMark';
import { Button } from './ui/primitives';
import { cn } from '../lib/utils';

export function ToastRegion() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'rounded-[12px] border px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-sm',
            toast.tone === 'success' && 'bg-[#ECFDF5] border-[#10B981] text-[#064E3B] dark:bg-[#102F26] dark:text-[#D1FAE5]',
            toast.tone === 'warning' && 'bg-[#FEF6E4] border-[#F59E0B] text-[#78350F] dark:bg-[#2E220D] dark:text-[#FDE68A]',
            toast.tone === 'error' && 'bg-[#FDECEC] border-[#DC4545] text-[#7F1D1D] dark:bg-[#311515] dark:text-[#FECACA]',
            toast.tone === 'info' && 'bg-white border-[#CBD5E1] text-[#102A43] dark:bg-[#12221F] dark:border-[#253D38] dark:text-[#F1F5F4]'
          )}
        >
          <div>
            <p className="font-semibold">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-xs opacity-90">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="p-1 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AccessibilityPopover() {
  const {
    t,
    theme,
    toggleTheme,
    textScale,
    setTextScale,
    reducedMotion,
    setReducedMotion,
    lowDataMode,
    setLowDataMode,
  } = useApp();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Display and accessibility controls"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/95 hover:text-white whitespace-nowrap shrink-0 px-2 py-1 rounded-md hover:bg-white/10"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">{t.accessibility}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 mt-2 w-72 z-50 rounded-[14px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-[#102A43] dark:text-[#F1F5F4] shadow-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Accessibility & display</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close display menu"
                className="p-1 rounded hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="text-xs font-medium text-[#4B5D6B] dark:text-[#B0C2BE] mb-2">{t.textSize}</p>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#F0F4F2] dark:bg-[#0F1D1A]">
                {(['normal', 'large', 'xlarge'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setTextScale(sz)}
                    className={cn(
                      'py-1.5 text-xs font-medium rounded-md transition-colors',
                      textScale === sz
                        ? 'bg-white dark:bg-[#182C28] text-[#0B5D46] dark:text-[#34D399] shadow-sm'
                        : 'text-[#4B5D6B] dark:text-[#B0C2BE]'
                    )}
                  >
                    {sz === 'normal' ? 'A' : sz === 'large' ? 'A+' : 'A++'}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between py-2 px-3 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] text-xs font-medium hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]"
            >
              <span>{theme === 'light' ? t.darkMode : t.lightMode}</span>
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
              <span>{t.reducedMotion}</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="h-4 w-4 accent-[#0B5D46]"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
              <span>{t.lowDataMode}</span>
              <input
                type="checkbox"
                checked={lowDataMode}
                onChange={(e) => setLowDataMode(e.target.checked)}
                className="h-4 w-4 accent-[#0B5D46]"
              />
            </label>
          </div>
        </>
      )}
    </div>
  );
}

export function DemoUtilityBar() {
  const { t, language, setLanguage, isOnline } = useApp();
  return (
    <div className="bg-[#084937] text-white border-b border-white/10">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 min-h-[36px] py-1.5 flex items-center justify-between gap-4">
        <p className="text-xs text-white/90 truncate">
          {!isOnline && (
            <span className="inline-flex items-center gap-1 mr-2 font-semibold text-[#FCD34D]">
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              Offline — drafts stay local.
            </span>
          )}
          <span className="hidden md:inline">{t.demoNotice}</span>
          <span className="md:hidden">Independent demo · Fictional records only</span>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-white/80 hidden sm:block" aria-hidden="true" />
            <label htmlFor="vs-lang-select" className="sr-only">
              Language
            </label>
            <select
              id="vs-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-white text-xs font-medium py-0.5 pr-1 focus:outline-none cursor-pointer"
            >
              {(Object.keys(LANGUAGE_NAMES) as LanguageCode[]).map((code) => (
                <option key={code} value={code} className="text-[#102A43] bg-white">
                  {LANGUAGE_NAMES[code]}
                </option>
              ))}
            </select>
          </div>
          <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
          <AccessibilityPopover />
        </div>
      </div>
    </div>
  );
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { t, user } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: '/#schemes', label: t.navSchemes },
    { to: '/eligibility', label: t.navEligibility },
    { to: '/how-it-works', label: t.navHowItWorks },
    { to: '/resources', label: t.navResources },
    { to: '/help', label: t.navHelp },
  ];

  const workspaceHome = user ? getDefaultWorkspacePath(user.role) : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] dark:bg-[#0B1614] text-[#102A43] dark:text-[#F1F5F4]">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>
      <DemoUtilityBar />
      <header className="sticky top-0 z-30 bg-[#0B5D46] text-white border-b border-white/10">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-white font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0"
          >
            <BrandMark className="w-8 h-8 text-white" />
            <span>VanSetu</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'text-sm font-medium text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0 underline-offset-8 hover:underline',
                  location.pathname === link.to && 'text-white underline'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {user ? (
              <Link
                to={workspaceHome}
                className="h-9 px-4 inline-flex items-center rounded-[10px] bg-white text-[#0B5D46] text-sm font-semibold hover:bg-[#E6F2EE] transition-colors whitespace-nowrap"
              >
                {t.navWorkspace}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-white/95 hover:text-white px-3 py-2 whitespace-nowrap"
                >
                  {t.navSignIn}
                </Link>
                <Link
                  to="/register"
                  className="h-9 px-4 inline-flex items-center rounded-[10px] bg-white text-[#0B5D46] text-sm font-semibold hover:bg-[#E6F2EE] transition-colors whitespace-nowrap"
                >
                  {t.navRegister}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="lg:hidden p-2 rounded-[10px] text-white hover:bg-white/10"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((o) => !o)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden bg-[#084937] border-t border-white/10 px-4 py-4 space-y-2"
          >
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-3 rounded-[10px] text-sm font-medium text-white/95 hover:bg-white/10"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-white/15 flex flex-col gap-2">
              {user ? (
                <Link
                  to={workspaceHome}
                  onClick={() => setMobileMenuOpen(false)}
                  className="h-11 inline-flex items-center justify-center rounded-[10px] bg-white text-[#0B5D46] text-sm font-semibold"
                >
                  {t.navWorkspace}
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-11 inline-flex items-center justify-center rounded-[10px] border border-white/30 text-white text-sm font-medium"
                  >
                    {t.navSignIn}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-11 inline-flex items-center justify-center rounded-[10px] bg-white text-[#0B5D46] text-sm font-semibold"
                  >
                    {t.navRegister}
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#0F1D1A] mt-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2 text-[#0B5D46] dark:text-[#34D399] font-display font-bold text-lg">
              <BrandMark className="w-7 h-7" />
              <span>VanSetu</span>
            </div>
            <p className="mt-2 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] max-w-sm leading-relaxed">
              {t.tagline}. An independent Indian GovTech demonstration illustrating transparent NFST and NOS scholarship workflows with fictional profiles and watermarked documents.
            </p>
          </div>
          <div className="md:col-span-3 space-y-2 text-sm">
            <p className="font-semibold text-[#102A43] dark:text-[#F1F5F4]">Portal</p>
            <Link to="/eligibility" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">Eligibility check</Link>
            <Link to="/how-it-works" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">How it works</Link>
            <Link to="/vanmitra" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">VanMitra assistant</Link>
            <Link to="/help" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">Help & support</Link>
          </div>
          <div className="md:col-span-4 space-y-2 text-sm">
            <p className="font-semibold text-[#102A43] dark:text-[#F1F5F4]">Official reference portals</p>
            <a href="https://tribal.nic.in/ScholarshiP.aspx" target="_blank" rel="noreferrer" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">
              Ministry of Tribal Affairs Scholarships
            </a>
            <a href="https://fellowship.tribal.gov.in/" target="_blank" rel="noreferrer" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">
              NFST Official Portal (fellowship.tribal.gov.in)
            </a>
            <a href="https://overseas.tribal.gov.in/" target="_blank" rel="noreferrer" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">
              NOS Official Portal (overseas.tribal.gov.in)
            </a>
            <a href="https://dbttribal.gov.in/AllScheme.aspx" target="_blank" rel="noreferrer" className="block text-[#4B5D6B] dark:text-[#B0C2BE] hover:text-[#0B5D46]">
              DBT Tribal Portal (dbttribal.gov.in)
            </a>
          </div>
        </div>
        <div className="border-t border-[#E6ECEA] dark:border-[#1E332E]">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
            <span>Independent demonstration · Not endorsed by the Government of India or any ministry.</span>
            <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="hover:underline">
              OpenAPI specification
            </a>
          </div>
        </div>
      </footer>
      <ToastRegion />
    </div>
  );
}

export function getDefaultWorkspacePath(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/app/student';
    case 'institute_officer':
      return '/app/institute';
    case 'verification_officer':
      return '/app/verification';
    case 'screening_committee':
      return '/app/screening';
    case 'ministry_admin':
      return '/app/ministry';
    case 'finance_officer':
      return '/app/finance';
    case 'grievance_officer':
      return '/app/grievance';
    case 'super_admin':
      return '/app/admin';
  }
}

interface SidebarItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getSidebarItems(role: UserRole): SidebarItem[] {
  if (role === 'student') {
    return [
      { to: '/app/student', label: 'Overview', icon: LayoutDashboard },
      { to: '/app/student/applications', label: 'Applications', icon: FileText },
      { to: '/app/student/apply', label: 'New application', icon: ClipboardCheck },
      { to: '/app/student/documents', label: 'Document vault', icon: BookOpen },
      { to: '/app/student/payments', label: 'Payments', icon: Wallet },
      { to: '/app/student/progress', label: 'Fellowship progress', icon: Scale },
      { to: '/app/student/notifications', label: 'Notifications', icon: Bell },
      { to: '/app/student/grievances', label: 'Grievances & appeals', icon: Gavel },
      { to: '/vanmitra', label: 'VanMitra', icon: MessageSquare },
      { to: '/app/student/settings', label: 'Passport & settings', icon: Settings },
    ];
  }
  if (role === 'institute_officer') {
    return [
      { to: '/app/institute', label: 'Assigned queue', icon: Building2 },
      { to: '/vanmitra', label: 'VanMitra', icon: MessageSquare },
    ];
  }
  if (role === 'verification_officer') {
    return [
      { to: '/app/verification', label: 'Review workbench', icon: ClipboardCheck },
      { to: '/vanmitra', label: 'VanMitra', icon: MessageSquare },
    ];
  }
  if (role === 'screening_committee') {
    return [
      { to: '/app/screening', label: 'Merit screening', icon: Scale },
      { to: '/vanmitra', label: 'VanMitra', icon: MessageSquare },
    ];
  }
  if (role === 'ministry_admin') {
    return [
      { to: '/app/ministry', label: 'Overview & analytics', icon: LayoutDashboard },
      { to: '/app/verification', label: 'Verification queue', icon: ClipboardCheck },
      { to: '/app/screening', label: 'Screening board', icon: Scale },
      { to: '/app/finance', label: 'Finance ledger', icon: Wallet },
      { to: '/app/grievance', label: 'Grievances', icon: Gavel },
    ];
  }
  if (role === 'finance_officer') {
    return [{ to: '/app/finance', label: 'Sanctions & ledger', icon: Wallet }];
  }
  if (role === 'grievance_officer') {
    return [{ to: '/app/grievance', label: 'Tickets & appeals', icon: Gavel }];
  }
  return [
    { to: '/app/admin', label: 'System & audit', icon: Shield },
    { to: '/app/ministry', label: 'Schemes & analytics', icon: LayoutDashboard },
    { to: '/app/verification', label: 'Verification', icon: ClipboardCheck },
    { to: '/app/screening', label: 'Screening', icon: Scale },
    { to: '/app/finance', label: 'Finance', icon: Wallet },
    { to: '/app/grievance', label: 'Grievances', icon: Gavel },
  ];
}

export function WorkspaceLayout({
  title,
  breadcrumb,
  children,
}: {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}) {
  const { user, logout, t, unreadNotifications } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;
  const items = getSidebarItems(user.role);

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white dark:bg-[#0F1D1A] border-r border-[#D9E2DF] dark:border-[#253D38]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#D9E2DF] dark:border-[#253D38]">
        <Link to="/" className="flex items-center gap-2 text-[#0B5D46] dark:text-[#34D399] font-display font-bold text-lg">
          <BrandMark className="w-7 h-7" />
          <span>VanSetu</span>
        </Link>
        <button
          type="button"
          className="lg:hidden p-2 rounded-[10px] hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]"
          aria-label="Close sidebar"
          onClick={() => setDrawerOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="px-5 py-4 border-b border-[#E8EFEC] dark:border-[#1E332E]">
        <p className="text-sm font-semibold text-[#102A43] dark:text-[#F1F5F4] truncate">{user.fullName}</p>
        <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{ROLE_LABELS[user.role]}</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Workspace navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/app/student'
              ? location.pathname === '/app/student'
              : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                'flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors',
                active
                  ? 'bg-[#E6F2EE] text-[#0B5D46] dark:bg-[#14362D] dark:text-[#5EEAD4]'
                  : 'text-[#334E68] dark:text-[#C9D8D4] hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]'
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.to === '/app/student/notifications' && unreadNotifications > 0 && (
                <span className="text-xs font-num font-bold text-[#8A4B00] dark:text-[#FCD34D]">
                  {unreadNotifications}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[#E8EFEC] dark:border-[#1E332E] space-y-1">
        <Link
          to="/help"
          className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-sm text-[#4B5D6B] dark:text-[#B0C2BE] hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
          <span>Help & official links</span>
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-sm font-medium text-[#A61D1D] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#311515]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{t.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] dark:bg-[#0B1614] text-[#102A43] dark:text-[#F1F5F4]">
      <a href="#workspace-main" className="skip-link">
        {t.skipToContent}
      </a>
      <DemoUtilityBar />
      <div className="flex-1 flex">
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <div className="relative w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 px-4 sm:px-6 bg-white dark:bg-[#0F1D1A] border-b border-[#D9E2DF] dark:border-[#253D38] flex items-center justify-between gap-4 sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                className="lg:hidden p-2 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38]"
                aria-label="Open workspace navigation"
                onClick={() => setDrawerOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                {breadcrumb && (
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] truncate">{breadcrumb}</p>
                )}
                <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">{title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={() => navigate('/')}>
                Public portal
              </Button>
            </div>
          </header>

          <main id="workspace-main" className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {children}
          </main>
        </div>
      </div>
      <ToastRegion />
    </div>
  );
}
