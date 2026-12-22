# Permissions & Access Control — Taskflow

| | |
|---|---|
| Versi | 1.0 |
| Status | Source of truth untuk otorisasi MVP |
| Dokumen terkait | [PRD.md](./PRD.md) · [data-model.md](./data-model.md) · [architecture.md](./architecture.md) |

Dokumen ini mendefinisikan siapa boleh melakukan apa, bagaimana aturan ditegakkan, dan test case yang wajib lulus. Bila ada konflik dengan dokumen lain, dokumen ini yang dipakai.

## 1. Aktor

### Role global (disimpan di `workspace_members.role`)

| Role | Deskripsi |
|---|---|
| `owner` | Pemilik workspace; akses penuh; tepat satu per workspace di MVP |
| `member` | Anggota workspace; akses baca ke semua task aktif dan kelola terbatas pada task miliknya |

### Relasi terhadap task (tidak disimpan sebagai role)

| Relasi | Definisi |
|---|---|
| Creator | `tasks.created_by = auth.uid()` |
| Assignee | `tasks.assignee_id = auth.uid()` (maksimal satu assignee per task) |
| Other member | Member aktif workspace yang bukan creator dan bukan assignee |

Syarat paling dasar: **semua akses ke data workspace mensyaratkan keanggotaan aktif** (`workspace_members` untuk `auth.uid()`). Jika bukan member aktif, semua operasi ditolak, termasuk bila user pernah membuat task di workspace tersebut.

## 2. Predikat Izin

Semua predikat dievaluasi di database terhadap `auth.uid()` dan keadaan baris saat itu.

| Predikat | Aturan |
|---|---|
| `is_member(ws)` | Ada baris `workspace_members(ws, uid)` |
| `is_owner(ws)` | `is_member(ws)` dan `role = 'owner'` |
| `task_active(task)` | `task.deleted_at IS NULL` |
| `can_view_task(task)` | `is_owner(task.workspace_id)` **atau** (`is_member(task.workspace_id)` dan `task_active(task)`) |
| `can_create_task(ws)` | `is_member(ws)` |
| `can_edit_task(task)` | `task_active(task)` dan (`is_owner(ws)` atau `is_member(ws)` dan (`created_by = uid` atau `assignee_id = uid`)) |
| `can_set_assignee(task)` | `task_active(task)` dan (`is_owner(ws)` atau (`is_member(ws)` dan `created_by = uid`)) |
| `can_delete_task(task)` | `task_active(task)` dan (`is_owner(ws)` atau (`is_member(ws)` dan `created_by = uid`)) |
| `can_view_activity(task)` | `task_active(task)` dan `is_member(ws)`; untuk task di Trash hanya `is_owner(ws)` |
| `can_manage_trash(ws)` | `is_owner(ws)` |
| `can_manage_members(ws)` | `is_owner(ws)` |
| `can_rename_workspace(ws)` | `is_owner(ws)` |
| `can_update_profile(target_uid)` | `target_uid = uid` |

Catatan:

- "Edit" mencakup `title`, `description`, `status`, `priority`, `due_date`.
- `can_set_assignee` terpisah dari `can_edit_task`: assignee boleh mengedit isi/status, tetapi tidak boleh mengubah `assignee_id`.
- Tidak ada izin terpisah untuk mengubah status; siapa pun yang boleh mengedit task boleh memindahkan status ke nilai apa pun di antara `todo`, `in_progress`, `done`.
- `created_by` dan `workspace_id` tidak pernah dapat diubah oleh siapa pun lewat aplikasi.

## 3. Matriks Izin

Kolom "Member pembuat" berlaku bila user adalah member aktif dan `created_by = uid`. Kolom "Member assignee" berlaku untuk assignee yang bukan creator (bila creator juga assignee, dia tetap punya hak creator).

| Aksi | Owner | Member pembuat | Member assignee | Member lain |
|---|---|---|---|---|
| Lihat task aktif, board, list, pencarian | ✅ | ✅ | ✅ | ✅ |
| Buat task | ✅ | ✅ | ✅ | ✅ |
| Lihat detail dan activity log task aktif | ✅ | ✅ | ✅ | ✅ |
| Edit isi task & status | ✅ | ✅ | ✅ | ❌ |
| Assign / ganti / kosongkan assignee | ✅ | ✅ | ❌ | ❌ |
| Hapus task ke Trash | ✅ | ✅ | ❌ | ❌ |
| Lihat halaman Trash | ✅ | ❌ | ❌ | ❌ |
| Restore task dari Trash | ✅ | ❌ | ❌ | ❌ |
| Hapus permanen task di Trash | ✅ | ❌ | ❌ | ❌ |
| Lihat activity log task di Trash | ✅ | ❌ | ❌ | ❌ |
| Lihat daftar member (nama & role) | ✅ | ✅ | ✅ | ✅ |
| Lihat email member lain | ✅ | ❌ | ❌ | ❌ |
| Undang member, resend/revoke undangan | ✅ | ❌ | ❌ | ❌ |
| Hapus member | ✅ | ❌ | ❌ | ❌ |
| Ubah nama workspace | ✅ | ❌ | ❌ | ❌ |
| Ubah profil sendiri (nama, locale) | ✅ | ✅ | ✅ | ✅ |

## 4. Aturan per Area

### 4.1 Workspace dan member

- Setiap workspace memiliki **tepat satu owner** (partial unique index).
- Owner tidak dapat dihapus, diturunkan, atau keluar dari workspace di MVP.
- Owner tidak dapat menghapus workspace di MVP.
- Menghapus member meng-unassign semua task yang di-assign kepadanya, termasuk task yang sudah di Trash; setiap perubahan dicatat di activity log.
- Semua member dapat melihat daftar member (nama tampilan dan role). Email anggota lain hanya dikembalikan RPC kepada owner atau kepada pemilik email itu sendiri.
- Mengundang/mengirim ulang/membatalkan undangan dan menghapus member hanya boleh dilakukan owner.

### 4.2 Undangan

- Hanya owner yang dapat membuat undangan; role undangan selalu `member`.
- Undangan terikat pada email (perbandingan case-insensitive setelah normalisasi lowercase).
- Token mentah hanya dikirim ke email (atau dicatat di log server pada mode development); database hanya menyimpan hash SHA-256 token.
- Token sekali pakai, berlaku 7 hari, dan dapat dirotasi saat resend. Token lama langsung tidak berlaku setelah dirotasi, dibatalkan, atau diterima.
- Maksimal satu undangan `pending` per email per workspace.
- Undangan tidak memberi akses apa pun sebelum diterima.
- Penerimaan ditolak bila: token tidak dikenal, sudah dipakai, sudah dicabut, kedaluwarsa, email akun berbeda, atau akun sudah tergabung di workspace lain.
- Setelah owner menghapus member, owner dapat mengundang kembali email tersebut. Jika akun yang sama menerima, keanggotaan baru dibuat dan hak creator atas task lama berlaku lagi.

### 4.3 Task

- Assignee harus member aktif pada workspace yang sama; owner juga boleh menjadi assignee. Mengosongkan assignee diperbolehkan bagi owner/creator.
- Assignee tidak dapat mengubah `assignee_id`, termasuk mengosongkan atau memindahkannya ke orang lain.
- Assignee dapat mengedit task aktif milik orang lain selama masih menjadi assignee.
- Bila task di-unassign atau di-assign ke orang lain, izin edit assignee sebelumnya hilang pada permintaan berikutnya.
- Jika creator (member) mengosongkan dirinya sendiri sebagai assignee, dia tetap creator sehingga tetap dapat mengedit, meng-assign, dan menghapus task tersebut.
- Member pembuat task tetap dapat mengedit dan menghapus task miliknya meskipun task di-assign ke orang lain.
- Task di Trash tidak dapat diedit siapa pun sampai di-restore.
- Owner tidak dapat menghapus permanen task yang masih aktif; harus dihapus ke Trash terlebih dahulu.
- `created_by`, `workspace_id`, `created_at`, `deleted_at`, dan `deleted_by` tidak dapat diubah lewat update biasa. `deleted_at`/`deleted_by` hanya berubah lewat RPC delete/restore.
- Semua transisi status diizinkan; tidak ada batasan alur status di MVP.
- Drag & drop hanya mengubah status; tidak ada field urutan manual.

### 4.4 Trash

- Task terhapus hanya terlihat oleh owner. Member yang mengakses langsung task di Trash menerima respons "tidak ditemukan" (bukan detail task) agar tidak membocorkan keberadaan data.
- Hanya owner yang dapat restore dan hapus permanen.
- Restore mengembalikan task ke keadaan aktif; activity log sebelumnya tetap ada dan ditambah entri `restored`.
- Hapus permanen hanya berlaku untuk task yang sudah di Trash dan menghapus task beserta activity log-nya secara cascade.

### 4.5 Activity log

- Hanya dibuat oleh RPC mutasi; tidak ada insert/update/delete langsung dari client.
- Dapat dibaca semua member untuk task aktif; hanya owner untuk task di Trash.
- Tidak dapat diubah atau dihapus lewat aplikasi.

### 4.6 Profil dan data pribadi

- User hanya dapat mengubah `display_name` dan `locale` miliknya sendiri.
- Email berasal dari Supabase Auth dan tidak dapat diubah dari aplikasi pada MVP.
- Email member lain tidak boleh dikembalikan oleh RPC direktori member kepada non-owner.

## 5. Lapisan Penegakan

Prinsip: **defense in depth**, dengan database sebagai penentu akhir.

| Lapisan | Tanggung jawab |
|---|---|
| UI | Menyembunyikan/menonaktifkan aksi yang tidak diizinkan; menampilkan mode read-only; bukan pengganti otorisasi |
| Server Action / Route Handler | Memeriksa sesi (`auth.getUser()`), memvalidasi input dengan Zod, memanggil RPC; tidak mempercayai `workspace_id`, `role`, `created_by`, atau flag izin dari client |
| RPC database (`SECURITY DEFINER`) | Memeriksa `auth.uid()`, keanggotaan, predikat izin, keadaan baris, dan mengunci baris task (`FOR UPDATE`) sebelum mutasi; menulis activity log secara atomik |
| RLS & hak akses tabel | RLS aktif di semua tabel; `SELECT` dibatasi per workspace; `INSERT/UPDATE/DELETE` langsung pada tabel aplikasi dicabut dari `anon`/`authenticated` — mutasi hanya lewat RPC |
| Realtime | Channel/query mengikuti RLS `SELECT`; user yang kehilangan keanggotaan tidak lagi menerima perubahan |
| Test | Matriks test di Bagian 6 dijalankan otomatis sebelum rilis |

Aturan khusus fungsi database:

- Semua fungsi `SECURITY DEFINER` memakai `SET search_path = ''` dan nama objek terqualifikasi penuh.
- `EXECUTE` dicabut dari `PUBLIC`/`anon`, diberikan hanya ke `authenticated` untuk RPC yang memang untuk user login.
- Fungsi memvalidasi `auth.uid() IS NOT NULL` dan tidak menerima parameter identitas pemanggil dari client.
- Fungsi mutasi task mengunci baris task dengan `SELECT ... FOR UPDATE`, lalu memeriksa ulang predikat izin dan `deleted_at` sebelum menulis.
- Pesan error tidak membocorkan data workspace lain.

## 6. Test Case Wajib

Semua kasus harus diuji pada level database/RPC (bukan hanya UI). Format: **ID — skenario — hasil yang diharapkan**.

### Task dan assignee

- **PERM-01** Owner membuat task — sukses; `created_by = owner`; activity `task_created` tercatat.
- **PERM-02** Member membuat task — sukses; `created_by = member`.
- **PERM-03** Member creator mengedit task miliknya — sukses untuk title, description, status, priority, due_date; activity tercatat.
- **PERM-04** Member creator menghapus task miliknya — sukses; task menjadi soft-deleted (masuk Trash).
- **PERM-05** Member creator meng-assign task miliknya ke member lain — sukses; assignee baru bisa mengedit task.
- **PERM-06** Member assignee (bukan creator) mengedit title, description, status, priority, due_date — sukses; activity mencatat aktor assignee.
- **PERM-07** Member assignee mencoba menghapus task — ditolak; task tetap aktif.
- **PERM-08** Member assignee mencoba mengganti atau mengosongkan assignee — ditolak.
- **PERM-09** Member yang bukan creator/assignee mencoba mengedit, assign, atau menghapus — ditolak.
- **PERM-10** Assignee di-unassign lalu mencoba mengedit — ditolak.
- **PERM-11** Assignee di-assign ulang ke orang lain lalu mencoba mengedit — ditolak; assignee baru bisa mengedit.
- **PERM-12** Creator mengosongkan dirinya sebagai assignee — tetap bisa mengedit, assign, dan menghapus sebagai creator.
- **PERM-13** Owner mengedit, assign, dan menghapus task siapa pun — sukses.
- **PERM-14** Member creator meng-assign task ke user yang bukan member aktif workspace — ditolak.
- **PERM-15** Request update mencoba menyisipkan perubahan `created_by`, `workspace_id`, atau field terlarang — ditolak/diabaikan; nilai tidak berubah.
- **PERM-16** Member workspace A mencoba membaca atau memutasi task workspace B melalui ID — ditolak/tidak ditemukan.

### Trash dan owner

- **PERM-17** Owner menghapus task yang di-assign ke member — task masuk Trash; member tidak bisa melihat/mengeditnya lagi; owner bisa melihatnya di Trash.
- **PERM-18** Member (termasuk creator) mencoba melihat Trash, restore, atau hapus permanen — ditolak.
- **PERM-19** Owner me-restore task — task aktif kembali, terlihat semua member, activity `task_restored` tercatat.
- **PERM-20** Owner menghapus permanen task yang masih aktif — ditolak; harus lewat Trash.
- **PERM-21** Owner menghapus permanen task di Trash — task dan activity log-nya hilang.
- **PERM-22** Owner mencoba mengedit task di Trash — ditolak sampai di-restore.

### Keanggotaan

- **PERM-23** Owner menghapus member — keanggotaan hilang; task yang di-assign ke member itu menjadi Unassigned dan tercatat; task buatannya tetap ada.
- **PERM-24** Member yang dihapus mencoba membaca/memutasi data workspace — ditolak.
- **PERM-25** Akun yang dihapus keanggotaannya lalu diundang kembali dan menerima — menjadi member lagi dan kembali memiliki hak creator atas task lama yang `created_by`-nya dia.
- **PERM-26** Owner mencoba menghapus dirinya sendiri atau mengubah role owner — ditolak.
- **PERM-27** Non-owner mencoba invite, resend, revoke, remove member, atau rename workspace — ditolak.
- **PERM-28** Undangan pending tidak memberi akses baca apa pun sebelum diterima.

### Undangan dan autentikasi

- **PERM-29** Undangan diterima oleh akun dengan email sama — sukses; membership `member` dibuat; undangan `accepted`.
- **PERM-30** Undangan diterima oleh akun dengan email berbeda — ditolak.
- **PERM-31** Undangan kedaluwarsa, sudah dicabut, sudah dipakai, atau token tidak dikenal — ditolak.
- **PERM-32** Akun yang sudah tergabung di workspace lain mencoba menerima undangan — ditolak.
- **PERM-33** Undangan kedua untuk email yang sama saat undangan pertama masih pending — ditolak.
- **PERM-34** Resend merotasi token — token lama tidak berlaku, token baru berlaku sampai expiry baru.
- **PERM-35** Request tanpa sesi ke halaman/RPC aplikasi — ditolak/diarahkan ke login.

### Akses langsung dan integritas

- **PERM-36** `INSERT`, `UPDATE`, `DELETE` langsung ke tabel `tasks`, `task_activities`, `workspace_members`, `workspace_invitations`, `workspaces` sebagai `authenticated` — ditolak; mutasi hanya lewat RPC.
- **PERM-37** `UPDATE`/`DELETE` pada `task_activities` — ditolak.
- **PERM-38** Non-owner memanggil RPC daftar member — email member lain tidak dikembalikan (hanya nama dan role); owner menerima email.
- **PERM-39** Realtime: member yang sudah dihapus tidak menerima event task baru dari workspace tersebut.
- **PERM-40** Dua mutasi bersamaan pada task yang sama (mis. assignee diubah bersamaan dengan edit) — diproses berurutan; mutasi yang izinnya sudah tidak berlaku ditolak.

## 7. Checklist Review PR

Setiap PR yang menyentuh task, member, undangan, atau RLS wajib:

- [ ] Menambah/mengubah RPC atau policy beserta test case baru di dokumen ini dan test otomatis.
- [ ] Memastikan UI tidak menjadi satu-satunya penjaga izin.
- [ ] Memeriksa ulang `auth.uid()`, keanggotaan, dan `deleted_at` di dalam fungsi database.
- [ ] Tidak ada `service_role` key atau query bypass RLS di kode client.
- [ ] Activity log ditulis dalam transaksi yang sama dengan mutasi.
- [ ] Pesan error tidak membocorkan data workspace lain.
