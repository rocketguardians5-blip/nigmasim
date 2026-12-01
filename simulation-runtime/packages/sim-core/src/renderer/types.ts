/**
 * Tipe data untuk app simulasi yang dihasilkan generator.
 *
 * Semua isi berasal dari rekonstruksi yang disetujui. Renderer generik
 * membaca data ini; tidak ada teks rekonstruksi yang masuk ke kode TSX.
 */

export type SimFieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'tel'
  | 'number'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'date'

export interface SimOption {
  value: string
  label: string
  /** Untuk dropdown bertingkat: nilai parent. */
  parent?: string
}

export interface SimSidebarTheme {
  backgroundColor?: string
  color?: string
  borderColor?: string
  activeBackground?: string
  activeColor?: string
  brand?: {
    name?: string
    subtitle?: string
    logoSvg?: string
    statusDotColor?: string
  }
  user?: {
    name?: string
    role?: string
    avatar?: string
    badgeText?: string
  }
  sectionTitle?: string
  bottomWidget?: {
    badge?: string
    badgeTag?: string
    text?: string
  }
}

export interface SimVisualTheme {
  sidebar?: SimSidebarTheme
  page?: {
    backgroundColor?: string
    fontFamily?: string
  }
  card?: {
    box?: { x: number; y: number; w: number; h: number }
    backgroundColor?: string
    borderColor?: string
    borderWidth?: string
    borderRadius?: string
    boxShadow?: string
    padding?: string
  }
  primary?: {
    backgroundColor?: string
    color?: string
    borderRadius?: string
    fontWeight?: string | number
  }
  text?: {
    heading?: {
      color?: string
      fontSize?: string
      fontWeight?: string | number
    }
    body?: {
      color?: string
      fontSize?: string
      fontWeight?: string | number
    }
  }
}

export interface SimField {
  key: string
  label: string
  type?: SimFieldType
  required?: boolean
  placeholder?: string
  hint?: string
  options?: SimOption[]
  /** Key field induk untuk dropdown bertingkat. */
  dependsOn?: string
  /**
   * Tombol mata (lihat/sembunyikan) di dalam field.
   * - `true`  : tombol selalu tampil.
   * - `false` : tombol dimatikan walaupun field-nya bertipe password.
   * - tidak diisi: otomatis untuk field bertipe `password`.
   */
  toggleVisibility?: boolean
  /** Gaya visual opsional yang diekstrak dari DOM. */
  style?: Record<string, string | number>
  /** SVG string dari DOM untuk ikon field/input. */
  iconSvg?: string
}

export interface SimColumn {
  key: string
  label: string
  type?: 'text' | 'number' | 'status' | 'date' | 'action'
  /** Template kolom gabungan, mis. "{code} / {project}". */
  template?: string
}

export interface SimDataset {
  key: string
  label: string
  fields: SimField[]
  columns: SimColumn[]
  searchKeys?: string[]
}

export interface SimStat {
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'danger' | 'warning' | 'success' | 'info'
  iconSvg?: string
  subItems?: Array<{ label: string; value: string; color?: string }>
  footerBadge?: { label: string; text?: string; tone?: string }
}

export type SimButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

export type SimActionIntent =
  | 'create'
  | 'detail'
  | 'navigate'
  | 'export'
  | 'filter'
  | 'toast'

export interface SimAction {
  label: string
  variant?: SimButtonVariant
  toast?: string
  navigateTo?: string
  intent?: SimActionIntent
  targetDataset?: string
}

export interface SimTableFilter {
  key: string
  label: string
  options: SimOption[]
}

export interface SimPrefill {
  label: string
  values: Record<string, string | boolean>
}

/** Satu kartu di dalam form multi-kartu (mis. Informasi Dokumen + Peserta). */
export interface SimFormGroup {
  key?: string
  title?: string
  description?: string
  fields: SimField[]
  actions?: SimAction[]
  style?: Record<string, string | number>
}

export interface SimCardItem {
  title: string
  subtitle?: string
  description?: string
  badge?: string
  meta?: string
  iconSvg?: string
  actions?: SimAction[]
}

export interface SimTab {
  key: string
  label: string
  badge?: string
  sections: SimSection[]
}

export interface SimTranscriptLine {
  time?: string
  speaker?: string
  text: string
}

/** Slot tautan di kanan baris checkbox (mis. "Lupa Password?"). */
export interface SimLinkRight {
  label: string
  /** Teks aksi yang disimulasikan saat tautan diklik. */
  action?: string
}

export type SimSection =
  | { type: 'stats'; title?: string; items: SimStat[]; style?: Record<string, string | number> }
  | { type: 'text'; title?: string; body: string; style?: Record<string, string | number> }
  | { type: 'actions'; title?: string; items: SimAction[]; style?: Record<string, string | number> }
  | {
      type: 'form'
      title?: string
      description?: string
      fields: SimField[]
      submitLabel: string
      successToast?: string
      navigateTo?: string
      prefill?: SimPrefill
      dataset?: string
      /** Tautan opsional di kanan baris checkbox. */
      linkRight?: SimLinkRight
      /**
       * Bila diisi, field dirender sebagai beberapa kartu. `fields` tetap
       * berisi gabungan semua field agar validasi/submit tetap satu form.
       */
      groups?: SimFormGroup[]
      style?: Record<string, string | number>
    }
  | {
      type: 'table'
      title?: string
      description?: string
      subtitle?: string
      dataset: string
      filters?: SimTableFilter[]
      createLabel?: string
      headerAction?: SimAction
      rowActionLabel?: string
      rowActionVariant?: 'pill' | 'default'
      rowActionIntent?: 'detail' | 'edit'
      hideSearch?: boolean
      style?: Record<string, string | number>
    }
  | {
      type: 'list'
      title?: string
      description?: string
      items: { label: string; meta?: string }[]
      style?: Record<string, string | number>
    }
  | {
      type: 'cards'
      title?: string
      description?: string
      columns?: number
      items: SimCardItem[]
      style?: Record<string, string | number>
    }
  | {
      type: 'tabs'
      title?: string
      tabs: SimTab[]
      style?: Record<string, string | number>
    }
  | {
      type: 'transcript'
      title?: string
      description?: string
      items: SimTranscriptLine[]
      style?: Record<string, string | number>
    }
  | { type: 'code'; title?: string; body: string; style?: Record<string, string | number> }

export interface SimHero {
  badge?: string
  title?: string
  subtitle?: string
  action?: SimAction
}

export interface SimQuickRole {
  role: string
  title: string
  badge: string
  description: string
  username?: string
  icon?: 'shield' | 'document' | 'ribbon' | 'users'
}

export interface SimAuthConfig {
  badge?: string
  footerText?: string
  footerNote?: string
  quickRolesTitle?: string
  quickRolesSubtitle?: string
  quickRoles?: SimQuickRole[]
}

export interface SimPage {
  key: string
  title: string
  route: string
  subtitle?: string
  kind?: 'auth' | 'dashboard' | 'table' | 'custom'
  hero?: SimHero
  authConfig?: SimAuthConfig
  sections: SimSection[]
  /** Tema visual halaman (background, font, card, tombol, teks) */
  theme?: SimVisualTheme
}

export interface SimNavItem {
  page: string
  label: string
  icon?: string
  iconSvg?: string
}

export interface SimAppDefinition {
  name: string
  description?: string
  brand?: string
  theme?: SimVisualTheme
  nav: SimNavItem[]
  pages: SimPage[]
  datasets: SimDataset[]
}

export type SimValue = string | number | boolean
export type SimRecord = { id: string } & Record<string, SimValue>
export type SimSeedData = Record<string, SimRecord[]>
