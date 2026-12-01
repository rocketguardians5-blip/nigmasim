import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
} from '../components/ui'
import { ApiError, systemApi, type SystemInfo } from '../lib/api'
import { getWorkerUrl, setWorkerUrl, workerApi } from '../lib/capture'
import { simulationApi } from '../lib/simulation'

export function SettingsPage() {
  // System Info
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null)
  const [loadingSys, setLoadingSys] = useState(true)
  const [sysError, setSysError] = useState<string | null>(null)

  // Worker Settings
  const [workerUrlInput, setWorkerUrlInput] = useState<string>(() => getWorkerUrl())
  const [workerOnline, setWorkerOnline] = useState<boolean | null>(null)
  const [workerChecking, setWorkerChecking] = useState(false)
  const [workerNotice, setWorkerNotice] = useState<string | null>(null)

  // Runtime status
  const [runtimeRunning, setRuntimeRunning] = useState<boolean | null>(null)
  const [runtimeChecking, setRuntimeChecking] = useState(false)
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null)

  const loadSystemInfo = useCallback(async () => {
    setLoadingSys(true)
    try {
      const data = await systemApi.info()
      setSysInfo(data)
      setSysError(null)
    } catch (err) {
      setSysError(err instanceof ApiError ? err.message : 'Gagal memuat informasi sistem')
    } finally {
      setLoadingSys(false)
    }
  }, [])

  const checkWorker = useCallback(async () => {
    setWorkerChecking(true)
    setWorkerNotice(null)
    try {
      const health = await workerApi.health()
      setWorkerOnline(health.status === 'ok')
      setWorkerNotice('Worker aktif dan merespons dengan normal.')
    } catch {
      setWorkerOnline(false)
      setWorkerNotice('Worker tidak merespons. Pastikan script worker dijalankan di terminal operator.')
    } finally {
      setWorkerChecking(false)
    }
  }, [])

  const checkRuntime = useCallback(async () => {
    setRuntimeChecking(true)
    setRuntimeNotice(null)
    try {
      const res = await simulationApi.runtimeStatus()
      setRuntimeRunning(res.running)
      setRuntimeNotice(res.running ? `Runtime aktif di port ${res.port}` : 'Runtime belum berjalan.')
    } catch {
      setRuntimeRunning(false)
      setRuntimeNotice('Gagal memeriksa status runtime.')
    } finally {
      setRuntimeChecking(false)
    }
  }, [])

  const ensureRuntime = async () => {
    setRuntimeChecking(true)
    try {
      const res = await simulationApi.ensureRuntime()
      setRuntimeRunning(true)
      setRuntimeNotice(`Runtime dipastikan aktif di port ${res.port} (${res.status})`)
    } catch (err) {
      setRuntimeNotice(err instanceof ApiError ? err.message : 'Gagal menyalakan runtime')
    } finally {
      setRuntimeChecking(false)
    }
  }

  useEffect(() => {
    void loadSystemInfo()
    void checkWorker()
    void checkRuntime()
  }, [loadSystemInfo, checkWorker, checkRuntime])

  function handleSaveWorkerUrl() {
    const clean = workerUrlInput.trim().replace(/\/+$/, '')
    setWorkerUrl(clean)
    setWorkerUrlInput(clean)
    setWorkerNotice(`URL worker disimpan: ${clean}`)
    setTimeout(() => void checkWorker(), 100)
  }

  function handleResetWorkerUrl() {
    setWorkerUrl('')
    setWorkerUrlInput('http://127.0.0.1:8010')
    setWorkerNotice('URL worker dikembalikan ke default (http://127.0.0.1:8010)')
    setTimeout(() => void checkWorker(), 100)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Konfigurasi platform, status service, capture worker, dan integrasi AI Vision."
      />

      {/* 1. Capture Worker Connection */}
      <Card
        title="Capture Worker"
        description="Pengaturan alamat worker Playwright. Di perangkat operator, Chromium dijalankan headed (bisa dilihat)."
        actions={
          <Badge tone={workerOnline === true ? 'success' : workerOnline === false ? 'danger' : 'neutral'}>
            {workerOnline === true ? 'Online' : workerOnline === false ? 'Offline' : 'Belum Dicek'}
          </Badge>
        }
      >
        <div className="space-y-4">
          {workerNotice && (
            <Alert tone={workerOnline ? 'success' : 'danger'}>{workerNotice}</Alert>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field
                label="URL Capture Worker"
                hint="Default: http://127.0.0.1:8010. Jika operator memakai laptop lain di jaringan WiFi yang sama, masukkan http://<IP_LAPTOP>:8010"
              >
                <input
                  className="input font-mono text-sm"
                  value={workerUrlInput}
                  onChange={(e) => setWorkerUrlInput(e.target.value)}
                  placeholder="http://127.0.0.1:8010"
                />
              </Field>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSaveWorkerUrl}>Simpan</Button>
              <Button variant="secondary" onClick={handleResetWorkerUrl}>Reset</Button>
              <Button variant="secondary" onClick={checkWorker} loading={workerChecking}>
                Cek Koneksi
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Cara menyalakan worker:</p>
            <code className="mt-1 block font-mono text-slate-700">
              powershell -ExecutionPolicy Bypass -File .\start-capture-worker.ps1
            </code>
            <p className="mt-1 text-slate-500">
              Worker berjalan di host port 8010 dan membuka jendela Chromium nyata untuk merekam interaksi.
            </p>
          </div>
        </div>
      </Card>

      {/* 2. AI Vision & Multimodal Status */}
      <Card
        title="Integrasi AI Vision & Reconstruction"
        description="Status model AI yang dipakai untuk analisis screenshot dan deteksi komponen semantik."
      >
        {loadingSys ? (
          <div className="py-6 text-center">
            <Spinner className="mx-auto h-6 w-6 text-slate-300" />
          </div>
        ) : sysError ? (
          <Alert tone="danger">{sysError}</Alert>
        ) : sysInfo ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-900">Google Gemini Vision (Multimodal Engine)</span>
                <Badge tone={sysInfo.ai_vision.gemini_configured ? 'success' : 'warning'}>
                  {sysInfo.ai_vision.gemini_configured ? 'Terpasang' : 'Belum Dikonfigurasi'}
                </Badge>
              </div>
              <dl className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-slate-600">
                <div className="rounded bg-slate-50 p-2">
                  <dt className="text-slate-500">Model Utama:</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-800">{sysInfo.ai_vision.gemini_model || '—'}</dd>
                </div>
                <div className="rounded bg-slate-50 p-2">
                  <dt className="text-slate-500">Fallback Models:</dt>
                  <dd className="mt-0.5 font-mono text-slate-800">
                    {sysInfo.ai_vision.gemini_fallbacks?.length ? sysInfo.ai_vision.gemini_fallbacks.join(', ') : 'None'}
                  </dd>
                </div>
                <div className="rounded bg-slate-50 p-2">
                  <dt className="text-slate-500">Auto-Fallback:</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {sysInfo.ai_vision.gemini_fallback_enabled ? 'Aktif' : 'Nonaktif'}
                  </dd>
                </div>
              </dl>
            </div>
            <p className="text-[11px] text-slate-500">
              * Kredensial AI disimpan di <code>.env</code> backend dan tidak pernah ditransmisikan ke browser.
            </p>
          </div>
        ) : null}
      </Card>

      {/* 3. Simulation Runtime */}
      <Card
        title="Simulation Runtime Server"
        description="Lobby dan container simulasi interaktif yang dihasilkan dari rekonstruksi UI."
        actions={
          <Badge tone={runtimeRunning === true ? 'success' : runtimeRunning === false ? 'danger' : 'neutral'}>
            {runtimeRunning === true ? 'Aktif (Port 5180)' : runtimeRunning === false ? 'Mati' : 'Memeriksa...'}
          </Badge>
        }
      >
        <div className="space-y-3">
          {runtimeNotice && (
            <Alert tone={runtimeRunning ? 'info' : 'warning'}>{runtimeNotice}</Alert>
          )}
          <div className="flex items-center gap-2">
            <Button onClick={ensureRuntime} loading={runtimeChecking}>
              Pastikan Runtime Aktif
            </Button>
            <Button variant="secondary" onClick={checkRuntime} loading={runtimeChecking}>
              Cek Status
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Runtime berjalan di <code>http://127.0.0.1:5180</code> untuk memuat aplikasi simulasi klien secara lokal dan terisolasi.
          </p>
        </div>
      </Card>

      {/* 4. Server & Storage Info */}
      {sysInfo && (
        <Card title="Lingkungan & Penyimpanan" description="Ringkasan spesifikasi backend dan database runtime.">
          <dl className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded border border-slate-100 p-2.5">
              <dt className="text-slate-500">Environment:</dt>
              <dd className="font-medium text-slate-800 uppercase">{sysInfo.env} (Debug: {sysInfo.debug ? 'ON' : 'OFF'})</dd>
            </div>
            <div className="rounded border border-slate-100 p-2.5">
              <dt className="text-slate-500">Database Engine:</dt>
              <dd className="font-medium text-slate-800 uppercase">{sysInfo.database_type}</dd>
            </div>
            <div className="rounded border border-slate-100 p-2.5 sm:col-span-2">
              <dt className="text-slate-500">Storage Root:</dt>
              <dd className="font-mono text-slate-800">{sysInfo.storage_root}</dd>
            </div>
            <div className="rounded border border-slate-100 p-2.5 sm:col-span-2">
              <dt className="text-slate-500">Private Host Registry Policy:</dt>
              <dd className="text-slate-800">
                {sysInfo.allow_private_hosts
                  ? 'Diizinkan (ALLOW_PRIVATE_HOSTS_IN_REGISTRY=true untuk testing)'
                  : 'Ditolak (Production safe)'}
              </dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  )
}
