import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { applicationsApi, downloadWithAuth, projectsApi } from '../lib/api'
import type { Application, Project } from '../lib/api'
import { demoApi } from '../lib/demo'
import type {
  DemoLead,
  DemoLink,
  DemoLinkUpdate,
  DemoScenario,
} from '../lib/demo'
import { useAuth } from '../lib/auth'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
} from '../components/ui'

interface ProjectOption {
  project: Project
  appName: string
}

export function DemoManagementPage() {
  const { can } = useAuth()
  const [links, setLinks] = useState<DemoLink[]>([])
  const [scenarios, setScenarios] = useState<DemoScenario[]>([])
  const [apps, setApps] = useState<Application[]>([])
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [openCreateLink, setOpenCreateLink] = useState(false)
  const [openEditLink, setOpenEditLink] = useState(false)
  const [openCreateScenario, setOpenCreateScenario] = useState(false)
  const [editingLink, setEditingLink] = useState<DemoLink | null>(null)
  const [linkName, setLinkName] = useState('')
  const [linkDesc, setLinkDesc] = useState('')
  const [linkProjectId, setLinkProjectId] = useState<number | null>(null)
  const [linkScenarioId, setLinkScenarioId] = useState<number | null>(null)
  const [linkScreenIds, setLinkScreenIds] = useState<string>('')
  const [linkPassword, setLinkPassword] = useState('')
  const [linkRequireLead, setLinkRequireLead] = useState(false)
  const [linkIsActive, setLinkIsActive] = useState(true)
  const [linkExpiresAt, setLinkExpiresAt] = useState('')
  const [leadsModalLink, setLeadsModalLink] = useState<DemoLink | null>(null)
  const [leads, setLeads] = useState<DemoLead[]>([])
  const [scenarioName, setScenarioName] = useState('')
  const [scenarioDesc, setScenarioDesc] = useState('')
  const [scenarioProjectId, setScenarioProjectId] = useState<number | null>(null)
  const [scenarioSteps, setScenarioSteps] = useState<Array<{ screen_id: number; title: string; instructor_notes: string }>>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [activeTab, setActiveTab] = useState<'links' | 'scenarios'>('links')
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null)

  const canManage = can('demo:write')
  const canRead = can('demo:read')

  const visibleProjects = useMemo(
    () =>
      selectedAppId
        ? projects.filter((p) => p.project.application_id === selectedAppId)
        : projects,
    [projects, selectedAppId],
  )

  const appProjectIds = useMemo(() => {
    if (!selectedAppId) return null
    return new Set(visibleProjects.map((p) => p.project.id))
  }, [selectedAppId, visibleProjects])

  const loadLinks = useCallback(async () => {
    if (!canRead) return
    try {
      const data = await demoApi.listLinks(selectedProjectId ?? undefined)
      setLinks(
        appProjectIds && !selectedProjectId
          ? data.filter((item) => item.project_id !== null && appProjectIds.has(item.project_id))
          : data,
      )
    } catch {
      setError('Gagal memuat demo link')
    }
  }, [canRead, selectedProjectId, appProjectIds])

  const loadScenarios = useCallback(async () => {
    if (!canRead) return
    try {
      const data = await demoApi.listScenarios(selectedProjectId ?? undefined)
      setScenarios(
        appProjectIds && !selectedProjectId
          ? data.filter((item) => item.project_id !== null && appProjectIds.has(item.project_id))
          : data,
      )
    } catch {
      /* biarkan kosong */
    }
  }, [canRead, selectedProjectId, appProjectIds])

  const loadApps = useCallback(async () => {
    try {
      const page = await applicationsApi.list()
      const approved = page.items.filter((a) => a.authorization_status === 'approved')
      setApps(approved)
      const allProjects = await Promise.all(
        approved.map(async (app) => {
          const res = await projectsApi.listByApplication(app.id)
          return res.items.map((project) => ({ project, appName: app.name }))
        }),
      )
      setProjects(allProjects.flat())
    } catch {
      setError('Gagal memuat aplikasi')
    }
  }, [])

  useEffect(() => {
    void loadApps()
  }, [loadApps])

  useEffect(() => {
    void loadLinks()
    void loadScenarios()
  }, [loadLinks, loadScenarios])

  async function run<T>(action: () => Promise<T>, success: string): Promise<void> {
    setBusy(true)
    setError(null)
    try {
      await action()
      setNotice(success)
      void loadLinks()
      void loadScenarios()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setBusy(false)
    }
  }

  function resetLinkForm() {
    setLinkName('')
    setLinkDesc('')
    setLinkProjectId(null)
    setLinkScenarioId(null)
    setLinkScreenIds('')
    setLinkPassword('')
    setLinkRequireLead(false)
    setLinkIsActive(true)
    setLinkExpiresAt('')
    setEditingLink(null)
    setOpenCreateLink(false)
    setOpenEditLink(false)
  }

  function resetScenarioForm() {
    setScenarioName('')
    setScenarioDesc('')
    setScenarioProjectId(null)
    setScenarioSteps([])
    setOpenCreateScenario(false)
  }

  async function handleCreateLink() {
    const screenIds = linkScreenIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => !isNaN(n))

    await run(
      () =>
        demoApi.createLink({
          name: linkName,
          description: linkDesc || null,
          project_id: linkProjectId || undefined,
          scenario_id: linkScenarioId || null,
          require_lead: linkRequireLead,
          is_active: linkIsActive,
          expires_at: linkExpiresAt ? new Date(linkExpiresAt).toISOString() : null,
          screen_ids: screenIds,
          password: linkPassword || undefined,
        }),
      'Demo link berhasil dibuat',
    )
    resetLinkForm()
  }

  async function handleUpdateLink() {
    if (!editingLink) return
    const screenIds = linkScreenIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => !isNaN(n))

    const payload: DemoLinkUpdate = {
      name: linkName,
      description: linkDesc || null,
      project_id: linkProjectId || undefined,
      scenario_id: linkScenarioId,
      require_lead: linkRequireLead,
      is_active: linkIsActive,
      expires_at: linkExpiresAt ? new Date(linkExpiresAt).toISOString() : null,
      screen_ids: screenIds,
      ...(linkPassword ? { password: linkPassword } : {}),
    }

    await run(() => demoApi.updateLink(editingLink.id, payload), 'Demo link diperbarui')
    resetLinkForm()
  }

  async function openLeads(link: DemoLink) {
    setLeadsModalLink(link)
    try {
      setLeads(await demoApi.listLeads(link.id))
    } catch {
      setLeads([])
      setError('Gagal memuat daftar lead')
    }
  }

  async function exportOffline(link: DemoLink) {
    try {
      await downloadWithAuth(
        demoApi.exportOfflinePath(link.id),
        `nigmasim-demo-${link.id}-offline.zip`,
        'application/zip',
      )
      setNotice(`Paket demo offline "${link.name}" berhasil diunduh.`)
    } catch {
      setError('Gagal mengunduh paket demo offline')
    }
  }

  async function deleteLink(link: DemoLink) {
    if (!window.confirm(`Hapus demo link "${link.name}"?`)) return
    await run(() => demoApi.deleteLink(link.id), 'Demo link dihapus')
  }

  async function handleCreateScenario() {
    await run(
      () =>
        demoApi.createScenario({
          name: scenarioName,
          description: scenarioDesc || null,
          steps: scenarioSteps.map((s) => ({
            screen_id: s.screen_id,
            title: s.title,
            instructor_notes: s.instructor_notes || undefined,
          })),
          project_id: scenarioProjectId || undefined,
        }),
      'Skenario demo berhasil dibuat',
    )
    resetScenarioForm()
  }

  async function deleteScenario(scenario: DemoScenario) {
    if (!window.confirm(`Hapus skenario demo "${scenario.name}"?`)) return
    await run(() => demoApi.deleteScenario(scenario.id), 'Skenario demo dihapus')
  }

  return (
    <div>
      <PageHeader
        title="Published Demos"
        description="Bagikan layar hasil capture ke calon klien tanpa login. Atur link publik, password, dan skenario demo."
      />

      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert tone="danger" title="Gagal">{error}</Alert>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card title="Filter sumber" className="sm:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Aplikasi">
              <select
                className="input"
                value={selectedAppId ?? ''}
                onChange={(e) => {
                  setSelectedAppId(Number(e.target.value) || null)
                  setSelectedProjectId(null)
                }}
              >
                <option value="">— semua aplikasi —</option>
                {apps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Project">
              <select
                className="input"
                value={selectedProjectId ?? ''}
                onChange={(e) => setSelectedProjectId(Number(e.target.value) || null)}
              >
                <option value="">— semua project —</option>
                {visibleProjects.map(({ project, appName }) => (
                  <option key={project.id} value={project.id}>
                    {appName} — {project.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card className="col-span-full sm:col-span-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('links')}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${activeTab === 'links' ? 'bg-[#4268ff] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              Link Demo
            </button>
            <button
              onClick={() => setActiveTab('scenarios')}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${activeTab === 'scenarios' ? 'bg-[#4268ff] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              Skenario Demo
            </button>
          </div>

          {activeTab === 'links' ? (
            <div className="mt-4">
              {!canManage ? (
                <Alert tone="warning">Anda tidak memiliki izin mengelola demo link.</Alert>
              ) : (
                <Button onClick={() => setOpenCreateLink(true)} variant="primary">
                  Buat Link Demo
                </Button>
              )}
              {links.length === 0 && canManage && (
                <div className="mt-4">
                  <EmptyState title="Belum ada demo link" description="Buat link demo pertama untuk membagikan layar." />
                </div>
              )}
              <ul className="divide-y divide-slate-100 mt-2">
                {links.map((link) => (
                  <li key={link.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex items-center gap-3">
                      <Badge tone={link.is_active ? 'success' : 'neutral'}>
                        {link.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      <div>
                        <p className="truncate text-[13px] font-medium text-slate-900">{link.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {link.description ?? 'Tanpa deskripsi'} · {link.screen_ids.length} layar
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/public/demo/${link.token}`}
                        className="text-xs font-medium text-[#4268ff] hover:underline flex items-center gap-1"
                      >
                        Buka Demo
                      </Link>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          void navigator.clipboard?.writeText(
                            `${window.location.origin}/public/demo/${link.token}`,
                          )
                          setNotice('Link demo disalin ke clipboard.')
                        }}
                      >
                        Salin Link
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => void exportOffline(link)}>
                        Offline ZIP
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => void openLeads(link)}>
                        Leads
                      </Button>
                      {canManage && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setLinkName(link.name)
                            setLinkDesc(link.description ?? '')
                            setLinkProjectId(link.project_id ?? null)
                            setLinkScenarioId(link.scenario_id ?? null)
                            setLinkScreenIds(link.screen_ids.join(', '))
                            setLinkRequireLead(Boolean(link.require_lead))
                            setLinkIsActive(Boolean(link.is_active))
                            setLinkExpiresAt(link.expires_at ? link.expires_at.slice(0, 16) : '')
                            setLinkPassword('')
                            setEditingLink(link)
                            setOpenEditLink(true)
                          }}
                        >
                          Edit
                        </Button>
                      )}
                      {canManage && (
                        <Button variant="danger" size="sm" onClick={() => deleteLink(link)}>
                          Hapus
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-4">
              {!canManage ? (
                <Alert tone="warning">Anda tidak memiliki izin mengelola skenario demo.</Alert>
              ) : (
                <Button onClick={() => setOpenCreateScenario(true)} variant="primary">
                  Buat Skenario Demo
                </Button>
              )}
              {scenarios.length === 0 && canManage && (
                <div className="mt-4">
                  <EmptyState title="Belum ada skenario demo" description="Buat skenario demo untuk alur presentasi terpandu." />
                </div>
              )}
              <ul className="divide-y divide-slate-100 mt-2">
                {scenarios.map((scenario) => (
                  <li key={scenario.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-900">{scenario.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {scenario.description ?? 'Tanpa deskripsi'} ·
                        {scenario.steps.length} langkah
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {canManage && (
                        <Button variant="secondary" size="sm" onClick={() => deleteScenario(scenario)}>
                          Hapus
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={openCreateLink || openEditLink}
        title={editingLink ? 'Edit Demo Link' : 'Buat Demo Link'}
        onClose={resetLinkForm}
      >
        <div className="space-y-4">
          <Field label="Nama demo" required>
            <input className="input" value={linkName} onChange={(e) => setLinkName(e.target.value)} />
          </Field>
          <Field label="Deskripsi">
            <input className="input" value={linkDesc} onChange={(e) => setLinkDesc(e.target.value)} />
          </Field>
          <Field label="Project (opsional)">
            <select className="input" value={linkProjectId ?? ''} onChange={(e) => setLinkProjectId(Number(e.target.value) || null)}>
              <option value="">— tanpa project —</option>
              {projects.map(({ project, appName }) => (
                <option key={project.id} value={project.id}>{appName} — {project.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Skenario demo (opsional)" hint="Menampilkan catatan presenter per layar di Mode Presentasi">
            <select className="input" value={linkScenarioId ?? ''} onChange={(e) => setLinkScenarioId(Number(e.target.value) || null)}>
              <option value="">— tanpa skenario —</option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="ID layar (pisahkan koma)" hint="Contoh: 1, 2, 3">
            <input className="input" value={linkScreenIds} onChange={(e) => setLinkScreenIds(e.target.value)} />
          </Field>
          <Field label="Password (opsional)" hint="Kosongkan untuk akses publik tanpa sandi">
            <input className="input" type="password" value={linkPassword} onChange={(e) => setLinkPassword(e.target.value)} />
          </Field>
          <Field label="Kedaluwarsa (opsional)">
            <input
              className="input"
              type="datetime-local"
              value={linkExpiresAt}
              onChange={(e) => setLinkExpiresAt(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={linkRequireLead}
                onChange={(e) => setLinkRequireLead(e.target.checked)}
              />
              Wajibkan registrasi lead
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={linkIsActive}
                onChange={(e) => setLinkIsActive(e.target.checked)}
              />
              Link aktif
            </label>
          </div>
        </div>
        <footer className="flex justify-end gap-2 pt-4 border-t border-slate-200">
          <Button variant="secondary" onClick={resetLinkForm}>Batal</Button>
          <Button onClick={editingLink ? handleUpdateLink : handleCreateLink} loading={busy}>{editingLink ? 'Simpan Perubahan' : 'Buat Link'}</Button>
        </footer>
      </Modal>

      <Modal
        open={Boolean(leadsModalLink)}
        title={`Lead Terdaftar — ${leadsModalLink?.name ?? ''}`}
        onClose={() => setLeadsModalLink(null)}
      >
        {leads.length === 0 ? (
          <EmptyState title="Belum ada lead" description="Belum ada pengunjung yang mendaftar pada link demo ini." />
        ) : (
          <ul className="divide-y divide-slate-100 max-h-80 overflow-auto">
            {leads.map((lead) => (
              <li key={lead.id} className="py-2 text-xs">
                <p className="font-medium text-slate-900">{lead.name}</p>
                <p className="text-slate-600">
                  {lead.email}
                  {lead.company ? ` · ${lead.company}` : ''}
                </p>
                <p className="text-[11px] text-slate-400">
                  {new Date(lead.created_at).toLocaleString('id-ID')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <Modal
        open={openCreateScenario}
        title="Buat Skenario Demo"
        onClose={resetScenarioForm}
      >
        <div className="space-y-4">
          <Field label="Nama skenario" required>
            <input className="input" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} />
          </Field>
          <Field label="Deskripsi">
            <input className="input" value={scenarioDesc} onChange={(e) => setScenarioDesc(e.target.value)} />
          </Field>
          <Field label="Project (opsional)">
            <select className="input" value={scenarioProjectId ?? ''} onChange={(e) => setScenarioProjectId(Number(e.target.value) || null)}>
              <option value="">— tanpa project —</option>
              {projects.map(({ project, appName }) => (
                <option key={project.id} value={project.id}>{appName} — {project.name}</option>
              ))}
            </select>
          </Field>
          <div>
            <p className="text-xs text-slate-500 mb-2">Langkah-langkah demo</p>
            <ul className="divide-y divide-slate-100">
              {scenarioSteps.map((step, idx) => (
                <li key={idx} className="p-3 bg-slate-50 rounded border border-slate-200">
                  <div className="grid gap-2 sm:grid-cols-3 items-end">
                    <input className="input" placeholder="ID layar" value={String(step.screen_id)} onChange={(e) => {
                      const v = Number(e.target.value)
                      const next = [...scenarioSteps]
                      next[idx] = { ...next[idx], screen_id: isNaN(v) ? 0 : v }
                      setScenarioSteps(next)
                    }} />
                    <input className="input" placeholder="Judul langkah" value={step.title} onChange={(e) => {
                      const next = [...scenarioSteps]
                      next[idx] = { ...next[idx], title: e.target.value }
                      setScenarioSteps(next)
                    }} />
                    <input className="input" placeholder="Catatan presenter (opsional)" value={step.instructor_notes} onChange={(e) => {
                      const next = [...scenarioSteps]
                      next[idx] = { ...next[idx], instructor_notes: e.target.value }
                      setScenarioSteps(next)
                    }} />
                    <Button variant="danger" size="sm" onClick={() => setScenarioSteps(scenarioSteps.filter((_, i) => i !== idx))}>Hapus</Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="secondary" size="sm" onClick={() => setScenarioSteps([...scenarioSteps, { screen_id: 0, title: '', instructor_notes: '' }] )}>
              Tambah Langkah
            </Button>
          </div>
        </div>
        <footer className="flex justify-end gap-2 pt-4 border-t border-slate-200">
          <Button variant="secondary" onClick={resetScenarioForm}>Batal</Button>
          <Button onClick={handleCreateScenario} loading={busy}>Buat Skenario</Button>
        </footer>
      </Modal>
    </div>
  )
}
