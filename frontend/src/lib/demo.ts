/**
 * Klien API untuk modul Demo Publik dan Skenario Demo (Phase 7).
 */

import { API_BASE, request } from './api'

export interface DemoLink {
  id: number
  token: string
  name: string
  description: string | null
  project_id: number | null
  screen_ids: number[]
  scenario_id: number | null
  require_lead: boolean
  is_active: boolean
  expires_at: string | null
  view_count: number
  created_by: number | null
  created_at: string
  updated_at: string
}

export interface DemoLinkCreate {
  name: string
  description?: string | null
  project_id?: number | null
  screen_ids?: number[]
  scenario_id?: number | null
  require_lead?: boolean
  password?: string | null
  is_active?: boolean
  expires_at?: string | null
}

export interface DemoLinkUpdate {
  name?: string
  description?: string | null
  project_id?: number | null
  screen_ids?: number[] | null
  scenario_id?: number | null
  require_lead?: boolean
  password?: string | null
  is_active?: boolean
  expires_at?: string | null
}

export interface DemoLinkPublic {
  token: string
  name: string
  description: string | null
  screen_ids: number[]
  scenario_id?: number | null
  scenario?: DemoScenario | null
  require_lead?: boolean
  is_active: boolean
  expires_at: string | null
  password_required: boolean
}

export interface DemoAccessResult {
  access_granted: boolean
  token: string
  access_token?: string | null
  name: string
  description: string | null
  screen_ids: number[]
  scenario_id?: number | null
  scenario?: DemoScenario | null
  require_lead?: boolean
  password_required: boolean
  message: string | null
}

export interface DemoLead {
  id: number
  demo_link_id: number
  name: string
  email: string
  company: string | null
  created_at: string
}

export interface DemoScenarioStep {
  screen_id: number
  title: string
  instructor_notes?: string | null
}

export interface DemoScenario {
  id: number
  name: string
  description: string | null
  steps: DemoScenarioStep[]
  is_template: boolean
  project_id: number | null
  created_by: number | null
  created_at: string
  updated_at: string
}

export interface DemoScenarioCreate {
  name: string
  description?: string | null
  steps?: DemoScenarioStep[]
  is_template?: boolean
  project_id?: number | null
}

export interface DemoScenarioUpdate {
  name?: string
  description?: string | null
  steps?: DemoScenarioStep[] | null
  is_template?: boolean
  project_id?: number | null
}

export const demoApi = {
  // ---------- Demo Links (auth required) ----------
  listLinks: (projectId?: number) => {
    const query = new URLSearchParams()
    if (projectId) query.set('project_id', String(projectId))
    return request<DemoLink[]>(`/demo-links${query.toString() ? '?' + query.toString() : ''}`)
  },
  createLink: (body: DemoLinkCreate) =>
    request<DemoLink>('/demo-links', { method: 'POST', body: JSON.stringify(body) }),
  getLink: (id: number) => request<DemoLink>(`/demo-links/${id}`),
  updateLink: (id: number, body: DemoLinkUpdate) =>
    request<DemoLink>(`/demo-links/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteLink: (id: number) =>
    request<{ message: string }>(`/demo-links/${id}`, { method: 'DELETE' }),
  listLeads: (linkId: number) => request<DemoLead[]>(`/demo-links/${linkId}/leads`),
  exportOfflinePath: (linkId: number) => `/demo-links/${linkId}/export-offline`,

  // ---------- Demo Scenarios (auth required) ----------
  listScenarios: (projectId?: number, isTemplate?: boolean) => {
    const query = new URLSearchParams()
    if (projectId) query.set('project_id', String(projectId))
    if (isTemplate !== undefined) query.set('is_template', String(isTemplate))
    return request<DemoScenario[]>(`/demo-scenarios${query.toString() ? '?' + query.toString() : ''}`)
  },
  createScenario: (body: DemoScenarioCreate) =>
    request<DemoScenario>('/demo-scenarios', { method: 'POST', body: JSON.stringify(body) }),
  getScenario: (id: number) => request<DemoScenario>(`/demo-scenarios/${id}`),
  updateScenario: (id: number, body: DemoScenarioUpdate) =>
    request<DemoScenario>(`/demo-scenarios/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteScenario: (id: number) =>
    request<{ message: string }>(`/demo-scenarios/${id}`, { method: 'DELETE' }),

  // ---------- Public Demo (no auth) ----------
  getPublicDemo: (token: string) =>
    request<DemoLinkPublic>(`/public/demo/${token}`),
  verifyDemoPassword: (token: string, password: string) =>
    request<DemoAccessResult>(`/public/demo/${token}/verify`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  getDemoScreens: (token: string, demoToken?: string) => {
    const headers: Record<string, string> = {}
    if (demoToken) headers['X-Demo-Token'] = demoToken
    return request<any[]>(
      `/public/demo/${token}/screens`,
      { method: 'GET', headers },
    )
  },
  screenshotUrl: (token: string, screenId: number, demoToken?: string) => {
    const base = `${API_BASE}/public/demo/${encodeURIComponent(token)}/screens/${screenId}/screenshot`
    return demoToken ? `${base}?demo_token=${encodeURIComponent(demoToken)}` : base
  },
  submitLead: (
    token: string,
    body: { name: string; email: string; company?: string | null },
    demoToken?: string,
  ) => {
    const headers: Record<string, string> = {}
    if (demoToken) headers['X-Demo-Token'] = demoToken
    return request<{ status: string; id: number }>(`/public/demo/${token}/lead`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  },
}
