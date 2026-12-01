import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError, applicationsApi, projectsApi } from '../lib/api'
import type { Application, Project } from '../lib/api'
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
  Spinner,
} from '../components/ui'
import { AuthorizationBadge } from '../components/StatusBadge'

function normalizeUrl(raw: string): string {
  let u = (raw || '').trim()
  if (!u) return ''
  if (/^s:\/?\/?/i.test(u)) u = u.replace(/^s:\/?\/?/i, 'https://')
  if (/^https?\/+/i.test(u)) u = u.replace(/^(https?)\/+?/i, '$1://')
  if (!/^https?:\/\//i.test(u)) {
    if (
      /^(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})/i.test(
        u
      ) ||
      /:\d+/.test(u)
    ) {
      u = `http://${u}`
    } else {
      u = `https://${u}`
    }
  }
  return u
}

const PROJECT_STATUS: Record<string, { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  capturing: { label: 'Capturing', tone: 'info' },
  building: { label: 'Building', tone: 'warning' },
  published: { label: 'Published', tone: 'success' },
  archived: { label: 'Archived', tone: 'neutral' },
}

export function ApplicationDetailPage() {
  const { id } = useParams()
  const appId = Number(id)
  const navigate = useNavigate()
  const { can } = useAuth()

  const [app, setApp] = useState<Application | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Edit Project state
  const [editProjectTarget, setEditProjectTarget] = useState<Project | null>(null)
  const [editProjectName, setEditProjectName] = useState('')
  const [editProjectDesc, setEditProjectDesc] = useState('')
  const [editProjectStatus, setEditProjectStatus] = useState<Project['status']>('draft')
  const [editProjectVersion, setEditProjectVersion] = useState('1.0')

  // Edit App state
  const [editAppOpen, setEditAppOpen] = useState(false)
  const [editAppForm, setEditAppForm] = useState({
    name: '',
    description: '',
    owner: '',
    category: '',
    source_url: '',
    login_url: '',
    environment_label: 'staging',
    version_label: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [detail, projectPage] = await Promise.all([
        applicationsApi.get(appId),
        projectsApi.listByApplication(appId),
      ])
      setApp(detail)
      setProjects(projectPage.items)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat detail aplikasi')
    } finally {
      setLoading(false)
    }
  }, [appId])

  useEffect(() => {
    void load()
  }, [load])

  async function submitProject() {
    if (!app) return
    setSaving(true)
    setFormError(null)
    try {
      await projectsApi.create(app.id, {
        name: projectName.trim(),
        description: projectDesc.trim() || undefined,
      })
      setCreateOpen(false)
      setProjectName('')
      setProjectDesc('')
      setNotice('Project dibuat dengan status Draft.')
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal membuat project')
    } finally {
      setSaving(false)
    }
  }

  function openEditApp() {
    if (!app) return
    setEditAppForm({
      name: app.name,
      description: app.description ?? '',
      owner: app.owner ?? '',
      category: app.category ?? '',
      source_url: app.source_url,
      login_url: app.login_url ?? '',
      environment_label: app.environment_label,
      version_label: app.version_label ?? '',
    })
    setFormError(null)
    setEditAppOpen(true)
  }

  async function submitEditApp() {
    if (!app) return
    setSaving(true)
    setFormError(null)
    try {
      const cleanSource = normalizeUrl(editAppForm.source_url)
      const cleanLogin = editAppForm.login_url.trim() ? normalizeUrl(editAppForm.login_url) : null

      const updated = await applicationsApi.update(app.id, {
        name: editAppForm.name.trim(),
        description: editAppForm.description.trim() || undefined,
        owner: editAppForm.owner.trim() || undefined,
        category: editAppForm.category.trim() || undefined,
        source_url: cleanSource,
        login_url: cleanLogin,
        environment_label: editAppForm.environment_label,
        version_label: editAppForm.version_label.trim() || undefined,
      })
      setApp(updated)
      setEditAppOpen(false)
      setNotice(`Aplikasi "${updated.name}" berhasil diperbarui.`)
    } catch (err) {
      if (err instanceof ApiError && Array.isArray(err.details) && err.details.length > 0) {
        const detailMsg = err.details
          .map((d: any) => `${d.loc?.[d.loc.length - 1] ?? 'field'}: ${d.msg}`)
          .join('; ')
        setFormError(`${err.message}: ${detailMsg}`)
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Gagal memperbarui aplikasi')
      }
    } finally {
      setSaving(false)
    }
  }

  async function submitEditProject() {
    if (!editProjectTarget) return
    setSaving(true)
    setFormError(null)
    try {
      await projectsApi.update(editProjectTarget.id, {
        name: editProjectName.trim(),
        description: editProjectDesc.trim() || undefined,
        status: editProjectStatus,
        version: editProjectVersion.trim() || undefined,
      })
      setEditProjectTarget(null)
      setNotice(`Project "${editProjectName}" berhasil diperbarui.`)
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal memperbarui project')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteProject(project: Project) {
    if (!window.confirm(`Hapus project "${project.name}"? Semua screen dan data simulasi di project ini akan terhapus permanen.`)) {
      return
    }
    setLoading(true)
    try {
      await projectsApi.remove(project.id)
      setNotice(`Project "${project.name}" berhasil dihapus.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghapus project')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-7 w-7 text-slate-300" />
      </div>
    )
  }

  if (!app) {
    return (
      <div>
        <Alert tone="danger" title="Aplikasi tidak ditemukan">
          {error ?? 'Data tidak tersedia.'}
        </Alert>
        <Link to="/applications" className="mt-3 inline-block text-sm text-brand-600 hover:underline">
          ← Kembali ke registry
        </Link>
      </div>
    )
  }

  const canCapture = app.authorization_status === 'approved'

  return (
    <div>
      <PageHeader
        title={app.name}
        description={`${app.category ?? 'Tanpa kategori'} · ${app.environment_label} · ${app.source_url}`}
        actions={
          <>
            <Link
              to="/applications"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Kembali
            </Link>
            {can('applications:write') && (
              <Button variant="secondary" onClick={openEditApp}>
                Edit Aplikasi
              </Button>
            )}
            <Button
              disabled={!canCapture}
              onClick={() => navigate('/capture')}
              title={
                canCapture
                  ? 'Membuka Capture Studio'
                  : 'Aplikasi belum memiliki status otorisasi approved'
              }
            >
              Buka Capture Studio
            </Button>
          </>
        }
      />

      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Informasi aplikasi" className="lg:col-span-2">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Info label="Nama" value={app.name} />
            <Info label="Kategori" value={app.category ?? '—'} />
            <Info label="Pemilik" value={app.owner ?? '—'} />
            <Info label="Versi aplikasi" value={app.version_label ?? '—'} />
            <Info label="URL aplikasi" value={app.source_url} />
            <Info label="URL login" value={app.login_url ?? '—'} />
            <div className="sm:col-span-2">
              <Info label="Deskripsi" value={app.description ?? '—'} />
            </div>
          </dl>
        </Card>

        <Card title="Otorisasi capture">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Status</span>
              <AuthorizationBadge status={app.authorization_status} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-slate-600">Rujukan izin</span>
              <span className="text-sm font-medium text-slate-900">
                {app.authorization_ref ?? '—'}
              </span>
            </div>
            {app.authorization_note && (
              <p className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                {app.authorization_note}
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-xs leading-relaxed text-slate-500">
              {canCapture
                ? 'Aplikasi ini boleh di-capture. Capture hanya dilakukan atas aksi operator, dengan login manual.'
                : 'Aplikasi ini belum boleh di-capture. Status otorisasi harus approved lebih dulu.'}
            </p>
          </div>
        </Card>
      </div>

      <Card
        title="Project"
        description="Satu project = satu upaya pembuatan simulasi dari aplikasi ini."
        className="mt-6"
        actions={
          can('projects:write') ? (
            <Button size="sm" onClick={() => setCreateOpen(true)} disabled={!canCapture}>
              Project baru
            </Button>
          ) : undefined
        }
      >
        {projects.length === 0 ? (
          <EmptyState
            title="Belum ada project"
            description="Buat project untuk mulai.capture layar dan membangun simulasi."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="table-head">
                <tr>
                  <th className="pb-2.5 pr-4">Project</th>
                  <th className="pb-2.5 pr-4">Versi</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 pr-4">Dibuat</th>
                  <th className="pb-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const status = PROJECT_STATUS[project.status] ?? PROJECT_STATUS.draft
                  return (
                    <tr key={project.id} className="table-row">
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-slate-900">{project.name}</p>
                        {project.description && (
                          <p className="text-xs text-slate-500">{project.description}</p>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 tabular">{project.version}</td>
                      <td className="py-2.5 pr-4">
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-500 tabular">
                        {new Date(project.created_at).toLocaleDateString('id-ID')}
                      </td>
                      <td className="py-2.5 text-right">
                        {can('projects:write') && (
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditProjectTarget(project)
                                setEditProjectName(project.name)
                                setEditProjectDesc(project.description ?? '')
                                setEditProjectStatus(project.status)
                                setEditProjectVersion(project.version)
                                setFormError(null)
                              }}
                              className="rounded px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProject(project)}
                              className="rounded px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={createOpen}
        title="Buat Project"
        description="Project dipakai untuk menampung hasil capture, rekonstruksi, dan simulasi."
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button onClick={() => void submitProject()} loading={saving}>
              Buat
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          {formError && <Alert tone="danger">{formError}</Alert>}
          <Field label="Nama project" required>
            <input
              className="input"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Pilot Demo Klien"
            />
          </Field>
          <Field label="Deskripsi">
            <textarea
              className="input min-h-[70px]"
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              placeholder="Tujuan project"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={editProjectTarget !== null}
        title="Edit Project"
        description="Perbarui informasi nama, versi, status, dan deskripsi project."
        onClose={() => setEditProjectTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditProjectTarget(null)}>
              Batal
            </Button>
            <Button onClick={() => void submitEditProject()} loading={saving}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => { e.preventDefault(); void submitEditProject() }} className="space-y-3.5">
          {formError && <Alert tone="danger">{formError}</Alert>}
          <Field label="Nama project" required>
            <input
              className="input"
              value={editProjectName}
              onChange={(e) => setEditProjectName(e.target.value)}
              placeholder="Pilot Demo Klien"
              required
            />
          </Field>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Versi">
              <input
                className="input"
                value={editProjectVersion}
                onChange={(e) => setEditProjectVersion(e.target.value)}
                placeholder="1.0"
              />
            </Field>
            <Field label="Status">
              <select
                className="input"
                value={editProjectStatus}
                onChange={(e) => setEditProjectStatus(e.target.value as Project['status'])}
              >
                <option value="draft">Draft</option>
                <option value="capturing">Capturing</option>
                <option value="building">Building</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
          </div>
          <Field label="Deskripsi">
            <textarea
              className="input min-h-[70px]"
              value={editProjectDesc}
              onChange={(e) => setEditProjectDesc(e.target.value)}
              placeholder="Tujuan project"
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={editAppOpen}
        title="Edit Aplikasi"
        description="Perbarui data dan URL aplikasi sumber."
        onClose={() => setEditAppOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditAppOpen(false)}>
              Batal
            </Button>
            <Button onClick={() => void submitEditApp()} loading={saving}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => { e.preventDefault(); void submitEditApp() }} className="space-y-3.5">
          {formError && <Alert tone="danger">{formError}</Alert>}

          <Field label="Nama aplikasi" required>
            <input
              className="input"
              value={editAppForm.name}
              onChange={(e) => setEditAppForm({ ...editAppForm, name: e.target.value })}
              placeholder="NigmaRisk"
              required
            />
          </Field>

          <Field label="URL aplikasi" required hint="Hanya http/https. Untuk server lokal bisa gunakan http://localhost:port atau http://IP:port">
            <input
              className="input"
              value={editAppForm.source_url}
              onChange={(e) => setEditAppForm({ ...editAppForm, source_url: e.target.value })}
              placeholder="http://127.0.0.1:8001"
              required
            />
          </Field>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Kategori">
              <input
                className="input"
                value={editAppForm.category}
                onChange={(e) => setEditAppForm({ ...editAppForm, category: e.target.value })}
                placeholder="Risk Management"
              />
            </Field>
            <Field label="Pemilik">
              <input
                className="input"
                value={editAppForm.owner}
                onChange={(e) => setEditAppForm({ ...editAppForm, owner: e.target.value })}
                placeholder="PT Nigmagrid Indo Nesia"
              />
            </Field>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="URL login">
              <input
                className="input"
                value={editAppForm.login_url}
                onChange={(e) => setEditAppForm({ ...editAppForm, login_url: e.target.value })}
                placeholder="http://127.0.0.1:8001/login"
              />
            </Field>
            <Field label="Environment">
              <select
                className="input"
                value={editAppForm.environment_label}
                onChange={(e) => setEditAppForm({ ...editAppForm, environment_label: e.target.value })}
              >
                <option value="staging">Staging</option>
                <option value="production">Production</option>
                <option value="demo">Demo</option>
              </select>
            </Field>
          </div>

          <Field label="Deskripsi">
            <textarea
              className="input min-h-[70px]"
              value={editAppForm.description}
              onChange={(e) => setEditAppForm({ ...editAppForm, description: e.target.value })}
              placeholder="Ringkasan singkat aplikasi sumber"
            />
          </Field>
        </form>
      </Modal>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-[13px] text-slate-900">{value}</dd>
    </div>
  )
}
