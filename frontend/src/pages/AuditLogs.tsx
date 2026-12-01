import { useCallback, useEffect, useState } from 'react'
import { ApiError, auditApi } from '../lib/api'
import type { AuditLogEntry } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Alert, Badge, Button, Card, EmptyState, Field, PageHeader, Spinner } from '../components/ui'

export function AuditLogsPage() {
  const { can } = useAuth()
  const [items, setItems] = useState<AuditLogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [entityType, setEntityType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const canRead = can('audit:read')
  const pageSize = 25

  const load = useCallback(async () => {
    if (!canRead) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await auditApi.list({
        search: search || undefined,
        entity_type: entityType || undefined,
        page,
        page_size: pageSize,
      })
      setItems(res.items)
      setTotal(res.total)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat audit log')
    } finally {
      setLoading(false)
    }
  }, [canRead, search, entityType, page])

  useEffect(() => {
    void load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div>
      <PageHeader
        title="Audit Log"
        description="Catatan append-only seluruh aksi tulis, autentikasi, otorisasi, dan retensi aset."
      />

      {!canRead && (
        <div className="mb-4">
          <Alert tone="warning">Anda tidak memiliki izin melihat audit log.</Alert>
        </div>
      )}

      {error && (
        <div className="mb-4">
          <Alert tone="danger" title="Gagal">{error}</Alert>
        </div>
      )}

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Cari aksi / IP">
            <input
              className="input min-w-[220px]"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Mis. login, screen.review, 127.0.0.1"
            />
          </Field>
          <Field label="Entitas">
            <select
              className="input min-w-[160px]"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value)
                setPage(1)
              }}
            >
              <option value="">— semua —</option>
              <option value="user">user</option>
              <option value="application">application</option>
              <option value="project">project</option>
              <option value="capture_session">capture_session</option>
              <option value="screen">screen</option>
              <option value="simulation">simulation</option>
              <option value="document">document</option>
            </select>
          </Field>
          <Button variant="secondary" onClick={() => void load()}>
            Muat ulang
          </Button>
        </div>
      </Card>

      <Card title={`Riwayat Aktivitas (${total})`}>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-6 w-6 text-slate-300" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState title="Belum ada log" description="Belum ada aktivitas yang cocok dengan filter." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Waktu</th>
                    <th className="py-2 pr-3 font-semibold">Aktor</th>
                    <th className="py-2 pr-3 font-semibold">Aksi</th>
                    <th className="py-2 pr-3 font-semibold">Entitas</th>
                    <th className="py-2 pr-3 font-semibold">Detail</th>
                    <th className="py-2 font-semibold text-right">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-600">
                        {new Date(item.created_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-800">
                        {item.actor_name ? (
                          <div>
                            <p className="font-medium">{item.actor_name}</p>
                            <p className="text-[11px] text-slate-400">{item.actor_email}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Sistem</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge tone="neutral">{item.action}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-700">
                        {item.entity_type}
                        {item.entity_id ? `#${item.entity_id}` : ''}
                      </td>
                      <td className="py-2.5 pr-3 max-w-xs truncate font-mono text-[11px] text-slate-500">
                        {item.meta ? JSON.stringify(item.meta) : '—'}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-600">
                        {item.ip_address ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
              <span>
                Halaman {page} dari {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
