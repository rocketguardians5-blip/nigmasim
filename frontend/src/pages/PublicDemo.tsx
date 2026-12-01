import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { demoApi } from '../lib/demo'
import type { DemoLinkPublic, DemoScenario } from '../lib/demo'
import { analyticsApi } from '../lib/analytics'
import { Alert, Badge, Button, Card, EmptyState, Field, PageHeader, Spinner } from '../components/ui'

export function PublicDemoPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [demoInfo, setDemoInfo] = useState<DemoLinkPublic | null>(null)
  const [scenario, setScenario] = useState<DemoScenario | null>(null)
  const [screens, setScreens] = useState<any[]>([])
  const [password, setPassword] = useState('')
  const [demoAccessToken, setDemoAccessToken] = useState<string | null>(null)
  const [stage, setStage] = useState<'loading' | 'password' | 'lead' | 'screens' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Lead registration state
  const [leadName, setLeadName] = useState('')
  const [leadEmail, setLeadEmail] = useState('')
  const [leadCompany, setLeadCompany] = useState('')

  // Presentation mode state
  const [viewMode, setViewMode] = useState<'grid' | 'present'>('present')
  const [slideIdx, setSlideIdx] = useState(0)
  const presentRef = useRef<HTMLDivElement | null>(null)
  const startedAtRef = useRef<number>(Date.now())
  const completionSentRef = useRef<boolean>(false)

  const leadStorageKey = token ? `nigmasim.lead.${token}` : null

  const loadScreens = useCallback(async (demoLinkToken: string, accessToken?: string) => {
    try {
      const data = await demoApi.getDemoScreens(demoLinkToken, accessToken)
      setScreens(data || [])
      setSlideIdx(0)
      startedAtRef.current = Date.now()
    } catch {
      setError('Gagal memuat layar demo')
    }
  }, [])

  const enterScreensOrLead = useCallback(
    async (
      demoLinkToken: string,
      requireLead: boolean | undefined,
      accessToken?: string,
    ) => {
      const alreadySubmitted =
        leadStorageKey && typeof sessionStorage !== 'undefined'
          ? sessionStorage.getItem(leadStorageKey) === '1'
          : false
      if (requireLead && !alreadySubmitted) {
        setStage('lead')
      } else {
        setStage('screens')
        await loadScreens(demoLinkToken, accessToken)
      }
    },
    [leadStorageKey, loadScreens],
  )

  const loadDemo = useCallback(async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    setStage('loading')
    try {
      const info = await demoApi.getPublicDemo(token)
      setDemoInfo(info)
      setScenario(info.scenario ?? null)
      if (info.password_required) {
        setStage('password')
      } else {
        await enterScreensOrLead(token, info.require_lead)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo tidak ditemukan')
      setStage('error')
    } finally {
      setBusy(false)
    }
  }, [token, enterScreensOrLead])

  const verifyPassword = useCallback(async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      const result = await demoApi.verifyDemoPassword(token, password)
      if (result.access_granted) {
        const accessToken = result.access_token ?? undefined
        setDemoAccessToken(accessToken ?? null)
        if (result.scenario) setScenario(result.scenario)
        await enterScreensOrLead(token, result.require_lead ?? demoInfo?.require_lead, accessToken)
      } else {
        setError(result.message || 'Verifikasi gagal')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifikasi gagal')
    } finally {
      setBusy(false)
    }
  }, [token, password, demoInfo?.require_lead, enterScreensOrLead])

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      await demoApi.submitLead(
        token,
        { name: leadName, email: leadEmail, company: leadCompany || null },
        demoAccessToken ?? undefined,
      )
      if (leadStorageKey && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(leadStorageKey, '1')
      }
      setStage('screens')
      await loadScreens(token, demoAccessToken ?? undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim registrasi')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void loadDemo()
  }, [loadDemo])

  // Keyboard navigation in presentation mode
  useEffect(() => {
    if (stage !== 'screens' || viewMode !== 'present' || screens.length === 0) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSlideIdx((i) => Math.min(screens.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stage, viewMode, screens.length])

  // Record completion & duration when reaching the final slide
  useEffect(() => {
    if (
      stage === 'screens' &&
      viewMode === 'present' &&
      screens.length > 0 &&
      slideIdx === screens.length - 1 &&
      !completionSentRef.current &&
      token
    ) {
      completionSentRef.current = true
      const seconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
      void analyticsApi.recordVisit({
        path: `/public/demo/${token}`,
        duration_seconds: seconds,
        tutorial_completed: true,
      })
    }
  }, [stage, viewMode, slideIdx, screens.length, token])

  const notesByScreen = useMemo(() => {
    const map = new Map<number, { title: string; notes: string | null }>()
    for (const step of scenario?.steps ?? []) {
      map.set(step.screen_id, {
        title: step.title,
        notes: step.instructor_notes ?? null,
      })
    }
    return map
  }, [scenario])

  const currentScreen = screens[slideIdx]
  const currentStepMeta = currentScreen ? notesByScreen.get(currentScreen.id) : undefined

  const toggleFullscreen = () => {
    const el = presentRef.current ?? document.documentElement
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.()
    } else {
      void document.exitFullscreen?.()
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <PageHeader
        title={demoInfo?.name ?? 'Demo Publik'}
        description={demoInfo?.description ?? 'Bagikan layar aplikasi tanpa login'}
        actions={
          stage === 'screens' && screens.length > 0 ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={viewMode === 'present' ? 'primary' : 'secondary'}
                onClick={() => setViewMode('present')}
              >
                Mode Presentasi
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'grid' ? 'primary' : 'secondary'}
                onClick={() => setViewMode('grid')}
              >
                Grid ({screens.length})
              </Button>
              {viewMode === 'present' && (
                <Button size="sm" variant="secondary" onClick={toggleFullscreen}>
                  Fullscreen
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      {error && (
        <div className="mb-4">
          <Alert tone="danger" title="Gagal">{error}</Alert>
        </div>
      )}

      {stage === 'loading' && (
        <div className="grid h-64 place-items-center">
          <Spinner className="h-7 w-7 text-brand-600" />
        </div>
      )}

      {stage === 'password' && (
        <Card title="Verifikasi Password" description="Masukkan sandi untuk membuka demo ini.">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void verifyPassword()
            }}
          >
            <Field label="Password" required>
              <input
                className="input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              variant="ghost"
              size="sm"
              aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
            >
              {showPassword ? 'Sembunyikan' : 'Lihat'}
            </Button>
            <div className="mt-4 flex justify-end">
              <Button type="submit" loading={busy}>
                Buka Demo
              </Button>
            </div>
          </form>
        </Card>
      )}

      {stage === 'lead' && (
        <Card
          title="Registrasi Pengunjung"
          description="Isi data singkat berikut sebelum melanjutkan ke demo produk."
        >
          <form onSubmit={submitLead} className="space-y-3">
            <Field label="Nama lengkap" required>
              <input
                className="input"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Nama Anda"
              />
            </Field>
            <Field label="Email kerja" required>
              <input
                className="input"
                type="email"
                required
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                placeholder="nama@perusahaan.com"
              />
            </Field>
            <Field label="Perusahaan (opsional)">
              <input
                className="input"
                value={leadCompany}
                onChange={(e) => setLeadCompany(e.target.value)}
                placeholder="PT Contoh Indonesia"
              />
            </Field>
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={busy}>
                Lanjut ke Demo
              </Button>
            </div>
          </form>
        </Card>
      )}

      {stage === 'screens' && (
        <div className="space-y-4">
          {screens.length === 0 ? (
            <EmptyState
              title="Belum ada layar"
              description="Pemilik demo belum menambahkan layar ke dalam link ini."
            />
          ) : viewMode === 'present' && currentScreen ? (
            <div ref={presentRef} className="rounded-xl border border-slate-200 bg-white p-4">
              {scenario && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <Badge tone="info">Skenario: {scenario.name}</Badge>
                    {currentStepMeta?.title && (
                      <span className="ml-2 text-xs font-medium text-slate-700">
                        {currentStepMeta.title}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">Gunakan tombol panah ← / →</span>
                </div>
              )}

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                {token && (
                  <img
                    src={demoApi.screenshotUrl(token, currentScreen.id, demoAccessToken ?? undefined)}
                    alt={currentScreen.title}
                    className="mx-auto max-h-[70vh] w-full object-contain"
                  />
                )}
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-[#4268ff] transition-all"
                  style={{ width: `${((slideIdx + 1) / screens.length) * 100}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {currentScreen.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    Langkah {slideIdx + 1} dari {screens.length} · v{currentScreen.capture_version}{' '}
                    · {currentScreen.category ?? 'Tanpa kategori'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={slideIdx === 0}
                    onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    size="sm"
                    disabled={slideIdx >= screens.length - 1}
                    onClick={() => setSlideIdx((i) => Math.min(screens.length - 1, i + 1))}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>

              {currentStepMeta?.notes && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
                  <span className="font-semibold">Catatan Presenter:</span> {currentStepMeta.notes}
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {screens.map((screen, index) => (
                <Card key={screen.id} title={screen.title} description={screen.source_url}>
                  <button
                    type="button"
                    onClick={() => {
                      setSlideIdx(index)
                      setViewMode('present')
                    }}
                    className="mb-3 block aspect-video w-full overflow-hidden rounded bg-slate-100 text-left"
                    title="Buka dalam mode presentasi"
                  >
                    {token && (
                      <img
                        src={demoApi.screenshotUrl(token, screen.id, demoAccessToken ?? undefined)}
                        alt={screen.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </button>
                  <p className="truncate text-xs text-slate-500">
                    v{screen.capture_version} · {screen.category ?? 'Tanpa kategori'}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {stage === 'error' && (
        <div className="py-12 text-center">
          <Alert tone="danger" title="Demo tidak tersedia">{error}</Alert>
          <Button onClick={() => navigate(-1)}>Kembali</Button>
        </div>
      )}
    </div>
  )
}
