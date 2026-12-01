/**
 * Klien API untuk modul Statistik Pengunjung (Phase 7).
 * Endpoint /analytics/visit publik (tidak butuh token),
 * sedangkan /analytics/stats butuh autentikasi.
 */

import { api } from './api'

export interface VisitorStatCreate {
  path: string
  ip_address?: string | null
  user_agent?: string | null
  referrer?: string | null
  duration_seconds?: number | null
  tutorial_completed?: boolean
}

export interface VisitorStatOut {
  id: number
  path: string
  ip_address: string | null
  user_agent: string | null
  referrer: string | null
  duration_seconds: number | null
  tutorial_completed: boolean
  visited_at: string
}

export interface PathStat {
  path: string
  count: number
}

export interface VisitorStatsSummary {
  total_visits: number
  unique_visitors: number
  avg_duration_seconds: number
  completed_demos: number
  total_leads: number
  visits_by_path: PathStat[]
  recent_visits: VisitorStatOut[]
}

export const analyticsApi = {
  /**
   * Catat satu kunjungan halaman. Publik — tidak butuh token.
   * Dipakai oleh usePageVisit untuk pelacakan otomatis.
   */
  recordVisit: (body: VisitorStatCreate) =>
    api.post<{ status: string; id: number }>('/analytics/visit', body),

  /**
   * Ambil ringkasan statistik pengunjung. Butuh autentikasi + izin analytics:read.
   */
  getStats: (limit?: number) => {
    const query = new URLSearchParams()
    if (limit) query.set('limit', String(limit))
    return api.get<VisitorStatsSummary>(
      `/analytics/stats${query.toString() ? '?' + query.toString() : ''}`
    )
  },

  cleanup: (days = 90) =>
    api.post<{ deleted: number; retention_days: number }>(`/analytics/cleanup?days=${days}`),
}
