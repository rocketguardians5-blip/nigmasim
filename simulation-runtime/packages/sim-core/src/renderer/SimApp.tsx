import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  HashRouter,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { Badge, type BadgeTone } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable } from '../components/DataTable'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { PageHeader } from '../components/PageHeader'
import { Select } from '../components/Select'
import { useConfirm } from '../hooks/useConfirm'
import { useSimReset } from '../hooks/useSimReset'
import { useToast } from '../hooks/useToast'
import { SimUIProvider } from '../providers'
import { cn } from '../cn'
import type { TableColumn } from '../types'
import { FieldGrid, SafeIcon, defaultFormValues, validateForm, type FormValues } from './fields'
import { SimStoresProvider, useDatasetStore, useOptionalDatasetStore, useSimStores } from './store'
import type {
  SimAction,
  SimAppDefinition,
  SimDataset,
  SimPage,
  SimQuickRole,
  SimRecord,
  SimSection,
  SimSeedData,
} from './types'

export interface SimAppProps {
  definition: SimAppDefinition
  seed: SimSeedData
  slug: string
}

const DefinitionContext = createContext<SimAppDefinition | null>(null)

/** Renderer generik untuk app yang ditulis generator. */
export function SimApp({ definition, seed, slug }: SimAppProps) {
  return (
    <SimUIProvider>
      <DefinitionContext.Provider value={definition}>
        <SimStoresProvider slug={slug} datasets={definition.datasets} seed={seed}>
          <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <SimShell definition={definition} slug={slug} />
          </HashRouter>
        </SimStoresProvider>
      </DefinitionContext.Provider>
    </SimUIProvider>
  )
}

function SimShell({ definition, slug }: { definition: SimAppDefinition; slug: string }) {
  const stores = useSimStores()
  const toast = useToast()
  const authKey = `sim_auth_${slug}`
  const roleKey = `sim_role_${slug}`

  const authPages = definition.pages.filter((page) => page.kind === 'auth')
  const appPages = definition.pages.filter((page) => page.kind !== 'auth')
  const hasAuth = authPages.length > 0

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (!hasAuth) return true
    return sessionStorage.getItem(authKey) === 'true'
  })

  const [userRole, setUserRole] = useState<string>(() => {
    return sessionStorage.getItem(roleKey) || 'ADMIN'
  })

  const loginAs = useCallback(
    (role: string, username?: string) => {
      sessionStorage.setItem(authKey, 'true')
      sessionStorage.setItem(roleKey, role)
      setIsAuthenticated(true)
      setUserRole(role)
    },
    [authKey, roleKey],
  )

  const logout = useCallback(() => {
    sessionStorage.removeItem(authKey)
    sessionStorage.removeItem(roleKey)
    setIsAuthenticated(false)
  }, [authKey, roleKey])

  useEffect(() => {
    const handleLogout = () => {
      logout()
      toast('Anda telah keluar dari simulasi.', 'info')
    }
    window.addEventListener('sim:logout', handleLogout)
    return () => window.removeEventListener('sim:logout', handleLogout)
  }, [logout, toast])

  const handleReset = useCallback(() => {
    for (const store of Object.values(stores)) {
      store.getState().resetToSeed()
    }
    toast('Data simulasi dikembalikan ke seed awal.', 'success')
  }, [stores, toast])

  useSimReset({ onReset: handleReset, slug })

  const defaultRoute = hasAuth ? authPages[0]?.route ?? '/' : appPages[0]?.route ?? '/'

  return (
    <Routes>
      {authPages.map((page) => (
        <Route
          key={page.key}
          path={page.route}
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <AuthPage
                page={page}
                definition={definition}
                onLogin={(role, username) => loginAs(role, username)}
              />
            )
          }
        />
      ))}

      {appPages.length > 0 && (
        <Route
          element={
            hasAuth && !isAuthenticated ? (
              <Navigate to={authPages[0].route} replace />
            ) : (
              <AppLayout definition={definition} userRole={userRole} />
            )
          }
        >
          {appPages.map((page) => (
            <Route
              key={page.key}
              path={page.route === '/' ? '' : page.route.replace(/^\//, '')}
              element={<PageView page={page} definition={definition} />}
            />
          ))}
        </Route>
      )}

      <Route
        path="*"
        element={
          <Navigate
            to={hasAuth && !isAuthenticated ? authPages[0].route : '/'}
            replace
          />
        }
      />
    </Routes>
  )
}

function NavIcon({ label, iconSvg }: { label: string; iconSvg?: string }) {
  if (iconSvg) {
    return <SafeIcon svgString={iconSvg} className="h-4 w-4 shrink-0" />
  }
  const l = label.toLowerCase()
  if (l.includes('dashboard')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect width="7" height="7" x="3" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="14" rx="1" />
        <rect width="7" height="7" x="3" y="14" rx="1" />
      </svg>
    )
  }
  if (l.includes('daftar') || l.includes('kalender') || l.includes('jadwal') || l.includes('meeting')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    )
  }
  if (l.includes('buat') || l.includes('tambah') || l.includes('baru')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    )
  }
  if (l.includes('tindak') || l.includes('lanjut') || l.includes('tugas')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="m9 11 3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    )
  }
  if (l.includes('pengaturan') || l.includes('setting') || l.includes('config')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )
  }
  return <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" aria-hidden="true" />
}

function AppLayout({
  definition,
  userRole,
}: {
  definition: SimAppDefinition
  userRole?: string
}) {
  const location = useLocation()
  const nav = definition.nav.length
    ? definition.nav
    : definition.pages
        .filter((page) => page.kind !== 'auth')
        .map((page) => ({ page: page.key, label: page.title }))

  const current = definition.pages.find(
    (page) =>
      page.route === location.pathname ||
      page.route === `/${location.pathname.replace(/^\//, '')}`,
  )

  const sidebar = definition.theme?.sidebar || current?.theme?.sidebar
  const isDark = Boolean(sidebar?.backgroundColor && !sidebar.backgroundColor.includes('255, 255, 255'))
  const sidebarBg = sidebar?.backgroundColor || (isDark ? '#0b0f19' : '#ffffff')

  return (
    <div className="flex min-h-full bg-slate-50">
      <aside
        className={cn(
          'hidden w-64 shrink-0 flex-col md:flex transition-colors',
          isDark
            ? 'border-r border-white/5 text-slate-300'
            : 'border-r border-slate-200 bg-white text-slate-700',
        )}
        style={{ backgroundColor: sidebarBg }}
      >
        {/* Brand / Logo */}
        <div className={cn('flex items-center gap-3 px-5 py-4', isDark ? 'border-b border-white/5' : 'border-b border-slate-200')}>
          {sidebar?.brand?.logoSvg ? (
            <SafeIcon svgString={sidebar.brand.logoSvg} className="h-8 w-8 shrink-0" />
          ) : (
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-500/20 text-teal-400 border border-teal-500/30">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className={cn('truncate text-sm font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                {sidebar?.brand?.name ?? definition.brand ?? definition.name}
              </p>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            </div>
            <p className={cn('text-[9px] uppercase tracking-widest font-semibold', isDark ? 'text-teal-400' : 'text-slate-400')}>
              {sidebar?.brand?.subtitle ?? 'Acoustic Studio'}
            </p>
          </div>
        </div>

        {/* User Card (if defined) */}
        {sidebar?.user && (
          <div className="px-3 pt-3">
            <div className={cn('flex items-center justify-between rounded-xl p-2.5', isDark ? 'bg-[#131926] border border-white/5' : 'bg-slate-100')}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-700 text-xs font-bold text-white">
                  {sidebar.user.avatar || 'A'}
                </span>
                <div className="min-w-0">
                  <p className={cn('truncate text-xs font-semibold', isDark ? 'text-white' : 'text-slate-900')}>
                    {sidebar.user.name || 'Administrator Sistem'}
                  </p>
                  <span className="inline-block rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.2 text-[9px] font-bold tracking-wider text-rose-400">
                    {userRole || sidebar.user.role || 'ADMIN'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('sim:logout'))}
                className="text-slate-400 hover:text-white p-1 transition"
                title="Keluar"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Section title */}
        {sidebar?.sectionTitle && (
          <div className="px-5 pt-4 pb-1">
            <p className={cn('text-[10px] font-mono uppercase tracking-wider font-semibold', isDark ? 'text-slate-500' : 'text-slate-400')}>
              {sidebar.sectionTitle}
            </p>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Navigasi simulasi">
          {nav.map((item) => {
            const page = definition.pages.find((candidate) => candidate.key === item.page)
            if (!page) return null
            return (
              <NavLink
                key={item.page}
                to={page.route}
                end={page.route === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors',
                    isDark
                      ? isActive
                        ? 'bg-[#1e2638] text-white border border-white/5 shadow-sm'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      : isActive
                      ? 'bg-brand-50 font-medium text-brand-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  )
                }
              >
                <NavIcon label={item.label} iconSvg={(item as any).iconSvg} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom widget */}
        {sidebar?.bottomWidget ? (
          <div className="p-3">
            <div className={cn('rounded-xl p-3 text-[11px]', isDark ? 'bg-[#101726] border border-white/5' : 'bg-slate-100')}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="font-bold text-emerald-400">{sidebar.bottomWidget.badge}</span>
                </div>
                {sidebar.bottomWidget.badgeTag && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-slate-300">
                    {sidebar.bottomWidget.badgeTag}
                  </span>
                )}
              </div>
              <p className={cn('mt-2 leading-relaxed text-[10px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                {sidebar.bottomWidget.text}
              </p>
            </div>
          </div>
        ) : (
          <div className={cn('px-4 py-3 text-[10px] leading-relaxed', isDark ? 'text-slate-500' : 'text-slate-400')}>
            Data lokal di browser. Tidak terhubung ke API asli.
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 items-center justify-between border-b border-slate-200/80 bg-white px-6">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-slate-800 font-semibold">{current?.title ?? definition.name}</span>
            <span>/</span>
          </div>
          <Badge tone="brand">Mode simulasi</Badge>
        </header>

        <main className="min-w-0 flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Latar layar auth: gradasi lembut dua warna pucat (hardcode sementara). */
const AUTH_BACKGROUND = 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 45%, #ecfeff 100%)'

/** Ikon panah untuk tombol submit layar auth (inline, tanpa dependency). */
function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function RoleIcon({ icon }: { icon?: string }) {
  if (icon === 'shield') {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      </span>
    )
  }
  if (icon === 'document') {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
        </svg>
      </span>
    )
  }
  if (icon === 'ribbon') {
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      </span>
    )
  }
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    </span>
  )
}

function AuthPage({
  page,
  definition,
  onLogin,
}: {
  page: SimPage
  definition: SimAppDefinition
  onLogin?: (role: string, username?: string) => void
}) {
  const navigate = useNavigate()
  const toast = useToast()
  const title = page.title || definition.brand || definition.name
  const theme = page.theme
  const pageBg = theme?.page?.backgroundColor || '#070b12'
  const isDark = Boolean(pageBg && !pageBg.includes('248, 250') && !pageBg.includes('255, 255'))
  const pageFont = theme?.page?.fontFamily

  const handleQuickRole = (role: SimQuickRole) => {
    if (onLogin) {
      onLogin(role.role, role.username || role.role.toLowerCase())
    }
    toast(`Masuk sebagai ${role.title} (${role.badge}).`, 'success')
    navigate('/')
  }

  const containerStyle: React.CSSProperties = {
    fontFamily: pageFont,
    backgroundColor: pageBg,
  }

  const hasQuickRoles = Boolean(page.authConfig?.quickRoles && page.authConfig.quickRoles.length > 0)

  return (
    <div
      className={cn(
        'grid min-h-screen place-items-center px-4 py-8 sm:px-6 transition-colors',
        isDark
          ? 'text-white [&_.sim-label]:text-slate-300 [&_.sim-input]:bg-white/5 [&_.sim-input]:border-white/10 [&_.sim-input]:text-white [&_.sim-input]:placeholder:text-slate-500'
          : 'text-slate-900',
      )}
      style={containerStyle}
    >
      <div className={cn('w-full', hasQuickRoles ? 'max-w-4xl' : 'max-w-md')}>
        <div className={cn('grid items-center gap-8', hasQuickRoles ? 'lg:grid-cols-12' : 'grid-cols-1')}>
          {/* Left: Login Card */}
          <div className={cn(hasQuickRoles ? 'lg:col-span-7' : 'w-full')}>
            <div
              className={cn(
                'rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm',
                isDark ? 'bg-[#0c121d]/95 border border-white/10' : 'bg-white border border-slate-200',
              )}
            >
              {page.authConfig?.badge && (
                <div className="mb-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 font-mono text-[10px] font-bold text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {page.authConfig.badge}
                  </span>
                </div>
              )}

              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {title}
              </h1>
              {page.subtitle && (
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  {page.subtitle}
                </p>
              )}

              <div data-testid={`page-${page.key}`} className="mt-6 space-y-4">
                {page.sections.map((section, index) => (
                  <SectionView
                    key={`${section.type}-${index}`}
                    section={section}
                    layout="auth"
                    theme={theme}
                    onLogin={onLogin}
                  />
                ))}
              </div>

              {page.authConfig?.footerText && (
                <p className="mt-5 text-center text-xs text-slate-400">
                  {page.authConfig.footerText.includes('Daftar Sekarang') ? (
                    <>
                      Belum punya akun peserta?{' '}
                      <button
                        type="button"
                        onClick={() => toast('Registrasi akun disimulasikan.', 'info')}
                        className="font-semibold text-emerald-400 hover:underline"
                      >
                        Daftar Sekarang
                      </button>
                    </>
                  ) : (
                    page.authConfig.footerText
                  )}
                </p>
              )}

              {page.authConfig?.footerNote && (
                <p className="mt-4 text-center text-[11px] text-slate-500 font-mono">
                  {page.authConfig.footerNote}
                </p>
              )}
            </div>
          </div>

          {/* Right: Quick Roles */}
          {hasQuickRoles && (
            <div className="lg:col-span-5 space-y-3">
              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-slate-400 uppercase">
                  {page.authConfig?.quickRolesTitle || 'DEMO CEPAT HAK AKSES (1-KLIK)'}
                </p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {page.authConfig?.quickRolesSubtitle ||
                    'Pilih salah satu peran di bawah untuk menguji alur kerja tanpa mengetik kata sandi:'}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                {page.authConfig?.quickRoles?.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => handleQuickRole(r)}
                    className="w-full text-left rounded-xl border border-white/5 bg-[#0f1726]/70 hover:bg-[#141f33] hover:border-white/15 p-3.5 transition flex items-start gap-3.5 group shadow-sm active:scale-[0.99]"
                  >
                    <RoleIcon icon={r.icon} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition">
                          {r.title}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-slate-300">
                          {r.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {r.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PageView({ page, definition }: { page: SimPage; definition: SimAppDefinition }) {
  const navigate = useNavigate()
  const toast = useToast()
  const theme = page.theme
  const pageFont = theme?.page?.fontFamily

  const handleHeroAction = () => {
    if (!page.hero?.action) return
    const act = page.hero.action
    if (act.navigateTo) {
      navigate(act.navigateTo)
    } else if (
      act.intent === 'create' ||
      (act.label &&
        (act.label.toLowerCase().includes('tambah') ||
          act.label.toLowerCase().includes('inisialisasi') ||
          act.label.toLowerCase().includes('baru') ||
          act.label.toLowerCase().includes('create')))
    ) {
      window.dispatchEvent(
        new CustomEvent('sim:open-create', { detail: { dataset: act.targetDataset } }),
      )
    } else {
      toast(act.toast || `Aksi dijalankan: ${act.label}`, 'info')
    }
  }

  return (
    <div
      data-testid={`page-${page.key}`}
      className="space-y-6"
      style={{ fontFamily: pageFont }}
    >
      {page.hero ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            {page.hero.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-slate-100">
                <span className="text-emerald-400">✦</span> {page.hero.badge}
              </span>
            )}
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {page.hero.title || page.title}
            </h1>
            {page.hero.subtitle && (
              <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-500">
                {page.hero.subtitle}
              </p>
            )}
          </div>
          {page.hero.action && (
            <button
              type="button"
              onClick={handleHeroAction}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-95"
            >
              <span>{page.hero.action.label}</span>
              <span className="text-base leading-none font-bold">+</span>
            </button>
          )}
        </div>
      ) : (
        <PageHeader title={page.title} description={page.subtitle} />
      )}

      {page.sections.map((section, index) => (
        <SectionView
          key={`${section.type}-${index}`}
          section={section}
          theme={theme}
        />
      ))}
      {page.sections.length === 0 && (
        <EmptyState
          title="Halaman ini belum punya komponen"
          description={`${definition.name} tidak menemukan komponen yang bisa dirender untuk halaman ini.`}
        />
      )}
    </div>
  )
}

function SectionView({
  section,
  layout,
  theme,
  onLogin,
}: {
  section: SimSection
  layout?: 'default' | 'auth'
  theme?: SimPage['theme']
  onLogin?: (role: string, username?: string) => void
}) {
  switch (section.type) {
    case 'stats':
      return <StatsSection section={section} theme={theme} />
    case 'text':
      return <TextSection section={section} theme={theme} />
    case 'actions':
      return <ActionsSection section={section} theme={theme} />
    case 'form':
      return (
        <FormSection
          section={section}
          auth={layout === 'auth'}
          theme={theme}
          onLogin={onLogin}
        />
      )
    case 'table':
      return <TableSection section={section} theme={theme} />
    case 'list':
      return <ListSection section={section} theme={theme} />
    case 'cards':
      return <CardsSection section={section} theme={theme} />
    case 'tabs':
      return <TabsSection section={section} theme={theme} />
    case 'transcript':
      return <TranscriptSection section={section} theme={theme} />
    case 'code':
      return <CodeSection section={section} theme={theme} />
    default:
      return null
  }
}

function StatsSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'stats' }>
  theme?: SimPage['theme']
}) {
  const isCustomGrid = section.items.some(
    (i) => i.subItems || i.footerBadge || i.iconSvg || i.tone,
  )

  if (isCustomGrid || !section.title) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {section.items.map((item, idx) => {
          const isDanger = item.tone === 'danger'
          const isSuccess = item.tone === 'success'
          return (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase',
                      isDanger
                        ? 'text-rose-500'
                        : isSuccess
                        ? 'text-emerald-600'
                        : 'text-slate-500',
                    )}
                  >
                    {item.label}
                  </span>
                  {item.iconSvg ? (
                    <SafeIcon svgString={item.iconSvg} className="h-5 w-5 text-slate-400" />
                  ) : null}
                </div>

                <div className="mt-3">
                  <p
                    className={cn(
                      'tracking-tight font-extrabold',
                      item.value.length <= 4 ? 'text-4xl' : 'text-2xl',
                      isDanger ? 'text-rose-500' : 'text-slate-900',
                    )}
                  >
                    {item.value}
                  </p>
                  {item.hint && (
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {item.hint}
                    </p>
                  )}
                </div>
              </div>

              {item.subItems && item.subItems.length > 0 && (
                <div className="mt-4 flex items-center justify-around rounded-xl bg-slate-50 p-2 text-center text-xs">
                  {item.subItems.map((sub, sIdx) => (
                    <div key={sIdx} className="px-2">
                      <span className={cn('font-bold', sub.color || 'text-slate-900')}>
                        {sub.value}{' '}
                      </span>
                      <span className="text-slate-500">{sub.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {item.footerBadge && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  {item.footerBadge.text && (
                    <span className="text-xs text-slate-500">{item.footerBadge.text}</span>
                  )}
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      item.footerBadge.tone === 'warning'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                        : item.footerBadge.tone === 'dark'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700',
                    )}
                  >
                    {item.footerBadge.label}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  return (
    <Card title={section.title} style={cardStyle}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {section.items.map((item) => (
          <div key={`${item.label}-${item.value}`} className="rounded-lg border border-slate-200 p-3">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">{item.label}</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{item.value}</p>
            {item.hint && <p className="mt-0.5 text-[11px] text-slate-400">{item.hint}</p>}
          </div>
        ))}
      </div>
    </Card>
  )
}

function TextSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'text' }>
  theme?: SimPage['theme']
}) {
  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  const textStyle: React.CSSProperties = {
    color: theme?.text?.body?.color,
    fontSize: theme?.text?.body?.fontSize,
    fontWeight: theme?.text?.body?.fontWeight,
  }

  return (
    <Card title={section.title} style={cardStyle}>
      <p className="whitespace-pre-line text-[13px] leading-relaxed text-slate-600" style={textStyle}>
        {section.body}
      </p>
    </Card>
  )
}

function ActionsSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'actions' }>
  theme?: SimPage['theme']
}) {
  const toast = useToast()
  const navigate = useNavigate()

  const handleClick = (action: SimAction) => {
    const l = action.label.toLowerCase()
    if (l.includes('keluar') || l.includes('logout')) {
      window.dispatchEvent(new CustomEvent('sim:logout'))
      return
    }
    if (action.toast) toast(action.toast, 'info')
    if (action.navigateTo) navigate(action.navigateTo)
  }

  const primaryBtnStyle: React.CSSProperties = {
    backgroundColor: theme?.primary?.backgroundColor,
    color: theme?.primary?.color,
    borderRadius: theme?.primary?.borderRadius,
    fontWeight: theme?.primary?.fontWeight,
  }

  const items = (
    <div className="flex flex-wrap gap-2">
      {section.items.map((action) => (
        <Button
          key={action.label}
          variant={action.variant ?? 'secondary'}
          style={action.variant === 'primary' ? primaryBtnStyle : undefined}
          onClick={() => handleClick(action)}
        >
          {action.label}
        </Button>
      ))}
    </div>
  )

  // Tanpa title, section tidak dibungkus Card (tanpa kotak tambahan).
  if (!section.title) return items

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  return <Card title={section.title} style={cardStyle}>{items}</Card>
}

function FormSection({
  section,
  auth,
  theme,
  onLogin,
}: {
  section: Extract<SimSection, { type: 'form' }>
  auth?: boolean
  theme?: SimPage['theme']
  onLogin?: (role: string, username?: string) => void
}) {
  const toast = useToast()
  const navigate = useNavigate()
  const store = useOptionalDatasetStore(section.dataset)
  const [values, setValues] = useState<FormValues>(() => defaultFormValues(section.fields))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setValue = (key: string, value: string | boolean) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateForm(section.fields, values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (store) {
      store.getState().add(values as unknown as Omit<SimRecord, 'id'>)
    }
    if (auth && onLogin) {
      const username = String(
        values.nama_pengguna_username ||
          values.email_username ||
          values.email ||
          values.username ||
          'admin',
      )
      onLogin('ADMIN', username)
    }
    toast(section.successToast ?? `${section.submitLabel} disimulasikan.`, 'success')
    if (section.navigateTo) {
      navigate(section.navigateTo)
    } else {
      setValues(defaultFormValues(section.fields))
    }
  }

  const applyPrefill = () => {
    if (!section.prefill) return
    setValues((current) => ({ ...current, ...section.prefill!.values }))
    toast('Isi otomatis dari asumsi rekonstruksi diterapkan.', 'info')
  }

  const handleLinkRight = useCallback(() => {
    const link = section.linkRight
    if (!link) return
    toast(`Aksi simulasi: ${link.action ?? link.label}.`, 'info')
  }, [section.linkRight, toast])

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  const primaryBtnStyle: React.CSSProperties = {
    backgroundColor: theme?.primary?.backgroundColor,
    color: theme?.primary?.color,
    borderRadius: theme?.primary?.borderRadius,
    fontWeight: theme?.primary?.fontWeight,
  }

  const handleAction = (action: SimAction) => {
    const label = action.label.toLowerCase()
    if (label.includes('keluar') || label.includes('logout')) {
      window.dispatchEvent(new CustomEvent('sim:logout'))
      return
    }
    if (action.toast) toast(action.toast, 'info')
    if (action.navigateTo) navigate(action.navigateTo)
  }

  const groups = !auth && section.groups && section.groups.length > 0 ? section.groups : null

  const formBody = (
    <form onSubmit={handleSubmit} data-testid="sim-form" className="space-y-4">
      {groups ? (
        <div className="space-y-4">
          {groups.map((group, groupIndex) => (
            <Card
              key={group.key || `${group.title || 'grup'}-${groupIndex}`}
              title={group.title}
              description={group.description}
              style={{ ...cardStyle, ...group.style }}
            >
              <div className="space-y-4">
                <FieldGrid
                  fields={group.fields}
                  values={values}
                  errors={errors}
                  onChange={setValue}
                />
                {group.actions && group.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {group.actions.map((action) => (
                      <Button
                        key={action.label}
                        type="button"
                        variant={action.variant ?? 'secondary'}
                        size="sm"
                        style={action.variant === 'primary' ? primaryBtnStyle : undefined}
                        onClick={() => handleAction(action)}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          ))}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="submit"
              variant="primary"
              data-testid="sim-form-submit"
              style={primaryBtnStyle}
            >
              {section.submitLabel}
            </Button>
            {section.prefill && (
              <Button type="button" variant="secondary" onClick={applyPrefill}>
                {section.prefill.label}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <FieldGrid
            fields={section.fields}
            values={values}
            errors={errors}
            onChange={setValue}
            stacked={auth}
            linkRight={section.linkRight}
            onLinkRight={handleLinkRight}
          />
          {auth ? (
            <div className="space-y-3">
              <Button
                type="submit"
                variant="dark"
                className="w-full"
                data-testid="sim-form-submit"
                style={primaryBtnStyle}
              >
                <span>{section.submitLabel}</span>
                <ArrowRightIcon />
              </Button>
              {section.prefill ? (
                <div className="flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    shape="pill"
                    onClick={applyPrefill}
                  >
                    {section.prefill.label}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <Button
                type="submit"
                variant="primary"
                data-testid="sim-form-submit"
                style={primaryBtnStyle}
              >
                {section.submitLabel}
              </Button>
              {section.prefill && (
                <Button type="button" variant="secondary" onClick={applyPrefill}>
                  {section.prefill.label}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </form>
  )

  if (groups) return formBody

  return (
    <Card
      title={auth ? undefined : section.title}
      description={auth ? undefined : section.description}
      className={auth ? 'p-5' : undefined}
      style={cardStyle}
    >
      {formBody}
    </Card>
  )
}

function WorkspaceDetailModal({
  open,
  record,
  onClose,
}: {
  open: boolean
  record: SimRecord | null
  onClose: () => void
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [activeTab, setActiveTab] = useState<'transkrip' | 'notulen' | 'tindak_lanjut'>('transkrip')
  const toast = useToast()

  if (!record) return null

  const title = String(record.dokumen_judul || record.name || record.title || 'Dokumen Rapat')
  const code = String(record.kode_dokumen || record.code || 'RAPAT/2026/001')
  const date = String(record.jadwal_sesi || record.date || '2026-11-17 09:00 s.d 11:00')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={`Kode: ${code} • Jadwal: ${date}`}
      width="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <span className="text-xs text-slate-400">Mode Sandbox Lokal • Tidak terhubung API asli</span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                toast('Notulen rapat berhasil disalin ke clipboard.', 'success')
              }}
            >
              Salin Notulen
            </Button>
            <Button variant="dark" size="sm" onClick={onClose}>
              Selesai & Tutup
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Audio Player Bar */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-900 p-3.5 text-white shadow-sm">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-500 text-white transition hover:bg-emerald-400 active:scale-95"
            title={isPlaying ? 'Pause' : 'Play Audio'}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current ml-0.5">
                <path d="M5 3l14 9-14 9V3z" />
              </svg>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>{isPlaying ? '00:14 / 45:20' : '00:00 / 45:20'}</span>
              <span className="text-emerald-400">Faster-Whisper INT8 (Active)</span>
            </div>
            {/* Visual waveform bars */}
            <div className="mt-2 flex h-5 items-end gap-1 overflow-hidden">
              {[40, 65, 30, 85, 95, 45, 60, 100, 75, 50, 90, 65, 40, 80, 55, 30, 70, 90, 85, 60, 45, 75, 95, 35, 60, 80, 50, 65, 40, 55].map((h, i) => (
                <span
                  key={i}
                  className={cn(
                    'w-1 rounded-full transition-all duration-300',
                    isPlaying && i <= 8 ? 'bg-emerald-400' : 'bg-slate-700',
                  )}
                  style={{ height: isPlaying ? `${Math.max(20, (h * (1 + (i % 3) * 0.15)) % 100)}%` : `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('transkrip')}
            className={cn(
              'border-b-2 px-4 py-2.5 transition',
              activeTab === 'transkrip'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800',
            )}
          >
            Transkripsi Suara (AI)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notulen')}
            className={cn(
              'border-b-2 px-4 py-2.5 transition',
              activeTab === 'notulen'
                ? 'border-b-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800',
            )}
          >
            Ringkasan & Notulen
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tindak_lanjut')}
            className={cn(
              'border-b-2 px-4 py-2.5 transition',
              activeTab === 'tindak_lanjut'
                ? 'border-b-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800',
            )}
          >
            Action Items (3)
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'transkrip' && (
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1 text-xs">
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                <span className="font-semibold text-slate-700">Pembicara 1 (Pimpinan)</span>
                <span>00:02 - 00:08</span>
              </div>
              <p className="mt-1 text-slate-800 leading-relaxed">
                "Selamat pagi semuanya, hari ini kita konfirmasi hasil mapping dashboard factory dan integrasi data utilitas."
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                <span className="font-semibold text-slate-700">Pembicara 2 (Lead Engineer)</span>
                <span>00:09 - 00:24</span>
              </div>
              <p className="mt-1 text-slate-800 leading-relaxed">
                "Untuk pipeline sensor sudah terhubung, hanya tersisa validasi latency di edge gateway sebelum cutover minggu depan."
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50/50 p-3 border border-emerald-200/50">
              <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                <span className="font-semibold text-emerald-800">Pembicara 1 (Pimpinan)</span>
                <span className="text-emerald-600 font-bold">00:25 - 00:35 (Live)</span>
              </div>
              <p className="mt-1 text-slate-800 leading-relaxed">
                "Baik, sepakat. Pastikan SLA downtime tidak melebihi 15 menit selama proses maintenance."
              </p>
            </div>
          </div>
        )}

        {activeTab === 'notulen' && (
          <div className="space-y-2 text-xs leading-relaxed text-slate-700 p-2">
            <h4 className="font-bold text-slate-900">Poin Kesepakatan Utama:</h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>Penyelarasan mapping dashboard utility dengan arsitektur factory IoT.</li>
              <li>Validasi latensi edge gateway ditargetkan tuntas sebelum Jumat pukul 17:00.</li>
              <li>Eskalasi 3 overdue items ke divisi operasional.</li>
            </ul>
          </div>
        )}

        {activeTab === 'tindak_lanjut' && (
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="rounded border-slate-300" />
                <span className="line-through text-slate-400">Verifikasi konektor telemetry MQTT</span>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">Selesai</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-rose-200 bg-rose-50/40">
              <div className="flex items-center gap-2">
                <input type="checkbox" className="rounded border-rose-300" />
                <span className="font-semibold text-slate-800">Finalisasi dokumen mapping failover</span>
              </div>
              <span className="text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded font-mono font-bold">Overdue</span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

function TableSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'table' }>
  theme?: SimPage['theme']
}) {
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const store = useDatasetStore(section.dataset)
  const rows = store((state) => state.items)

  const dataset = useDatasetForSection(section.dataset)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<SimRecord | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [studioRecord, setStudioRecord] = useState<SimRecord | null>(null)
  const [studioOpen, setStudioOpen] = useState(false)
  const [values, setValues] = useState<FormValues>(() => defaultFormValues(dataset.fields))
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Event listener untuk memicu pembukaan form tambah data dari tombol Hero
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail?.dataset || detail.dataset === section.dataset) {
        openCreate()
      }
    }
    window.addEventListener('sim:open-create', handler)
    return () => window.removeEventListener('sim:open-create', handler)
  }, [section.dataset])

  const handleRowAction = (row: SimRecord) => {
    if (
      section.rowActionIntent === 'detail' ||
      (section.rowActionLabel &&
        (section.rowActionLabel.toLowerCase().includes('buka') ||
          section.rowActionLabel.toLowerCase().includes('studio') ||
          section.rowActionLabel.toLowerCase().includes('detail') ||
          section.rowActionLabel.toLowerCase().includes('lihat') ||
          section.rowActionLabel.toLowerCase().includes('inspect')))
    ) {
      setStudioRecord(row)
      setStudioOpen(true)
    } else {
      openEdit(row)
    }
  }

  const handleHeaderAction = () => {
    if (!section.headerAction) return
    const act = section.headerAction
    if (act.navigateTo) {
      navigate(act.navigateTo)
    } else if (act.intent === 'export') {
      toast('Mengekspor data tabel (.csv)...', 'info')
    } else {
      toast(act.toast || `Aksi: ${act.label}`, 'info')
    }
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (needle) {
        const searchable = dataset.searchKeys ?? dataset.fields.map((field) => field.key)
        const hit = searchable.some((key) =>
          String(row[key] ?? '').toLowerCase().includes(needle),
        )
        if (!hit) return false
      }
      for (const [key, value] of Object.entries(filters)) {
        if (value && String(row[key] ?? '') !== value) return false
      }
      return true
    })
  }, [dataset, filters, query, rows])

  const openCreate = () => {
    setEditing(null)
    setValues(defaultFormValues(dataset.fields))
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (row: SimRecord) => {
    const next: FormValues = {}
    for (const field of dataset.fields) {
      const value = row[field.key]
      next[field.key] = typeof value === 'boolean' ? value : String(value ?? '')
    }
    setEditing(row)
    setValues(next)
    setErrors({})
    setModalOpen(true)
  }

  const save = () => {
    const nextErrors = validateForm(dataset.fields, values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (editing) {
      store.getState().update(editing.id, values as unknown as Partial<Omit<SimRecord, 'id'>>)
      toast('Data simulasi diperbarui.', 'success')
    } else {
      store.getState().add(values as unknown as Omit<SimRecord, 'id'>)
      toast('Data simulasi ditambahkan.', 'success')
    }
    setModalOpen(false)
  }

  const remove = async (row: SimRecord) => {
    const ok = await confirm({
      title: 'Hapus data simulasi?',
      description: 'Data ini hanya ada di browser Anda dan bisa dikembalikan lewat reset.',
      confirmLabel: 'Hapus',
      tone: 'danger',
    })
    if (!ok) return
    store.getState().remove(row.id)
    toast('Data simulasi dihapus.', 'success')
  }

  const columns: TableColumn<SimRecord>[] = dataset.columns.map((column) => ({
    key: column.key,
    label: column.label,
    align: column.type === 'number' ? 'right' : 'left',
    render:
      column.type === 'action'
        ? (row) =>
            section.rowActionLabel ? (
              <button
                type="button"
                onClick={() => handleRowAction(row)}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-95"
              >
                <span>{section.rowActionLabel}</span>
                <span className="text-[10px]">↗</span>
              </button>
            ) : (
              <div className="flex gap-1">
                <Button size="sm" onClick={() => openEdit(row)}>
                  Ubah
                </Button>
                <Button size="sm" variant="danger" onClick={() => void remove(row)}>
                  Hapus
                </Button>
              </div>
            )
        : column.type === 'status'
          ? (row) => {
              const value = String(row[column.key] ?? '')
              return (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold tracking-wide text-slate-700">
                  {value}
                </span>
              )
            }
        : column.key === 'dokumen_judul'
          ? (row) => (
              <div>
                <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                  {String(row[column.key] ?? '')}
                </p>
                {row.kode_dokumen ? (
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {String(row.kode_dokumen)}
                  </p>
                ) : null}
              </div>
            )
          : column.template
            ? (row) => renderTemplate(column.template!, row)
            : undefined,
  }))

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  const primaryBtnStyle: React.CSSProperties = {
    backgroundColor: theme?.primary?.backgroundColor,
    color: theme?.primary?.color,
    borderRadius: theme?.primary?.borderRadius,
    fontWeight: theme?.primary?.fontWeight,
  }

  return (
    <Card
      title={section.title}
      description={section.subtitle || section.description}
      actions={
        section.headerAction ? (
          <button
            type="button"
            onClick={handleHeaderAction}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
          >
            <span>{section.headerAction.label}</span>
            <span className="text-[11px]">↗</span>
          </button>
        ) : undefined
      }
      style={cardStyle}
    >
      <div className="space-y-3">
        {!section.hideSearch && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <label className="sim-label" htmlFor={`search-${dataset.key}`}>
                Cari
              </label>
              <input
                id={`search-${dataset.key}`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Cari ${dataset.label.toLowerCase()}…`}
                className="sim-input"
                data-testid={`search-${dataset.key}`}
              />
            </div>

            {(section.filters ?? []).map((filter) => (
              <div key={filter.key} className="min-w-[160px]">
                <label className="sim-label" htmlFor={`filter-${filter.key}`}>
                  {filter.label}
                </label>
                <Select
                  id={`filter-${filter.key}`}
                  value={filters[filter.key] ?? ''}
                  onChange={(next) =>
                    setFilters((current) => ({ ...current, [filter.key]: next }))
                  }
                  options={filter.options}
                  placeholder="Semua"
                  data-testid={`filter-${filter.key}`}
                />
              </div>
            ))}

            {section.createLabel && (
              <Button
                variant="primary"
                onClick={openCreate}
                data-testid={`add-${dataset.key}`}
                style={primaryBtnStyle}
              >
                {section.createLabel}
              </Button>
            )}
          </div>
        )}

        <DataTable
          columns={columns}
          rows={visible}
          rowKey={(row) => row.id}
          data-testid={`table-${dataset.key}`}
          empty={
            <EmptyState
              title="Belum ada data"
              description="Tambahkan data baru atau ubah kata kunci pencarian."
              action={
                <Button variant="primary" onClick={openCreate} style={primaryBtnStyle}>
                  {section.createLabel ?? 'Tambah data'}
                </Button>
              }
            />
          }
        />
        <p className="text-[11px] text-slate-400">
          {visible.length} dari {rows.length} baris · data lokal, bukan data asli
        </p>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Ubah ${dataset.label}` : section.createLabel ?? `Tambah ${dataset.label}`}
        description="Perubahan hanya tersimpan di browser ini."
        onClose={() => setModalOpen(false)}
        width="lg"
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              variant="primary"
              onClick={save}
              data-testid={`save-${dataset.key}`}
              style={primaryBtnStyle}
            >
              Simpan
            </Button>
          </>
        }
      >
        <FieldGrid
          fields={dataset.fields}
          values={values}
          errors={errors}
          onChange={(key, value) => {
            setValues((current) => ({ ...current, [key]: value }))
            setErrors((current) => {
              if (!current[key]) return current
              const next = { ...current }
              delete next[key]
              return next
            })
          }}
          idPrefix={`table-${dataset.key}`}
        />
      </Modal>

      <WorkspaceDetailModal
        open={studioOpen}
        record={studioRecord}
        onClose={() => setStudioOpen(false)}
      />
    </Card>
  )
}

function ListSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'list' }>
  theme?: SimPage['theme']
}) {
  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  return (
    <Card title={section.title} description={section.description} style={cardStyle}>
      <ul className="divide-y divide-slate-100">
        {section.items.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3 py-2.5">
            <span className="text-[13px] text-slate-700">{item.label}</span>
            {item.meta && <span className="text-[11px] text-slate-400">{item.meta}</span>}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function CardsSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'cards' }>
  theme?: SimPage['theme']
}) {
  const toast = useToast()
  const navigate = useNavigate()

  const handleAction = (action: SimAction) => {
    const label = action.label.toLowerCase()
    if (label.includes('keluar') || label.includes('logout')) {
      window.dispatchEvent(new CustomEvent('sim:logout'))
      return
    }
    if (action.toast) toast(action.toast, 'info')
    if (action.navigateTo) navigate(action.navigateTo)
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  const columns = section.columns && section.columns > 0 ? section.columns : 2

  return (
    <Card title={section.title} description={section.description} style={cardStyle}>
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${Math.min(columns, 4)}, minmax(0, 1fr))` }}
      >
        {section.items.map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  {item.iconSvg && (
                    <SafeIcon svgString={item.iconSvg} className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-[13px] font-bold text-slate-900">{item.title}</h3>
                    {item.subtitle && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.subtitle}</p>
                    )}
                  </div>
                </div>
                {item.badge && <Badge tone="neutral">{item.badge}</Badge>}
              </div>
              {item.description && (
                <p className="mt-2 text-[12px] leading-relaxed text-slate-600">{item.description}</p>
              )}
              {item.meta && (
                <p className="mt-2 font-mono text-[10px] text-slate-400">{item.meta}</p>
              )}
            </div>
            {item.actions && item.actions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {item.actions.map((action) => (
                  <Button
                    key={action.label}
                    type="button"
                    size="sm"
                    variant={action.variant ?? 'secondary'}
                    onClick={() => handleAction(action)}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}

function TabsSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'tabs' }>
  theme?: SimPage['theme']
}) {
  const [active, setActive] = useState(0)
  const current = section.tabs[Math.min(active, section.tabs.length - 1)]

  if (!current) return null

  return (
    <div className="space-y-4" style={section.style}>
      {section.title && (
        <h2 className="text-sm font-bold tracking-tight text-slate-900">{section.title}</h2>
      )}
      <div
        role="tablist"
        className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-slate-100/70 p-1"
      >
        {section.tabs.map((tab, index) => (
          <button
            key={tab.key || `${tab.label}-${index}`}
            type="button"
            role="tab"
            aria-selected={index === active}
            onClick={() => setActive(index)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-semibold transition',
              index === active
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800',
            )}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 font-mono text-[9px] text-slate-600">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="space-y-4">
        {current.sections.map((child, index) => (
          <SectionView
            key={`${child.type}-${index}`}
            section={child}
            theme={theme}
          />
        ))}
      </div>
    </div>
  )
}

function TranscriptSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'transcript' }>
  theme?: SimPage['theme']
}) {
  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  return (
    <Card title={section.title} description={section.description} style={cardStyle}>
      <div className="space-y-2">
        {section.items.map((line, index) => (
          <div
            key={`${line.time || 'line'}-${index}`}
            className="flex flex-col gap-1 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 sm:flex-row sm:items-start sm:gap-3"
          >
            {line.time && (
              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                {line.time}
              </span>
            )}
            <div className="min-w-0">
              {line.speaker && (
                <span className="mr-1 text-[11px] font-semibold text-slate-700">{line.speaker}</span>
              )}
              <span className="text-[12px] leading-relaxed text-slate-700">{line.text}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function CodeSection({
  section,
  theme,
}: {
  section: Extract<SimSection, { type: 'code' }>
  theme?: SimPage['theme']
}) {
  const cardStyle: React.CSSProperties = {
    backgroundColor: theme?.card?.backgroundColor,
    borderColor: theme?.card?.borderColor,
    borderRadius: theme?.card?.borderRadius,
    boxShadow: theme?.card?.boxShadow,
    padding: theme?.card?.padding,
    ...section.style,
  }

  return (
    <Card title={section.title} style={cardStyle}>
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-[12px] leading-relaxed text-slate-100">
        <code>{section.body}</code>
      </pre>
    </Card>
  )
}

/** Dataset dicari dari definisi lewat context ringan (tanpa prop drilling). */
function useDatasetForSection(key: string): SimDataset {
  const definition = useContext(DefinitionContext)
  const dataset = definition?.datasets.find((candidate) => candidate.key === key)
  if (!dataset) {
    throw new Error(`Dataset "${key}" tidak ditemukan untuk tabel.`)
  }
  return dataset
}

function statusTone(value: string): BadgeTone {
  if (/^2/.test(value)) return 'success'
  if (/^4/.test(value)) return 'warning'
  if (/^5/.test(value)) return 'danger'
  return 'neutral'
}

function renderTemplate(template: string, row: SimRecord): string {
  return template.replace(/\{([^}]+)\}/g, (_, raw: string) => {
    const key = raw.trim()
    return String(row[key] ?? '')
  })
}


