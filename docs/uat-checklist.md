# UAT Checklist — Taskflow

| | |
|---|---|
| Versi | 1.0 (Tahap 9) |
| Status | **Belum dijalankan** — diisi saat UAT dengan pengguna/pemilik produk di perangkat nyata |
| Cara pakai | Jalankan terhadap build production/staging dengan 2+ akun (owner & member) dan 1 email undangan nyata. Centang status & catat temuan. |

## 1. Persiapan

- [ ] URL staging/production + HTTPS aktif; `NEXT_PUBLIC_APP_URL` sesuai domain.
- [ ] 1 akun owner (workspace baru), 1 akun member, 1 alamat email untuk undangan (belum terdaftar).
- [ ] Perangkat: desktop (Chrome/Safari/Edge/Firefox 2 versi terakhir), mobile (Android Chrome + Safari iOS 16+), tablet (opsional).
- [ ] SMTP/Resend aktif (email verifikasi, reset, undangan masuk nyata).

## 2. Skenario UAT

| # | Skenario | Hasil yang diharapkan | Status | Catatan |
|---|---|---|---|---|
| U-01 | Daftar akun baru, buka email verifikasi, selesaikan onboarding | Akun aktif, workspace dibuat, masuk board kosong dengan CTA | ⬜ | |
| U-02 | Login/logout, salah password, lupa & reset password | Pesan error jelas; reset via email bekerja; logout kembali ke login | ⬜ | |
| U-03 | Owner mengundang anggota via Members | Email undangan masuk; daftar "Pending invitations" muncul; validasi email salah/duplikat/anggota bekerja | ⬜ | |
| U-04 | Resend & Revoke undangan | Tautan lama mati setelah resend; tautan baru berlaku; revoke menutup tautan | ⬜ | |
| U-05 | Invitee menerima undangan (akun baru / sudah punya akun tanpa workspace) | Signup mempertahankan email & tautan; setelah verifikasi kartu "Join <workspace>"; Accept → jadi member | ⬜ | |
| U-06 | Member membuat task (judul + deskripsi + status + prioritas + assignee + due date) | Task muncul di board/list; terlihat semua anggota | ⬜ | |
| U-07 | Quick add dari tombol `+` kolom & FAB mobile | Sheet ringkas; Enter/Add menambah task dengan status kolom | ⬜ | |
| U-08 | Owner/creator mengedit, assign/reassign, mengosongkan assignee | Tersimpan; activity log mencatat perubahan + aktor; urutan terbaru dulu | ⬜ | |
| U-09 | Assignee (bukan creator) mengedit isi/status | Bisa simpan; field Assignee terkunci + helper; tidak ada tombol Move to Trash | ⬜ | |
| U-10 | Member lain membuka task yang bukan miliknya | Mode read-only tanpa input; catatan "Read-only for you."; activity tetap terlihat | ⬜ | |
| U-11 | Drag & drop desktop (kartu yang boleh diedit) | Status berpindah kolom; activity `status_changed`; kartu read-only tidak bisa diseret | ⬜ | |
| U-12 | Pencarian judul/deskripsi, quick chip (Assigned/Created/Overdue/Due today), filter prioritas/status/assignee, kombinasi + Clear | Hasil & hitungan cocok; URL bisa di-share/back; empty state + Clear filters | ⬜ | |
| U-13 | My tasks (`/my`) & List (`/list`) sort 4 opsi + Load more | Scope benar; urutan default & sort benar; Load more menambah 50 | ⬜ | |
| U-14 | Indikator Overdue / Due today (termasuk task selesai tidak overdue) | Label & warna benar sesuai tanggal lokal pengguna; ganti tanggal/zona tidak menggeser | ⬜ | |
| U-15 | Hapus task ke Trash (owner & creator) | Dialog konfirmasi; task hilang dari board/list semua anggota; muncul di Trash owner | ⬜ | |
| U-16 | Trash owner: restore & hapus permanen | Restore mengembalikan ke board + activity; hapus permanen menghapus task & riwayat setelah konfirmasi | ⬜ | |
| U-17 | Member membuka `/trash` langsung | Dialihkan ke board; menu Trash tidak tampil | ⬜ | |
| U-18 | Owner menghapus anggota | Konfirmasi; task yang di-assign menjadi Unassigned + activity; anggota kehilangan akses dan diarahkan ke onboarding | ⬜ | |
| U-19 | Dua sesi/browser: buat/edit/hapus task di satu sesi | Muncul otomatis di sesi lain tanpa reload; drawer terbuka menampilkan versi terbaru + banner; akses tercabut berhenti menerima event | ⬜ | |
| U-20 | Owner rename workspace & ubah profil; member lihat Settings terkunci | Workspace berubah di sidebar/top bar semua halaman; nama tampilan baru muncul di activity | ⬜ | |
| U-21 | Ganti bahasa EN↔ID di auth, sidebar, mobile, Settings | URL `/en/`↔`/id/`, cookie, `profiles.locale`; reload & login ulang mengikuti profil; tanggal/istilah lokal | ⬜ | |
| U-22 | Semua layar di mobile 390×844, tablet 768×1024 & 1024×768, desktop 1440×900 | Tidak ada overflow horizontal/aksi tak terjangkau; board scroll-snap/3 kolom; drawer/sheet & filter sesuai breakpoint | ⬜ | |
| U-23 | Keyboard & screen reader dasar (Tab, Shift+Tab, Esc, Enter) | Fokus terlihat; dialog/drawer fokus terperangkap & kembali ke pemicu; Esc menutup; label terbaca | ⬜ | |
| U-24 | Install PWA (Chrome Android/desktop, Safari iOS Add to Home Screen) | Muncul opsi install; ikon/nama/standalone benar; offline menampilkan halaman offline sesuai bahasa; data task tidak di-cache | ⬜ | |
| U-25 | Email nyata: verifikasi, reset, undangan, resend | Semua masuk (bukan spam), tautan bekerja, subjek/isi wajar | ⬜ | |
| U-26 | Keamanan dasar: buka URL board tanpa login, akses `/en/trash` sebagai member, ubah URL task workspace lain | Redirect login; member ditolak; task asing tidak ditemukan | ⬜ | |

## 3. Hasil & sign-off

| Peran | Nama | Tanggal | Keputusan | Catatan |
|---|---|---|---|---|
| Pemilik produk | | | ☐ Lulus ☐ Perbaiki dulu | |
| Perwakilan pengguna | | | ☐ Lulus ☐ Perbaiki dulu | |

Temuan dicatat sebagai issue baru (prioritas/severity), diperbaiki, lalu skenario terkait diulang. Gate pilot: semua skenario wajib lulus, tidak ada temuan critical/high, dan email nyata terverifikasi.
