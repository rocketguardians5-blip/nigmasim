import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { demoApi } from '../lib/demo'
import type { DemoLinkPublic } from '../lib/demo'
import { Alert, Button, Card, EmptyState, Field, PageHeader, Spinner } from '../components/ui'

export function PublicDemoPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [demoInfo, setDemoInfo] = useState<DemoLinkPublic | null>(null)
  const [screens, setScreens] = useState<any[]>([])
  const [password, setPassword] = useState('')
  const [demoAccessToken, setDemoAccessToken] = useState<string | null>(null)
  const [stage, setStage] = useState<'loading' | 'password' | 'screens' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const loadScreens = useCallback(async (demoLinkToken: string, accessToken?: string) => {
    try {
      const data = await demoApi.getDemoScreens(demoLinkToken, accessToken)
      setScreens(data || [])
    } catch {
      setError('Gagal memuat layar demo')
    }
  }, [])

  const loadDemo = useCallback(async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    setStage('loading')
    try {
      const info = await demoApi.getPublicDemo(token)
      setDemoInfo(info)
      if (info.password_required) {
        setStage('password')
      } else {
        setStage('screens')
        await loadScreens(token)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo tidak ditemukan')
      setStage('error')
    } finally {
      setBusy(false)
    }
  }, [token, loadScreens])

  const verifyPassword = useCallback(async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      const result = await demoApi.verifyDemoPassword(token, password)
      if (result.access_granted) {
        const accessToken = result.access_token ?? undefined
        setDemoAccessToken(accessToken ?? null)
        setStage('screens')
        await loadScreens(token, accessToken)
      } else {
        setError(result.message || 'Verifikasi gagal')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifikasi gagal')
    } finally {
      setBusy(false)
    }
  }, [token, password, loadScreens])

  useEffect(() => {
    void loadDemo()
  }, [loadDemo])

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <PageHeader
        title={demoInfo?.name ?? 'Demo Publik'}
        description={demoInfo?.description ?? 'Bagikan layar aplikasi tanpa login'}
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

      {stage === 'screens' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Layar Demo</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">{screens.length} layar</span>
              <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
                Kembali
              </Button>
            </div>
          </div>

          {screens.length === 0 ? (
            <EmptyState title="Belum ada layar" description="Pemilik demo belum menambahkan layar ke dalam link ini." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {screens.map((screen) => (
                <Card key={screen.id} title={screen.title} description={screen.source_url}>
                  <div className="aspect-video bg-slate-100 rounded overflow-hidden mb-3">
                    {token && (
                      <img
                        src={demoApi.screenshotUrl(token, screen.id, demoAccessToken ?? undefined)}
                        alt={screen.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    v{screen.capture_version} · {screen.category ?? 'Tanpa kategori'}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {stage === 'error' && (
        <div className="text-center py-12">
          <Alert tone="danger" title="Demo tidak tersedia">{error}</Alert>
          <Button onClick={() => navigate(-1)}>Kembali</Button>
        </div>
      )}
    </div>
  )
}
