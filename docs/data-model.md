# Data Model — Taskflow

| | |
|---|---|
| Versi | 1.0 |
| Database | PostgreSQL (Supabase) |
| Dokumen terkait | [PRD.md](./PRD.md) · [permissions.md](./permissions.md) · [architecture.md](./architecture.md) |

Dokumen ini mendefinisikan skema logis, constraint, index, RLS, dan RPC. Implementasi SQL ada di `supabase/migrations/` dan harus konsisten dengan dokumen ini.

## 1. Prinsip

- Semua tabel aplikasi berada di schema `public`; data auth dikelola Supabase di schema `auth`.
- ID memakai `uuid` (`gen_random_uuid()`), kecuali ID activity memakai `bigint identity`.
- Waktu memakai `timestamptz` (UTC). `due_date` memakai `date` tanpa jam.
- Mutasi hanya lewat RPC `SECURITY DEFINER`; client tidak diberi hak `INSERT/UPDATE/DELETE` langsung pada tabel aplikasi.
- RLS aktif di semua tabel aplikasi. Hak `SELECT` mengikuti aturan di [permissions.md](./permissions.md).
- Satu akun = satu workspace pada MVP (unique index pada `workspace_members.user_id`).
- Activity log bersifat append-only.

## 2. ERD

```mermaid
erDiagram
    PROFILES ||--o{ WORKSPACE_MEMBERS : "bergabung"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "memiliki"
    WORKSPACES ||--o{ WORKSPACE_INVITATIONS : "mengirim"
    WORKSPACES ||--o{ TASKS : "berisi"
    PROFILES ||--o{ TASKS : "membuat"
    PROFILES |o--o{ TASKS : "di-assign"
    TASKS ||--o{ TASK_ACTIVITIES : "mencatat"
    PROFILES ||--o{ TASK_ACTIVITIES : "aktor"
    PROFILES ||--o{ WORKSPACE_INVITATIONS : "mengundang"
```

## 3. Enum

```sql
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'done');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE task_activity_action AS ENUM (
  'task_created', 'task_updated', 'status_changed',
  'assignee_changed', 'task_deleted', 'task_restored'
);
```

Role dan status undangan memakai `text` + `CHECK` agar mudah diperluas.

## 4. Tabel

### 4.1 `profiles`

Profil publik user. **Tidak menyimpan email**; email tetap di `auth.users`.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | `uuid` | PK, FK `auth.users(id)` ON DELETE CASCADE |
| `display_name` | `text` | NOT NULL, `char_length(btrim(display_name)) BETWEEN 1 AND 80` |
| `locale` | `text` | NOT NULL DEFAULT `'en'`, CHECK IN (`'en'`, `'id'`) |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

- Trigger `AFTER INSERT ON auth.users` membuat profil otomatis: `display_name` dari metadata pendaftaran atau bagian lokal email (maks. 80 karakter), `locale = 'en'`.
- Profil hanya diubah lewat RPC `update_my_profile`.

### 4.2 `workspaces`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `name` | `text` | NOT NULL, `char_length(btrim(name)) BETWEEN 1 AND 80` |
| `created_by` | `uuid` | NOT NULL, FK `profiles(id)` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

- Dibuat atomik bersama membership owner lewat `create_workspace`.
- Tidak ada delete workspace di MVP.

### 4.3 `workspace_members`

| Kolom | Tipe | Aturan |
|---|---|---|
| `workspace_id` | `uuid` | NOT NULL, FK `workspaces(id)` ON DELETE CASCADE |
| `user_id` | `uuid` | NOT NULL, FK `profiles(id)` ON DELETE CASCADE |
| `role` | `text` | NOT NULL, CHECK IN (`'owner'`, `'member'`) |
| `invited_by` | `uuid` | NULL, FK `profiles(id)` |
| `joined_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Constraint dan index:

- `PRIMARY KEY (workspace_id, user_id)`.
- `UNIQUE (user_id)` — **MVP: satu akun satu workspace**. Index ini dihapus di Fase 2 saat multi-workspace ditambahkan.
- `UNIQUE INDEX ... ON workspace_members (workspace_id) WHERE role = 'owner'` — tepat satu owner per workspace.
- Index `(workspace_id)` untuk daftar member.

Catatan penghapusan: FK assignee di `tasks` bersifat `ON DELETE RESTRICT`, sehingga RPC `remove_workspace_member` wajib meng-unassign **semua** task yang di-assign ke target (aktif maupun di Trash) sebelum menghapus baris membership. Task di Trash tetap mendapat activity `assignee_changed` agar riwayatnya utuh saat di-restore.

### 4.4 `workspace_invitations`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `workspace_id` | `uuid` | NOT NULL, FK `workspaces(id)` ON DELETE CASCADE |
| `email` | `text` | NOT NULL, sudah lowercase, panjang 3–254, mengandung `@` |
| `role` | `text` | NOT NULL DEFAULT `'member'`, CHECK (`role = 'member'`) |
| `token_hash` | `text` | NOT NULL UNIQUE, CHECK hex 64 karakter (`^[0-9a-f]{64}$`) |
| `status` | `text` | NOT NULL DEFAULT `'pending'`, CHECK IN (`'pending'`, `'accepted'`, `'revoked'`, `'expired'`) |
| `invited_by` | `uuid` | NOT NULL, FK `profiles(id)` |
| `accepted_by` | `uuid` | NULL, FK `profiles(id)` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `expires_at` | `timestamptz` | NOT NULL, `expires_at > created_at` |
| `accepted_at` | `timestamptz` | NULL |
| `revoked_at` | `timestamptz` | NULL |

CHECK konsistensi status:

- `(status = 'accepted') = (accepted_at IS NOT NULL)` dan `(accepted_by IS NOT NULL) = (accepted_at IS NOT NULL)`.
- `(status = 'revoked') = (revoked_at IS NOT NULL)`.
- `status IN ('pending','expired')` → `accepted_at IS NULL AND revoked_at IS NULL`.

Index:

- `UNIQUE (workspace_id, email) WHERE status = 'pending'` — satu undangan pending per email per workspace.
- Index `(email)` untuk pencarian undangan.
- `expired` di-set oleh RPC saat undangan pending melewati `expires_at` (tidak perlu cron di MVP).

Token mentah: 32 byte acak (base64url) dibuat di server action; hanya hash SHA-256 yang masuk database. Token mentah tidak pernah dikembalikan oleh query database setelah email dikirim.

### 4.5 `tasks`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | `uuid` | PK DEFAULT `gen_random_uuid()` |
| `workspace_id` | `uuid` | NOT NULL, FK `workspaces(id)` ON DELETE CASCADE |
| `title` | `text` | NOT NULL, `char_length(btrim(title)) BETWEEN 1 AND 120` |
| `description` | `text` | NOT NULL DEFAULT `''`, `char_length(description) <= 5000` |
| `status` | `task_status` | NOT NULL DEFAULT `'todo'` |
| `priority` | `task_priority` | NOT NULL DEFAULT `'medium'` |
| `assignee_id` | `uuid` | NULL |
| `due_date` | `date` | NULL |
| `created_by` | `uuid` | NOT NULL, FK `profiles(id)` |
| `updated_by` | `uuid` | NULL, FK `profiles(id)` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `deleted_at` | `timestamptz` | NULL |
| `deleted_by` | `uuid` | NULL, FK `profiles(id)` |

Constraint:

- `FOREIGN KEY (workspace_id, assignee_id) REFERENCES workspace_members (workspace_id, user_id) ON DELETE RESTRICT` — assignee wajib member workspace yang sama. Jika `assignee_id IS NULL`, FK lolos (MATCH SIMPLE).
- `CHECK ((deleted_at IS NULL) = (deleted_by IS NULL))`.
- Tidak ada kolom urutan manual (`position`); urutan board/list dihitung dari aturan di PRD.

Index:

```sql
CREATE INDEX tasks_workspace_active_idx ON tasks (workspace_id, updated_at DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX tasks_workspace_status_due_idx ON tasks (workspace_id, status, due_date)
  WHERE deleted_at IS NULL;
CREATE INDEX tasks_workspace_creator_idx ON tasks (workspace_id, created_by)
  WHERE deleted_at IS NULL;
CREATE INDEX tasks_assignee_idx ON tasks (workspace_id, assignee_id);
CREATE INDEX tasks_workspace_trash_idx ON tasks (workspace_id, deleted_at DESC)
  WHERE deleted_at IS NOT NULL;
```

- `tasks_assignee_idx` sengaja tidak parsial agar pemeriksaan FK saat penghapusan member tetap ter-index, termasuk untuk task di Trash.
- Pencarian MVP memakai `ILIKE` dengan filter `workspace_id`; index trigram (`pg_trgm`) ditambahkan hanya jika hasil profiling menunjukkan kebutuhan.

### 4.6 `task_activities`

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | `bigint` | PK GENERATED ALWAYS AS IDENTITY |
| `workspace_id` | `uuid` | NOT NULL, FK `workspaces(id)` ON DELETE CASCADE |
| `task_id` | `uuid` | NOT NULL, FK `tasks(id)` ON DELETE CASCADE |
| `actor_id` | `uuid` | NOT NULL, FK `profiles(id)` |
| `action` | `task_activity_action` | NOT NULL |
| `metadata` | `jsonb` | NOT NULL DEFAULT `'{}'`, CHECK `jsonb_typeof(metadata) = 'object'` |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

Index: `(task_id, created_at DESC, id DESC)` dan `(workspace_id, created_at DESC)`.

Bentuk `metadata` per aksi:

| Action | Metadata |
|---|---|
| `task_created` | `{ "title": "<judul>" }` |
| `task_updated` | `{ "changes": { "<field>": { "from": ..., "to": ... } } }` untuk `title`, `priority`, `due_date`; untuk `description` cukup `{ "changed": true }` |
| `status_changed` | `{ "from": "todo", "to": "in_progress" }` |
| `assignee_changed` | `{ "from_user_id": "<uuid|null>", "to_user_id": "<uuid|null>" }` |
| `task_deleted` | `{}` |
| `task_restored` | `{}` |

- Satu pemanggilan `update_task` dapat menghasilkan beberapa baris activity (mis. `task_updated` + `status_changed` + `assignee_changed`) dalam transaksi yang sama.
- Jika update tidak mengubah nilai apa pun, tidak ada activity yang ditulis.
- Metadata dibentuk server/database, bukan dari payload mentah client.
- Activity tidak dapat diubah atau dihapus; penghapusan permanen task menghapus activity lewat cascade.

## 5. RLS dan Hak Akses Tabel

Semua tabel: RLS aktif. `INSERT`, `UPDATE`, `DELETE` dicabut dari `anon` dan `authenticated`; hanya `SELECT` yang diberikan (dengan RLS) pada tabel yang boleh dibaca langsung.

| Tabel | Policy `SELECT` | Akses langsung lain |
|---|---|---|
| `profiles` | Diri sendiri atau berbagi workspace dengan pemanggil | Tidak ada; update via RPC |
| `workspaces` | Member workspace tersebut | Tidak ada |
| `workspace_members` | Member workspace yang sama | Tidak ada |
| `workspace_invitations` | Tidak ada policy | Tidak ada; semua lewat RPC owner |
| `tasks` | Owner workspace (aktif + Trash) **atau** member workspace dan `deleted_at IS NULL` | Tidak ada |
| `task_activities` | Task aktif dan pemanggil member workspace, **atau** pemanggil owner workspace (termasuk task di Trash) | Tidak ada |

Helper RLS `is_workspace_member(uuid)` dan `is_workspace_owner(uuid)` dibuat `SECURITY DEFINER`, `STABLE`, `SET search_path = ''`, untuk menghindari rekursi policy pada `workspace_members`.

Realtime: publikasi `supabase_realtime` untuk `tasks` (dan opsional `task_activities`). Event mengikuti policy `SELECT` di atas.

## 6. Katalog RPC

Semua RPC: `SECURITY DEFINER`, `SET search_path = ''`, `EXECUTE` dicabut dari `PUBLIC`/`anon` lalu diberikan ke `authenticated`, kecuali `get_invitation_preview` yang juga boleh dipanggil `anon`. Semua RPC memvalidasi `auth.uid()` (kecuali preview undangan). RPC mutasi task mengunci baris task (`FOR UPDATE`) sebelum memeriksa izin dan menulis.

| RPC | Pemanggil | Validasi utama | Efek |
|---|---|---|---|
| `create_workspace(p_name text)` | authenticated | Belum punya membership; nama valid | Insert workspace + membership owner |
| `update_workspace(p_workspace_id uuid, p_name text)` | owner | `can_rename_workspace` | Update nama workspace |
| `get_workspace_members(p_workspace_id uuid)` | member | Keanggotaan aktif | Daftar `user_id`, `display_name`, `role`, `joined_at`; `email` hanya terisi untuk owner atau diri sendiri |
| `create_invitation(p_workspace_id uuid, p_email text, p_token_hash text, p_expires_at timestamptz)` | owner | Email valid & lowercase; belum member; tidak ada pending lain; tandai pending kedaluwarsa sebagai `expired` | Insert undangan `pending`; return id |
| `rotate_invitation_token(p_invitation_id uuid, p_token_hash text, p_expires_at timestamptz)` | owner | Undangan `pending` atau `expired`; token baru | Ganti hash + expiry, status kembali `pending` |
| `revoke_invitation(p_invitation_id uuid)` | owner | Undangan `pending` | Status `revoked`, `revoked_at = now()` |
| `list_workspace_invitations(p_workspace_id uuid)` | owner | — | Daftar undangan tanpa `token_hash`; status efektif `expired` bila lewat waktu |
| `get_invitation_preview(p_token text)` | anon/authenticated | Hash token ada | Info aman: nama workspace, email diundang, nama pengundang, status, `expires_at`; tidak pernah `token_hash` |
| `accept_invitation(p_token text)` | authenticated | Hash cocok, `pending`, belum kedaluwarsa, email JWT = email undangan, akun belum punya workspace | Insert membership `member`; undangan `accepted` + `accepted_by`/`accepted_at`; return `workspace_id` |
| `remove_workspace_member(p_workspace_id uuid, p_user_id uuid)` | owner | Target member aktif, bukan owner, bukan diri sendiri | Unassign semua task target (aktif + Trash) + activity `assignee_changed`; hapus membership |
| `create_task(...)` | member | Keanggotaan aktif; input valid; assignee member aktif workspace | Insert task (`created_by = uid`, `updated_by = uid`); activity `task_created` (+ `assignee_changed` bila langsung di-assign) |
| `update_task(p_task_id uuid, p_patch jsonb)` | owner/creator/assignee | Task aktif; lock baris; key yang diizinkan; assignee hanya bila owner/creator; assignee member aktif | Update field berubah + `updated_by`/`updated_at`; activity sesuai perubahan |
| `delete_task(p_task_id uuid)` | owner/creator | Task aktif; lock baris | Set `deleted_at`, `deleted_by`; activity `task_deleted` |
| `restore_task(p_task_id uuid)` | owner | Task terhapus; lock baris | Set `deleted_at = NULL`, `deleted_by = NULL`; activity `task_restored` |
| `permanently_delete_task(p_task_id uuid)` | owner | Task terhapus; lock baris | Hapus task permanen (activity cascade) |
| `list_task_activities(p_task_id uuid, p_before_id bigint, p_limit int)` | member (task aktif) / owner (Trash) | `can_view_activity`; limit 1–30 | Activity terbaru lebih dulu, cursor `before_id` |
| `update_my_profile(p_display_name text, p_locale text)` | authenticated | Nama 1–80; locale `en`/`id` | Update profil sendiri |

Aturan `p_patch` pada `update_task`:

- Key yang diizinkan: `title`, `description`, `status`, `priority`, `due_date`, `assignee_id`. Key lain ditolak.
- Key yang tidak hadir berarti tidak diubah. `due_date: null` dan `assignee_id: null` berarti mengosongkan.
- `assignee_id` hanya boleh ada dalam patch jika `can_set_assignee(task)`; jika tidak, seluruh panggilan ditolak.
- Nilai dinormalisasi di RPC: `title` di-trim, `description` disimpan apa adanya (maks. 5000), email undangan di-lowercase.
- RPC mengembalikan baris task terbaru; error dikembalikan dengan kode stabil (mis. `FORBIDDEN`, `NOT_FOUND`, `INVALID_INPUT`, `TASK_NOT_ACTIVE`) yang dipetakan ke pesan i18n.

## 7. Alur Data Penting

### 7.1 Membuat task dengan assignee

1. `create_task` memvalidasi member aktif dan assignee (bila ada) adalah member aktif workspace.
2. Insert task dengan `created_by = auth.uid()`, `updated_by = auth.uid()`.
3. Insert activity `task_created`; jika assignee diisi, insert `assignee_changed` dengan `from_user_id = null`.
4. Semua dalam satu transaksi.

### 7.2 Mengedit task

1. `SELECT ... FOR UPDATE` task; jika tidak ada atau `deleted_at IS NOT NULL` → error.
2. Evaluasi `can_edit_task`; jika patch berisi `assignee_id`, evaluasi juga `can_set_assignee`.
3. Hitung diff field; tolak jika tidak ada perubahan valid.
4. Update task + `updated_by` + `updated_at = now()`.
5. Insert activity: `task_updated` untuk field konten, `status_changed`, `assignee_changed` sesuai perubahan.

### 7.3 Menghapus member

1. Owner memanggil `remove_workspace_member`.
2. Validasi target member aktif dan bukan owner.
3. Untuk setiap task dengan `assignee_id = target` — baik yang aktif maupun yang sudah di Trash — set `assignee_id = NULL`, `updated_by = owner`, `updated_at = now()`, dan insert activity `assignee_changed` (`from_user_id = target`, `to_user_id = null`).
4. Hapus baris `workspace_members` target. Task dengan `created_by = target` tidak diubah.
5. Jika target diundang kembali dan menerima, membership baru dibuat; hak creator berlaku lagi berdasarkan `created_by`.

### 7.4 Undangan

1. Owner memanggil `create_invitation` dengan hash token dan expiry (server action yang membuat token mentah).
2. Server action mengirim email berisi tautan `/invite/<token>`; bila pengiriman gagal, server action memanggil `revoke_invitation` dan mengembalikan error ke owner.
3. Invitee membuka tautan → `get_invitation_preview`; lalu login/daftar → `accept_invitation`.
4. `accept_invitation` memverifikasi hash, status, expiry, email JWT, dan belum punya workspace; lalu membuat membership dan menandai undangan diterima.

## 8. Retensi dan Integritas Data

- Task di Trash disimpan tanpa batas waktu pada MVP; hanya owner yang dapat menghapus permanen.
- Hapus permanen menghapus `tasks` dan `task_activities` terkait; tidak ada soft delete untuk activity.
- Akun pengguna dan penghapusan workspace tidak tersedia di MVP. Jika fitur itu ditambahkan, FK `created_by`, `actor_id`, dan `invited_by` perlu ditinjau ulang.
- Backfill/seed data development tidak boleh dijalankan di production; script seed dipisah dari migrasi.

## 9. Hal yang Perlu Diverifikasi Saat Implementasi

- Perilaku Realtime Postgres Changes terhadap RLS dan filter `workspace_id` pada project Supabase yang dipakai (Stage 7).
- Dukungan `@supabase/ssr` dan pola refresh cookie terbaru — **terverifikasi Tahap 3** (`@supabase/ssr` 0.12.x, cookie HttpOnly via `proxy.ts` + `auth.getUser()`).
- Kebutuhan index trigram setelah data uji mencapai skala target (Stage 8–9).

### Catatan implementasi Tahap 3 (23 Des 2026)

- Migrasi: `supabase/migrations/20261223000001_identity_workspace_foundation.sql` — tabel `profiles`, `workspaces`, `workspace_members`, helper RLS `is_workspace_member`, `is_workspace_owner`, `shares_workspace_with`, trigger `handle_new_user`, RPC `create_workspace`, `update_workspace`, `update_my_profile`. Tabel `workspace_invitations` (Tahap 4), `tasks`/`task_activities` (Tahap 5) menyusul sesuai dokumen ini.
- Verifikasi otomatis: `npm run db:check` — 22 cek (anon tanpa akses, isolasi antar-workspace, owner-only rename, `ALREADY_IN_WORKSPACE`, `INVALID_INPUT`, larangan DML langsung, update profil via RPC) semuanya lulus.
- Nama key klien: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key `sb_publishable_…`), lihat ADR di `architecture.md`.

### Catatan implementasi Tahap 4 (23 Des 2026)

- Migrasi: `20261223010000_invitations_members.sql` (tabel `workspace_invitations` + RPC `create_invitation`, `rotate_invitation_token`, `revoke_invitation`, `list_workspace_invitations`, `get_invitation_preview`, `accept_invitation`, `get_workspace_members`, `remove_workspace_member`) dan `20261223010001_invitation_function_fixes.sql` (perbaikan dari `db:check`: cast `auth.users.email::text` di `get_workspace_members`; `accept_invitation` tidak lagi menulis UPDATE yang ter-rollback saat melempar `EXPIRED`; `revoke_invitation` menolak undangan pending yang sudah lewat `expires_at`).
- `workspace_invitations`: RLS aktif **tanpa policy** dan tanpa grant ke `anon`/`authenticated`; hanya bisa diakses lewat RPC. `get_invitation_preview` adalah satu-satunya RPC yang boleh dipanggil `anon`. Token mentah tidak pernah disimpan; hanya hash SHA-256 hex.
- `list_workspace_invitations` mengembalikan undangan `pending`/`expired` (status efektif `expired` bila lewat waktu) tanpa `token_hash`; undangan `accepted`/`revoked` tidak ditampilkan lagi.
- `remove_workspace_member`: pada Tahap 4 hanya memvalidasi owner, target member (bukan owner/diri sendiri) lalu menghapus membership. **Unassign tugas (aktif + Trash) + activity `assignee_changed` ditambahkan di Tahap 5** saat `tasks` ada (lihat ADR-14).
- Catatan FK: `workspace_invitations.invited_by`/`accepted_by` mereferensikan `profiles(id)` tanpa aksi hapus; penghapusan akun user yang punya riwayat undangan akan tertahan FK. Akun memang tidak dapat dihapus di MVP (bagian 8).
- Verifikasi otomatis: `scripts/db-check-members.mjs` — 45 cek (owner-only create/rotate/revoke/list, validasi email/expiry/hash, preview anon tanpa hash, direktori anggota dengan email hanya untuk owner/diri sendiri, `EMAIL_MISMATCH`, `ALREADY_MEMBER`, `ALREADY_PENDING`, token lama mati setelah rotasi, undangan kedaluwarsa/dicabut tidak bisa diterima, `ALREADY_ACCEPTED`, `ALREADY_IN_WORKSPACE`, larangan hapus member oleh non-owner, anggota terhapus langsung kehilangan akses baca/RPC) semuanya lulus.

### Catatan implementasi Tahap 5 (23 Des 2026)

- Migrasi: `20261223020000_tasks_activity.sql` — enum `task_status`, `task_priority`, `task_activity_action`; tabel `tasks` + `task_activities` sesuai §4.5–4.6 (termasuk FK komposit `(workspace_id, assignee_id) → workspace_members` `ON DELETE RESTRICT`, index aktif/status-due/creator/assignee/trash, activity index); RLS `SELECT` (tasks: owner aktif + Trash, member hanya `deleted_at IS NULL`; task_activities: owner semua, member hanya activity task aktif); `SELECT` saja untuk `authenticated`, `service_role` semua; RPC `create_task`, `update_task`, `delete_task`, `restore_task`, `permanently_delete_task`, `list_task_activities`, dan `remove_workspace_member` versi Tahap 5.
- Migrasi perbaikan: `20261223020001_task_function_fixes.sql` — `create or replace function public.update_task`. Bug yang ditemukan `db:check`: `v_task.assignee_id = v_uid` bernilai `NULL` saat task belum punya assignee sehingga cabang `FORBIDDEN` terlewati (three-valued logic) dan member lain bisa mengedit task tanpa assignee; diganti `is not distinct from` (`v_uid` sudah dijamin tidak null).
- Kode error task untuk non-owner yang menyentuh task di Trash: `update_task`, `delete_task`, `restore_task`, `permanently_delete_task`, `list_task_activities` mengembalikan `NOT_FOUND` (bukan `FORBIDDEN`/`TASK_NOT_ACTIVE`) agar keberadaan task di Trash tidak bocor; owner mendapat `TASK_NOT_ACTIVE` saat mengedit/menghapus task di Trash dan `TASK_NOT_DELETED` saat restore/hapus permanen task aktif.
- `update_task`: key di luar allowlist (`title`, `description`, `status`, `priority`, `due_date`, `assignee_id`) ditolak `INVALID_INPUT`; `assignee_id` di patch hanya untuk owner/creator (seluruh panggilan ditolak `FORBIDDEN` bila tidak); diff dihitung terhadap baris terkunci; update tanpa perubahan tidak menulis activity; satu panggilan bisa menulis `task_updated` + `status_changed` + `assignee_changed` dalam transaksi yang sama.
- `remove_workspace_member` sekarang meng-unassign semua task target (aktif + Trash), menulis `assignee_changed` (`from_user_id = target`, `to_user_id = null`) atas nama owner, lalu menghapus membership; `created_by` task tidak diubah (ADR-14 selesai).
- `list_task_activities`: hasil terbaru lebih dulu (`id desc`), cursor `p_before_id`, limit 1–30 (`INVALID_INPUT` di luar itu), `actor_name` di-join dari `profiles`; task tak dikenal → `NOT_FOUND`.
- Realtime: publikasi `supabase_realtime` untuk `tasks` belum ditambahkan (dijadwalkan Tahap 7 sesuai roadmap).
- Verifikasi otomatis: `scripts/db-check-tasks.mjs` — 97 cek (PERM-01..27 untuk task/Trash/keanggotaan, PERM-36..37 DML langsung ditolak, PERM-40 lock dua mutasi bersamaan; cakupan: create/validasi, edit creator/assignee/owner, assignee terkunci, unassign/reassign, isolasi lintas workspace, RLS task + activity, soft delete/restore/hapus permanen + cascade activity, pagination/limit/visibilitas activity, unassign saat member dikeluarkan untuk task aktif & Trash, anggota kembali via undangan memulihkan hak creator, anon ditolak) semuanya lulus. Total `npm run db:check` = 22 + 45 + 97 = 164 cek.

### Catatan implementasi Tahap 6 (23 Des 2026)

- **Tidak ada migrasi database baru.** Board/list/filter/pencarian/sort membaca `tasks` langsung lewat RLS `SELECT` (lihat ADR-18 di `architecture.md`), quick counts memakai query `head: true, count: "exact"`, dan drag & drop status memakai RPC `update_task(p_patch: {"status": ...})` yang sudah ada (validasi owner/creator/assignee + activity `status_changed` tetap di database).
- `Overdue` = `due_date < today` dan `status <> 'done'`; `Due today` = `due_date = today` dan `status <> 'done'` (PRD VIEW-04). `today` berasal dari tanggal lokal browser (cookie `tf_today` yang disinkronkan `TodaySync`); tanpa cookie dipakai tanggal UTC.
- Pencarian memakai `ILIKE` pada `title`/`description` (case-insensitive) dengan pola di-quote (`"*q*"`) agar aman terhadap grammar `or` PostgREST; wildcard `*`/`%`/`_` dari pengguna tetap berperilaku wildcard.
- Load more: `page` menaikkan batas baris per kolom (board) / list menjadi `50 × page`; `count` dari PostgREST tetap total baris yang cocok filter.
- Realtime (publikasi `supabase_realtime` untuk `tasks`, VIEW-06) tetap dijadwalkan Tahap 7; halaman Trash/restore/hapus permanen UI juga Tahap 7.

### Catatan implementasi Tahap 7 (23 Des 2026)

- Migrasi `20261223030000_realtime_tasks.sql` (setelah konfirmasi user): `alter table public.tasks replica identity full` dan `alter publication supabase_realtime add table public.tasks` (dijaga `if exists`/`not exists` agar idempoten). Tidak ada tabel/RPC baru; RLS `SELECT` yang ada menjadi penyaring event realtime.
- Halaman `/trash` memakai query `SELECT` langsung (owner-only, RLS `tasks_select_visible` mengizinkan owner melihat task terhapus; member di-redirect di server & tetap tidak bisa membaca/memanggil RPC restore/hapus permanen). Urutan `deleted_at desc`, limit `50 × page` + Load more; `count` total task terhapus.
- Restore/hapus permanen: server action `restoreTaskAction`/`permanentlyDeleteTaskAction` → RPC `restore_task`/`permanently_delete_task` (validasi owner + keadaan baris + activity `task_restored` / cascade). Tidak ada perubahan skema pada tabel activity (hapus permanen sudah cascade dari Tahap 5).
- Realtime lihat ADR-21 & `architecture.md` §7.3; `scripts/db-check-realtime.mjs` = 7 cek (INSERT/UPDATE antar sesi, RLS Trash/non-member, PERM-39 anggota dikeluarkan). Total `npm run db:check` = 22 + 45 + 97 + 7 = 171 cek.

### Catatan implementasi Tahap 8 (23 Des 2026)

- **Tidak ada migrasi database baru.** Skema, RLS, dan RPC tetap seperti Tahap 7.
- Preferensi bahasa: `profiles.locale` (kolom yang sudah ada) disinkronkan saat switcher digunakan dan saat login (server action membaca `profiles.locale`, menulis cookie `NEXT_LOCALE`, lalu redirect ke `/{profileLocale}/board` bila tidak ada deep link). `/` → cookie atau `en` lewat `proxy.ts`.
- Service worker `taskflow-shell-v2`: precache halaman offline + aset yang direferensikan; navigasi tidak di-cache (tidak ada HTML task di Cache Storage); fallback offline per locale.
- Verifikasi: `npm run check` 32 unit test (termasuk `tests/sw.test.ts` 4 test), `npm run build` lulus, `npm run db:check` 171 cek lulus; audit browser: tidak ada teks Inggris bocor di 7 halaman `/id/*` + 4 dialog + auth pages, audit aksesibilitas otomatis (nama aksesibel, label, heading, id unik, landmark, kontras) bersih di semua halaman & overlay, fokus trap/restore terverifikasi, matriks overflow 9 rute × 4 breakpoint (390/820/1024/1440) tanpa overflow, SW aktif + offline fallback EN/ID terverifikasi di build produksi.

### Catatan implementasi Tahap 9 (23 Des 2026)

- **Tidak ada migrasi database baru** (skema tetap 6 migrasi Tahap 3–7).
- **Testing:** unit test Vitest menjadi 45 test (8 file: tambah `next-path`, `secrets`, `hardening`, `sw`); `db-check-members.mjs` ditambah 2 cek PERM-28 → total `db:check` = 22 + 47 + 97 + 7 = 173 cek; Playwright E2E 10 test (5 spec) terhadap dev server; `perf-check.mjs` pada 2.000 task (median 279–412 ms per jalur, pagination ok). Matriks PERM-01..40 & detail ada di `docs/testing.md`.
- **Hardening:** `resolveOrigin` (`NEXT_PUBLIC_APP_URL` prioritas), cookie `Secure` production, normalisasi locale di guard, allow-list OTP type, resend undangan memakai email DB, sanitasi nama & subjek email, header COOP/X-DNS-Prefetch-Control + CSP/HSTS production (lihat `architecture.md` §10, ADR-25).
- **Dokumen baru:** `docs/testing.md`, `docs/deployment.md`, `docs/uat-checklist.md`.
- **Belum:** Supabase production, Vercel production, Resend/SMTP + email nyata, GitHub remote/CI, UAT pengguna, perangkat fisik PWA/screen reader — semuanya butuh kredensial/akses pemilik; langkah ada di `docs/deployment.md`.
