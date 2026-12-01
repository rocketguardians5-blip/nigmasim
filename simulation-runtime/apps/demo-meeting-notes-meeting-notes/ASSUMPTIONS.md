# Asumsi Simulasi — Demo Meeting Notes

Dokumen ini dihasilkan otomatis oleh NigmaSim Simulation Generator.
Simulasi dibangun HANYA dari rekonstruksi yang sudah disetujui manusia.

- Slug: `demo-meeting-notes-meeting-notes`
- Dibuat: 2026-11-25T11:37:19Z
- Layar dibuat: 8
- Layar gagal: 0
- Versi layar dilewati: 0

## Asumsi per layar

### Masuk ke Meeting Notes (`/login`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Halaman login terdiri dari dua bagian utama terpusat: kartu form masuk di sebelah kiri dan panel demo hak akses cepat di sebelah kanan.
- **[high] Form** (sudah ditinjau): Pengguna dapat mengklik tombol peran demo di panel kanan untuk mengisi otomatis kredensial login atau melakukan login 1-klik.

### Dokumen Rapat Terbaru (`/`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Aplikasi memiliki struktur sidebar navigasi tetap di sebelah kiri dan area utama di sebelah kanan.
- **[medium] Komponen** (sudah ditinjau): Kartu-kartu statistik executive overview bersifat informatif dan interaktif.

### Meeting Notes — Notulen & Transkripsi Rapat (`/meetings`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Tampilan menggunakan tata letak sidebar kiri tetap untuk navigasi utama dan area konten utama di sebelah kanan.
- **[high] Form** (sudah ditinjau): Area pencarian menyertakan field teks dan dropdown filter berdasarkan status rapat.

### Meeting Notes — Notulen & Transkripsi Rapat (`/meetings/create`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Aplikasi memiliki struktur layout dua kolom dengan sidebar di kiri (20% lebar) dan area form utama di sebelah kanan.
- **[high] Form** (sudah ditinjau): Form Inisialisasi Rapat terbagi dalam 3 seksi utama: Informasi Dokumen & Jadwal, Daftar Peserta, dan Agenda Pembahasan.

### Konfigurasi API Eksternal (`/settings`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Halaman memiliki sidebar navigasi di sisi kiri dan area formulir pengaturan di area konten utama.
- **[high] Form** (sudah ditinjau): Formulir pengaturan terbagi dalam seksi-seksi kartu: STT, Konfigurasi API, Lokasi Penyimpanan, dan Cadangan & Pemulihan Sistem.

### Pengaturan Sistem & Pengguna (`/settings-settings-2`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Halaman memiliki sidebar navigasi utama di sebelah kiri dan area konten utama pengaturan di sebelah kanan.
- **[high] Komponen** (sudah ditinjau): Area Manajemen Pengguna menampilkan ringkasan jumlah akun dan tabel daftar pengguna dengan aksi hapus.

### Riwayat Berkas Rekaman Suara (`/meetings/4`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Form** (sudah ditinjau): Area transkripsi berisi baris-baris textarea yang dapat diedit langsung untuk menyesuaikan teks percakapan rapat.
- **[high] Layout** (sudah ditinjau): Halaman rapat ini berupa halaman panjang yang dapat di-scroll vertikal, berisi bagian perekam suara, manajemen berkas, serta editor transkripsi.

### Rapat 2026-11-17 09.27.57 Konfirmasi Mapping Dashboard Factory dan Department Utility (`/meetings/4-meetings-4-2`)

- **[low] Aturan bisnis** (sudah ditinjau): Aturan bisnis TIDAK bisa dibaca dari tampilan. Semua aturan wajib diisi manual oleh pemilik proses.
- **[high] Layout** (sudah ditinjau): Aplikasi memiliki sidebar kiri tetap bertema gelap dan area konten utama yang dapat di-scroll vertikal.
- **[high] Form** (sudah ditinjau): Daftar segmen transkripsi menggunakan baris input textarea interaktif yang dapat diedit langsung oleh pengguna.
- **[medium] Komponen** (sudah ditinjau): Pemberitahuan status persetujuan notulen draf kerja ditampilkan di bagian paling atas area konten utama.

## Asumsi umum

- Seluruh data pada simulasi ini fiktif dan dihasilkan deterministik dari slug + nama dataset.
- Simulasi tidak memanggil API asli dan tidak menyimpan kredensial aplikasi sumber.
- Tombol yang tidak punya aturan bisnis eksplisit hanya menampilkan notifikasi simulasi.
- Tabel, kolom, dan field diambil dari rekonstruksi yang disetujui; field yang tidak terlihat tidak ditambahkan.
- Data tabel disimpan di IndexedDB browser dan bisa dikembalikan ke seed lewat tombol reset runtime.

## Layar yang gagal dibuat

- Tidak ada.
