/**
 * Definisi data simulasi (menu, halaman, tabel, form).
 * Dihasilkan otomatis. Jangan edit manual.
 */
import type { SimAppDefinition } from '@sim/core'

export const definition: SimAppDefinition = {
  "name": "Demo Meeting Notes",
  "description": "Simulasi hidup Meeting-notes — dibangun dari 8 layar rekonstruksi yang disetujui.",
  "brand": "Meeting Notes",
  "theme": {
    "sidebar": {
      "backgroundColor": "#0b0f19",
      "brand": {
        "name": "Meeting Notes",
        "subtitle": "ACOUSTIC STUDIO"
      },
      "user": {
        "name": "Administrator Sistem",
        "role": "ADMIN",
        "avatar": "A"
      },
      "sectionTitle": "NAVIGASI UTAMA",
      "bottomWidget": {
        "badge": "FASTER-WHISPER",
        "badgeTag": "INT8 CPU",
        "text": "Pemrosesan suara 100% lokal di CPU. Privasi terisolasi di perangkat."
      }
    }
  },
  "nav": [
    {
      "page": "meeting-notes-notulen-transkripsi-rapat-2",
      "label": "Dashboard"
    },
    {
      "page": "meetings",
      "label": "Daftar Rapat"
    },
    {
      "page": "meetings-create",
      "label": "Buat Rapat"
    },
    {
      "page": "settings",
      "label": "Tindak Lanjut"
    },
    {
      "page": "settings-2",
      "label": "Pengaturan"
    }
  ],
  "pages": [
    {
      "key": "login",
      "title": "Masuk ke Meeting Notes",
      "route": "/login",
      "subtitle": "Silakan masukkan kredensial akun Anda untuk mengakses notulen dan transkripsi suara.",
      "kind": "auth",
      "authConfig": {
        "badge": "AUTENTIKASI AMAN",
        "footerText": "Belum punya akun peserta? Daftar Sekarang",
        "footerNote": "Sistem Pencatatan Rapat & Transkripsi Suara Lokal",
        "quickRolesTitle": "DEMO CEPAT HAK AKSES (1-KLIK)",
        "quickRolesSubtitle": "Pilih salah satu peran di bawah untuk menguji alur kerja tanpa mengetik kata sandi:",
        "quickRoles": [
          {
            "role": "ADMIN",
            "title": "Administrator Sistem",
            "badge": "Admin",
            "username": "admin",
            "description": "Akses penuh ke seluruh sistem, manajemen pengguna, konfigurasi API & backup.",
            "icon": "shield"
          },
          {
            "role": "NOTULIS",
            "title": "Sekretaris / Pengelola Rapat",
            "badge": "Notulis",
            "username": "notulis",
            "description": "Buat rapat, rekam suara, transkripsi AI, edit agenda, dan ajukan pengesahan.",
            "icon": "document"
          },
          {
            "role": "PIMPINAN",
            "title": "Pemeriksa / Direktur",
            "badge": "Pimpinan",
            "username": "pimpinan",
            "description": "Meninjau draf notulen, mengesahkan dokumen secara resmi atau meminta revisi.",
            "icon": "ribbon"
          },
          {
            "role": "PESERTA",
            "title": "Staff & Peserta Rapat",
            "badge": "Peserta",
            "username": "staff",
            "description": "Akses baca dokumen, pantau dan perbarui progres tindak lanjut tugas (Action Items).",
            "icon": "users"
          }
        ]
      },
      "sections": [
        {
          "type": "form",
          "title": "Masuk ke Meeting Notes",
          "description": "Form ini hanya simulasi. Tidak ada autentikasi nyata.",
          "fields": [
            {
              "key": "nama_pengguna_username",
              "label": "Nama Pengguna (Username)",
              "type": "text",
              "required": true,
              "placeholder": "admin / notulis / pimpinan",
              "style": {
                "color": "rgb(255, 255, 255)",
                "backgroundColor": "rgba(255, 255, 255, 0.04)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgba(255, 255, 255, 0.1)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "kata_sandi",
              "label": "Kata Sandi",
              "type": "password",
              "required": true,
              "placeholder": "••••••••",
              "style": {
                "color": "rgb(255, 255, 255)",
                "backgroundColor": "rgba(255, 255, 255, 0.04)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgba(255, 255, 255, 0.1)",
                "borderRadius": "12px"
              },
              "iconSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-lock w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none\"><rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"></rect><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"></path></svg>",
              "toggleVisibility": true
            }
          ],
          "submitLabel": "Masuk Sekarang",
          "successToast": "Login disimulasikan. Mengarahkan ke halaman aplikasi.",
          "navigateTo": "/"
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "#070b12",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "backgroundColor": "#10b981",
          "color": "#022c22",
          "borderRadius": "12px",
          "fontWeight": "700"
        },
        "text": {
          "heading": {
            "color": "#ffffff",
            "fontSize": "24px",
            "fontWeight": "800"
          },
          "body": {
            "color": "rgb(148, 163, 184)",
            "fontSize": "12px"
          }
        },
        "card": {
          "box": {
            "x": 272,
            "y": 204,
            "w": 432,
            "h": 493
          },
          "backgroundColor": "#0c121d",
          "borderColor": "rgba(255, 255, 255, 0.08)",
          "borderRadius": "20px",
          "boxShadow": "0 25px 50px -12px rgba(0, 0, 0, 0.5)"
        }
      }
    },
    {
      "key": "meeting-notes-notulen-transkripsi-rapat-2",
      "title": "Notulen & Dokumentasi Rapat",
      "route": "/",
      "subtitle": "Pusat transkripsi audio offline, perumusan kesepakatan, dan orkestrasi tindak lanjut dengan proteksi privasi hardware.",
      "kind": "dashboard",
      "hero": {
        "badge": "EXECUTIVE OVERVIEW",
        "title": "Notulen & Dokumentasi Rapat",
        "subtitle": "Pusat transkripsi audio offline, perumusan kesepakatan, dan orkestrasi tindak lanjut dengan proteksi privasi hardware.",
        "action": {
          "label": "Inisialisasi Rapat Baru"
        }
      },
      "sections": [
        {
          "type": "stats",
          "items": [
            {
              "label": "ARSIP PERTEMUAN",
              "value": "4",
              "hint": "Total rapat terdaftar dalam repositori lokal",
              "subItems": [
                { "label": "Rencana", "value": "4" },
                { "label": "Aktif", "value": "0", "color": "text-blue-600" },
                { "label": "Selesai", "value": "0", "color": "text-emerald-600" }
              ]
            },
            {
              "label": "ACTION ITEMS OVERDUE",
              "value": "3",
              "tone": "danger",
              "hint": "Tugas melewati tenggat waktu yang butuh eskalasi",
              "footerBadge": {
                "text": "Tugas Belum Selesai:",
                "label": "3 Pending",
                "tone": "warning"
              }
            },
            {
              "label": "ENGINE STATUS",
              "value": "Offline AI Ready",
              "tone": "success",
              "hint": "faster-whisper model tiny/base terintegrasi.",
              "footerBadge": {
                "label": "Antrean Transkrip  0 Task",
                "tone": "dark"
              }
            }
          ]
        },
        {
          "type": "table",
          "title": "Dokumen Rapat Terbaru",
          "subtitle": "5 sesi pertemuan paling akhir yang tersimpan",
          "dataset": "dokumen_rapat_terbaru",
          "headerAction": {
            "label": "Arsip Seluruh Rapat"
          },
          "rowActionLabel": "Buka Studio",
          "hideSearch": true,
          "filters": []
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "color": "rgb(148, 163, 184)",
          "borderRadius": "12px"
        },
        "text": {
          "heading": {
            "color": "rgb(15, 23, 42)",
            "fontSize": "16px",
            "fontWeight": "700"
          },
          "body": {
            "color": "rgb(255, 255, 255)",
            "fontSize": "10px",
            "fontWeight": "600"
          }
        },
        "card": {
          "box": {
            "x": 16,
            "y": 92,
            "w": 255,
            "h": 64
          },
          "backgroundColor": "rgba(255, 255, 255, 0.04)",
          "borderColor": "rgba(255, 255, 255, 0.08)",
          "borderRadius": "16px",
          "boxShadow": "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.05) 0px 2px 4px 0px inset"
        }
      }
    },
    {
      "key": "meetings",
      "title": "Meeting Notes — Notulen & Transkripsi Rapat",
      "route": "/meetings",
      "subtitle": "/meetings",
      "kind": "custom",
      "sections": [
        {
          "type": "form",
          "title": "Form simulasi",
          "fields": [
            {
              "key": "cari_judul_nomor_dokumen_atau_penyelenggara",
              "label": "Cari Judul, Nomor Dokumen, atau Penyelenggara",
              "type": "text",
              "required": true,
              "placeholder": "Cari menurut judul, nomor dokumen, atau penyelenggara...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgba(226, 232, 240, 0.8)",
                "borderRadius": "9999px"
              }
            },
            {
              "key": "filter_semua_status",
              "label": "Filter Semua Status",
              "type": "select",
              "required": true,
              "options": [
                {
                  "value": "Aktif",
                  "label": "Aktif"
                },
                {
                  "value": "Nonaktif",
                  "label": "Nonaktif"
                }
              ],
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "16px",
                "lineHeight": "24px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(229, 231, 235)"
              }
            }
          ],
          "submitLabel": "Simpan",
          "successToast": "Simpan disimulasikan. Tidak ada API asli yang dipanggil."
        },
        {
          "type": "actions",
          "title": "Aksi halaman",
          "items": [
            {
              "label": "Keluar / Logout Administrator",
              "variant": "secondary",
              "toast": "Aksi simulasi: Keluar / Logout Administrator."
            },
            {
              "label": "Buat Rapat Baru",
              "variant": "primary",
              "toast": "Aksi simulasi: Buat Rapat Baru."
            },
            {
              "label": "Hapus Rapat Konfirmasi Mapping Dashboard",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Rapat Konfirmasi Mapping Dashboard.",
              "navigateTo": "/meetings/4-meetings-4-2"
            },
            {
              "label": "Hapus Rapat dasdasdwadasdawdadw",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Rapat dasdasdwadasdawdadw."
            },
            {
              "label": "Hapus Rapat Evaluasi Kerja Nyata",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Rapat Evaluasi Kerja Nyata."
            },
            {
              "label": "Buka Studio Rapat Peluncuran Roket Nasa",
              "variant": "secondary",
              "toast": "Aksi simulasi: Buka Studio Rapat Peluncuran Roket Nasa."
            }
          ]
        },
        {
          "type": "list",
          "title": "Tautan & kartu",
          "items": [
            {
              "label": "Rapat 2026-11-17 Konfirmasi Mapping Dashboard Factory",
              "meta": "Kartu dari rekonstruksi"
            },
            {
              "label": "Rapat dasdasdwadasdawdadw",
              "meta": "Kartu dari rekonstruksi"
            },
            {
              "label": "Rapat Rapat Evaluasi Kerja Nyata",
              "meta": "Kartu dari rekonstruksi"
            },
            {
              "label": "Rapat Peluncuran Roket Nasa",
              "meta": "Kartu dari rekonstruksi"
            }
          ]
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "color": "rgb(148, 163, 184)",
          "borderRadius": "9999px"
        },
        "card": {
          "box": {
            "x": 336,
            "y": 524,
            "w": 1050,
            "h": 151
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    },
    {
      "key": "meetings-create",
      "title": "Meeting Notes — Notulen & Transkripsi Rapat",
      "route": "/meetings/create",
      "subtitle": "/meetings/create",
      "kind": "custom",
      "sections": [
        {
          "type": "form",
          "title": "Form simulasi",
          "fields": [
            {
              "key": "rapat",
              "label": "Rapat",
              "type": "text",
              "required": true,
              "placeholder": "Contoh: Rapat Evaluasi Kinerja & Peluncuran Versi Q4",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "14px",
                "lineHeight": "20px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "tanggal",
              "label": "Tanggal",
              "type": "date",
              "required": true,
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "jam_mulai",
              "label": "Jam Mulai",
              "type": "text",
              "required": true,
              "placeholder": "Contoh: Rapat Evaluasi Kinerja & Peluncuran Versi Q4",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "jam_selesai",
              "label": "Jam Selesai",
              "type": "text",
              "required": true,
              "placeholder": "Contoh: Rapat Evaluasi Kinerja & Peluncuran Versi Q4",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "lokasi_tautan",
              "label": "Lokasi / Tautan",
              "type": "text",
              "required": true,
              "placeholder": "Ruang Rapat Utama / Google Meet",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "penyelenggara_unit",
              "label": "Penyelenggara / Unit",
              "type": "text",
              "required": true,
              "placeholder": "Divisi Teknologi / Operasional",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "tujuan_sesi",
              "label": "Tujuan Sesi",
              "type": "text",
              "required": true,
              "placeholder": "Latar belakang dan target keluaran rapat...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "nama_peserta_baris_1",
              "label": "Nama Peserta Baris 1",
              "type": "text",
              "required": true,
              "placeholder": "Nama Peserta",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "peran_peserta_baris_1",
              "label": "Peran Peserta Baris 1",
              "type": "text",
              "required": true,
              "placeholder": "Peran / Jabatan",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "unit_kerja_peserta_baris_1",
              "label": "Unit Kerja Peserta Baris 1",
              "type": "text",
              "required": true,
              "placeholder": "Unit Kerja",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "nama_peserta_baris_2",
              "label": "Nama Peserta Baris 2",
              "type": "text",
              "required": true,
              "placeholder": "Nama Peserta",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "peran_peserta_baris_2",
              "label": "Peran Peserta Baris 2",
              "type": "text",
              "required": true,
              "placeholder": "Peran / Jabatan",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "unit_kerja_peserta_baris_2",
              "label": "Unit Kerja Peserta Baris 2",
              "type": "text",
              "required": true,
              "placeholder": "Unit Kerja",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgba(248, 250, 252, 0.5)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            }
          ],
          "submitLabel": "Simpan & Masuk Studio",
          "successToast": "Simpan & Masuk Studio disimulasikan. Tidak ada API asli yang dipanggil."
        },
        {
          "type": "actions",
          "title": "Aksi halaman",
          "items": [
            {
              "label": "Kembali",
              "variant": "secondary",
              "toast": "Aksi simulasi: Kembali."
            },
            {
              "label": "Tambah Peserta",
              "variant": "primary",
              "toast": "Aksi simulasi: Tambah Peserta."
            },
            {
              "label": "Hapus Peserta Baris 1",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Peserta Baris 1."
            },
            {
              "label": "Hapus Peserta Baris 2",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Peserta Baris 2."
            },
            {
              "label": "Batal",
              "variant": "secondary",
              "toast": "Aksi simulasi: Batal."
            }
          ]
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "backgroundColor": "rgb(15, 23, 42)",
          "color": "rgb(255, 255, 255)",
          "borderRadius": "9999px",
          "fontWeight": "600"
        },
        "text": {
          "body": {
            "color": "rgb(15, 23, 42)",
            "fontSize": "14px",
            "fontWeight": "700"
          }
        },
        "card": {
          "box": {
            "x": 397,
            "y": 193,
            "w": 928,
            "h": 436
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    },
    {
      "key": "settings",
      "title": "Konfigurasi API Eksternal",
      "route": "/settings",
      "subtitle": "/settings",
      "kind": "custom",
      "sections": [
        {
          "type": "form",
          "title": "Form simulasi",
          "fields": [
            {
              "key": "api_key",
              "label": "API Key",
              "type": "text",
              "required": true,
              "placeholder": "Masukkan API Key (gsk_...)",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgb(255, 255, 255)",
                "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "base_url_api",
              "label": "Base URL API",
              "type": "text",
              "required": true,
              "placeholder": "Base Url",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgb(255, 255, 255)",
                "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "nama_model_stt",
              "label": "Nama Model STT",
              "type": "text",
              "required": true,
              "placeholder": "Model STT",
              "style": {
                "color": "rgb(30, 41, 59)",
                "backgroundColor": "rgb(255, 255, 255)",
                "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px"
              }
            },
            {
              "key": "folder_berkas_audio_rekaman",
              "label": "Folder Berkas Audio Rekaman",
              "type": "text",
              "required": true,
              "placeholder": "Contoh: D:\\MeetingNotes\\Audio",
              "style": {
                "color": "rgb(51, 65, 85)",
                "backgroundColor": "rgb(255, 255, 255)",
                "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px",
                "boxShadow": "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px"
              }
            },
            {
              "key": "folder_hasil_laporan",
              "label": "Folder Hasil Laporan",
              "type": "text",
              "required": true,
              "placeholder": "Contoh: D:\\MeetingNotes\\Reports",
              "style": {
                "color": "rgb(51, 65, 85)",
                "backgroundColor": "rgb(255, 255, 255)",
                "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
                "fontSize": "12px",
                "lineHeight": "16px",
                "letterSpacing": "-0.24px",
                "borderColor": "rgb(226, 232, 240)",
                "borderRadius": "12px",
                "boxShadow": "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px"
              }
            }
          ],
          "submitLabel": "Simpan Pengaturan",
          "successToast": "Simpan Pengaturan disimulasikan. Tidak ada API asli yang dipanggil."
        },
        {
          "type": "actions",
          "title": "Aksi halaman",
          "items": [
            {
              "label": "Buka Folder Audio",
              "variant": "secondary",
              "toast": "Aksi simulasi: Buka Folder Audio."
            },
            {
              "label": "Reset Folder Audio",
              "variant": "danger",
              "toast": "Aksi simulasi: Reset Folder Audio."
            },
            {
              "label": "Buka Folder Laporan",
              "variant": "secondary",
              "toast": "Aksi simulasi: Buka Folder Laporan."
            },
            {
              "label": "Reset Folder Laporan",
              "variant": "danger",
              "toast": "Aksi simulasi: Reset Folder Laporan."
            }
          ]
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "backgroundColor": "rgb(15, 23, 42)",
          "color": "rgb(255, 255, 255)",
          "borderRadius": "12px",
          "fontWeight": "700"
        },
        "text": {
          "body": {
            "color": "rgb(15, 23, 42)",
            "fontSize": "14px",
            "fontWeight": "700"
          }
        },
        "card": {
          "box": {
            "x": 461,
            "y": 1380,
            "w": 800,
            "h": 327
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    },
    {
      "key": "settings-2",
      "title": "Pengaturan Sistem & Pengguna",
      "route": "/settings-settings-2",
      "subtitle": "/settings",
      "kind": "table",
      "sections": [
        {
          "type": "table",
          "title": "Daftar Pengguna Sistem & Hak Otoritas",
          "dataset": "daftar_pengguna_sistem_hak_otoritas",
          "createLabel": "Tambah Pengguna Baru",
          "filters": []
        },
        {
          "type": "actions",
          "title": "Aksi halaman",
          "items": [
            {
              "label": "Keluar / Logout",
              "variant": "secondary",
              "toast": "Aksi simulasi: Keluar / Logout."
            },
            {
              "label": "Pengaturan Mesin & API",
              "variant": "secondary",
              "toast": "Aksi simulasi: Pengaturan Mesin & API."
            },
            {
              "label": "Manajemen Pengguna",
              "variant": "secondary",
              "toast": "Aksi simulasi: Manajemen Pengguna."
            },
            {
              "label": "Hapus Pengguna Notulis Rapat Utama",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Pengguna Notulis Rapat Utama."
            },
            {
              "label": "Hapus Pengguna Pimpinan Rapat",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Pengguna Pimpinan Rapat."
            },
            {
              "label": "Hapus Pengguna Staff & Peserta Rapat",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Pengguna Staff & Peserta Rapat."
            },
            {
              "label": "Hapus Pengguna joni",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Pengguna joni."
            },
            {
              "label": "Hapus Pengguna dr.budi santoso",
              "variant": "danger",
              "toast": "Aksi simulasi: Hapus Pengguna dr.budi santoso."
            }
          ]
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "primary": {
          "backgroundColor": "rgb(255, 255, 255)",
          "color": "rgb(15, 23, 42)",
          "borderRadius": "12px",
          "fontWeight": "600"
        },
        "text": {
          "heading": {
            "color": "rgb(15, 23, 42)",
            "fontSize": "36px",
            "fontWeight": "800"
          },
          "body": {
            "color": "rgb(251, 113, 133)",
            "fontSize": "9px",
            "fontWeight": "600"
          }
        },
        "card": {
          "box": {
            "x": 461,
            "y": 429,
            "w": 800,
            "h": 569
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    },
    {
      "key": "meetings-4",
      "title": "Riwayat Berkas Rekaman Suara",
      "route": "/meetings/4",
      "subtitle": "/meetings/4",
      "kind": "custom",
      "sections": [
        {
          "type": "form",
          "title": "Form simulasi",
          "fields": [
            {
              "key": "punya_data_snyder_sudah_berhasil",
              "label": "punya data Snyder sudah berhasil",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "waktu_di_trial_kemarin",
              "label": "waktu di trial kemarin.",
              "type": "date",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "berarti_artinya_yang_manual_entry",
              "label": "Berarti artinya yang manual entry",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "disini_nanti_juga_bisa_ditarik",
              "label": "disini nanti juga bisa ditarik.",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "berarti",
              "label": "Berarti",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            }
          ],
          "submitLabel": "Simpan",
          "successToast": "Simpan disimulasikan. Tidak ada API asli yang dipanggil."
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "card": {
          "box": {
            "x": 336,
            "y": 1241,
            "w": 1050,
            "h": 1065
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    },
    {
      "key": "meetings-4-2",
      "title": "Rapat 2026-11-17 09.27.57 Konfirmasi Mapping Dashboard Factory dan Department Utility",
      "route": "/meetings/4-meetings-4-2",
      "subtitle": "/meetings/4",
      "kind": "custom",
      "sections": [
        {
          "type": "form",
          "title": "Form simulasi",
          "fields": [
            {
              "key": "pilih_mode_api_eksternal",
              "label": "Pilih Mode API Eksternal",
              "type": "select",
              "required": true,
              "options": [
                {
                  "value": "Pilihan 1",
                  "label": "Pilihan 1"
                },
                {
                  "value": "Pilihan 2",
                  "label": "Pilihan 2"
                }
              ]
            },
            {
              "key": "pilih_model_whisper",
              "label": "Pilih Model Whisper",
              "type": "select",
              "required": true,
              "options": [
                {
                  "value": "Pilihan 1",
                  "label": "Pilihan 1"
                },
                {
                  "value": "Pilihan 2",
                  "label": "Pilihan 2"
                }
              ]
            },
            {
              "key": "bahasa_indonesia",
              "label": "Bahasa Indonesia",
              "type": "select",
              "required": true,
              "options": [
                {
                  "value": "Pilihan 1",
                  "label": "Pilihan 1"
                },
                {
                  "value": "Pilihan 2",
                  "label": "Pilihan 2"
                }
              ]
            },
            {
              "key": "pencarian_segmen_rapat",
              "label": "Pencarian Segmen Rapat",
              "type": "text",
              "required": true
            },
            {
              "key": "punya_data_snyder_sudah_berhasil",
              "label": "punya data Snyder sudah berhasil",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "waktu_di_trial_kemarin",
              "label": "waktu di trial kemarin.",
              "type": "date",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "berarti_artinya_yang_manual_entry",
              "label": "Berarti artinya yang manual entry",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "disini_nanti_juga_bisa_ditarik",
              "label": "disini nanti juga bisa ditarik.",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            },
            {
              "key": "berarti",
              "label": "Berarti",
              "type": "text",
              "required": true,
              "placeholder": "Teks percakapan...",
              "style": {
                "color": "rgb(30, 41, 59)",
                "fontFamily": "ui-sans-serif, system-ui, sans-serif, \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\"",
                "fontSize": "12px",
                "lineHeight": "19.5px",
                "letterSpacing": "-0.24px",
                "borderRadius": "8px"
              }
            }
          ],
          "submitLabel": "Simpan Koreksi Transkrip",
          "successToast": "Simpan Koreksi Transkrip disimulasikan. Tidak ada API asli yang dipanggil."
        },
        {
          "type": "actions",
          "title": "Aksi halaman",
          "items": [
            {
              "label": "Kembali",
              "variant": "secondary",
              "toast": "Aksi simulasi: Kembali."
            },
            {
              "label": "Unduh PDF",
              "variant": "secondary",
              "toast": "Aksi simulasi: Unduh PDF."
            },
            {
              "label": "Word (DOCX)",
              "variant": "secondary",
              "toast": "Aksi simulasi: Word (DOCX)."
            },
            {
              "label": "TXT",
              "variant": "secondary",
              "toast": "Aksi simulasi: TXT."
            },
            {
              "label": "Ajukan Persetujuan",
              "variant": "secondary",
              "toast": "Aksi simulasi: Ajukan Persetujuan."
            },
            {
              "label": "Mulai Perekaman",
              "variant": "secondary",
              "toast": "Aksi simulasi: Mulai Perekaman."
            },
            {
              "label": "Transkrip Siap",
              "variant": "secondary",
              "toast": "Aksi simulasi: Transkrip Siap."
            },
            {
              "label": "Transkripsikan Ulang",
              "variant": "secondary",
              "toast": "Aksi simulasi: Transkripsikan Ulang."
            },
            {
              "label": "Filter Daftar Segmen",
              "variant": "secondary",
              "toast": "Aksi simulasi: Filter Daftar Segmen."
            },
            {
              "label": "Filter Teks Lengkap",
              "variant": "secondary",
              "toast": "Aksi simulasi: Filter Teks Lengkap."
            },
            {
              "label": "Unduh .TXT Transkrip",
              "variant": "secondary",
              "toast": "Aksi simulasi: Unduh .TXT Transkrip."
            },
            {
              "label": "Urutkan Ulang",
              "variant": "secondary",
              "toast": "Aksi simulasi: Urutkan Ulang."
            }
          ]
        },
        {
          "type": "list",
          "title": "Tautan & kartu",
          "items": [
            {
              "label": "Profil User Administrator Sistem",
              "meta": "Kartu dari rekonstruksi"
            },
            {
              "label": "Unggah Berkas Audio (File Importer)",
              "meta": "Kartu dari rekonstruksi"
            }
          ]
        }
      ],
      "theme": {
        "page": {
          "backgroundColor": "rgb(248, 250, 252)",
          "fontFamily": "\"Plus Jakarta Sans\", sans-serif"
        },
        "card": {
          "box": {
            "x": 336,
            "y": 1235,
            "w": 1056,
            "h": 1065
          },
          "borderColor": "rgb(229, 231, 235)",
          "borderRadius": "28px",
          "boxShadow": "rgb(255, 255, 255) 0px 0px 0px 0px, rgba(15, 23, 42, 0.04) 0px 0px 0px 1px, rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(15, 23, 42, 0.04) 0px 12px 24px -8px"
        }
      }
    }
  ],
  "datasets": [
    {
      "key": "dokumen_rapat_terbaru",
      "label": "Dokumen Rapat Terbaru",
      "fields": [
        {
          "key": "dokumen_judul",
          "label": "DOKUMEN & JUDUL",
          "type": "text",
          "required": true
        },
        {
          "key": "jadwal_sesi",
          "label": "JADWAL SESI",
          "type": "text",
          "required": true
        },
        {
          "key": "penyelenggara",
          "label": "PENYELENGGARA",
          "type": "text",
          "required": true
        },
        {
          "key": "status",
          "label": "STATUS",
          "type": "text",
          "required": true
        }
      ],
      "columns": [
        {
          "key": "dokumen_judul",
          "label": "DOKUMEN & JUDUL",
          "type": "text"
        },
        {
          "key": "jadwal_sesi",
          "label": "JADWAL SESI",
          "type": "text"
        },
        {
          "key": "penyelenggara",
          "label": "PENYELENGGARA",
          "type": "text"
        },
        {
          "key": "status",
          "label": "STATUS",
          "type": "status"
        },
        {
          "key": "action",
          "label": "AKSI",
          "type": "action"
        }
      ],
      "searchKeys": [
        "dokumen_judul",
        "jadwal_sesi",
        "penyelenggara",
        "status"
      ]
    },
    {
      "key": "daftar_pengguna_sistem_hak_otoritas",
      "label": "Daftar Pengguna Sistem & Hak Otoritas",
      "fields": [
        {
          "key": "pengguna",
          "label": "PENGGUNA",
          "type": "text",
          "required": true
        },
        {
          "key": "username",
          "label": "USERNAME",
          "type": "text",
          "required": true
        },
        {
          "key": "peran_role",
          "label": "PERAN (ROLE)",
          "type": "text",
          "required": true
        },
        {
          "key": "email",
          "label": "EMAIL",
          "type": "email",
          "required": true
        },
        {
          "key": "status",
          "label": "STATUS",
          "type": "text",
          "required": true
        }
      ],
      "columns": [
        {
          "key": "pengguna",
          "label": "PENGGUNA",
          "type": "text"
        },
        {
          "key": "username",
          "label": "USERNAME",
          "type": "text"
        },
        {
          "key": "peran_role",
          "label": "PERAN (ROLE)",
          "type": "text"
        },
        {
          "key": "email",
          "label": "EMAIL",
          "type": "text"
        },
        {
          "key": "status",
          "label": "STATUS",
          "type": "text"
        },
        {
          "key": "action",
          "label": "AKSI",
          "type": "action"
        }
      ],
      "searchKeys": [
        "pengguna",
        "username",
        "peran_role",
        "email",
        "status"
      ]
    }
  ]
}
