# Security Specification — e-TPQ HNI (Firestore Rules TDD)

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unmapped path denies read and write (`allow read, write: if false`).
2. **RBAC Role Isolation**: Exactly two authenticated roles exist in `/users/{uid}`: `ustadz` and `orang_tua`. Users cannot self-assign `ustadz` unless their verified email is the bootstrapped TPQ admin (`bintoeng05@gmail.com`), and users cannot change their own `role` field after creation.
3. **Multi-Majelis Isolation**: Every `ustadz` can only read/write documents belonging to their own `majelis_id`.
4. **Family (Wali) Privacy Isolation**: Every `orang_tua` can only read `santri`, `setoran_iqra`, `progres_materi`, and `rekap_bulanan` documents where `resource.data.wali_uid == request.auth.uid`, and can only read `jadwal_sesi` / `majelis` / `katalog_materi` where `resource.data.majelis_id in me().majelis_anak_ids`.
5. **Non-Punitive Domain Integrity**: `status_non_punitif` is strictly restricted to `['Mulai Dikenalkan', 'Sedang Dimantapkan', 'Lancar & Lanjut']`. `presensi_5` is strictly restricted to `['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa']`.
6. **Temporal Integrity**: All `updated_at`, `created_at`, and `server_ts` timestamps must equal `request.time`. Operational dates strictly match `YYYY-MM-DD` (WITA).
7. **Deterministic ID & Size Bounds**: Every path variable passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string and array enforces explicit `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Assigned Ustadz Privilege Escalation**: `orang_tua` creates `/users/{uid}` with `{ role: "ustadz" }` using an unverified or non-admin email → `PERMISSION_DENIED`.
2. **Role Mutation on Update**: Authenticated user updates `/users/{uid}` changing `role` from `"orang_tua"` to `"ustadz"` → `PERMISSION_DENIED`.
3. **Cross-Family Santri Read**: `orang_tua` A attempts `get` on `/santri/{id}` where `wali_uid == wali_B` → `PERMISSION_DENIED`.
4. **Blanket Santri List Scraping**: `orang_tua` executes unrestricted `list` on `/santri` without `where('wali_uid', '==', uid)` → `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: `ustadz` creates `/setoran_iqra/{docId}` with an extra field `{ isVerified: true }` → `PERMISSION_DENIED`.
6. **Punitive Status Value Poisoning**: `ustadz` updates `/setoran_iqra/{docId}` setting `status_non_punitif: "Gagal"` → `PERMISSION_DENIED`.
7. **Cross-Majelis Write**: `ustadz` of `majelis-a` writes `/santri/{id}` with `majelis_id: "majelis-b"` → `PERMISSION_DENIED`.
8. **Parent Write Attempt**: `orang_tua` attempts to create or update `/setoran_iqra/{docId}` → `PERMISSION_DENIED`.
9. **Spoofed Client Timestamp**: `ustadz` writes `/setoran_iqra/{docId}` with `server_ts: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
10. **ID Poisoning (>128 chars or special chars)**: Writing `/santri/bad$id!...` or 200-char ID → `PERMISSION_DENIED`.
11. **Oversized Note Denial-of-Wallet**: Writing `/setoran_iqra/{docId}` with a 10,000-character `catatan` → `PERMISSION_DENIED`.
12. **PII Leak on `/users/{otherUid}`**: User A attempts to read User B's `/users/{otherUid}` document containing `no_wa` → `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist
- Identity spoofing blocked via `request.auth.uid` and `me().majelis_id` lookups.
- All `allow update` blocks begin with `isValid[Entity](incoming())` and use `affectedKeys().hasOnly(...)`.
- Zero blanket `allow read: if isSignedIn();` rules.
- All `allow list` rules explicitly constrain `resource.data`.
- `request.auth.token.email_verified == true` enforced on email bootstrap and writes.
