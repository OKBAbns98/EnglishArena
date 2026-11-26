# English Arena Security Specification

## 1. Data Invariants

1. **Ownership & Identity Integrity**: Every `/users/{userId}` document must have `uid == request.auth.uid == userId`, and the caller must have a verified email (`request.auth.token.email_verified == true`) for all writes.
2. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}/private/info` and are readable and writable only by the verified owner (`request.auth.uid == userId`) whose parent `/users/{userId}` profile exists.
3. **Immutable Audit Fields & Server Time**: `uid` and `createdAt` cannot be modified after creation. `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
4. **Volumetric & Type Bounds**: Strings, arrays (`knownVocab` max 50 items), numbers (IELTS bands 0–9, target band 4–9), and IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars) are strictly constrained to prevent malformed or oversized payloads.
5. **No Shadow Fields or Client Role Elevation**: Strict `hasAll` / `hasOnly` on create and `affectedKeys().hasOnly(...)` on update block arbitrary extra keys (such as `plan: "pro"`, `isAdmin: true`, or `credits: 999`).
6. **Master Gate & Query Isolation**: Subcollection `/users/{userId}/evaluations/{evalId}` requires parent `/users/{userId}` ownership on write and restricts `list` queries via `resource.data.uid == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoof on Create**: Authenticated as `userA`, attempt creating `/users/userB` with `{ uid: "userB", ... }` -> **Expected: PERMISSION_DENIED**.
2. **UID Field Mismatch**: Authenticated as `userA`, attempt creating `/users/userA` with `{ uid: "userB", ... }` -> **Expected: PERMISSION_DENIED**.
3. **Unverified Email Write**: Authenticated with `email_verified: false`, attempt creating `/users/userA` -> **Expected: PERMISSION_DENIED**.
4. **Shadow Field / Privilege Escalation**: Authenticated as `userA`, attempt creating `/users/userA` with extra field `{ ..., plan: "pro", isAdmin: true }` -> **Expected: PERMISSION_DENIED**.
5. **Ghost Field on Update**: Authenticated as `userA`, attempt updating `/users/userA` adding `{ isPro: true }` -> **Expected: PERMISSION_DENIED**.
6. **Client Timestamp Forgery**: Authenticated as `userA`, attempt creating `/users/userA` with `createdAt: new Date("2020-01-01")` instead of `serverTimestamp()` -> **Expected: PERMISSION_DENIED**.
7. **Immutable `createdAt` Tampering**: Authenticated as `userA`, attempt updating `/users/userA` with modified `createdAt` -> **Expected: PERMISSION_DENIED**.
8. **Out-of-Bounds Band Score**: Authenticated as `userA`, attempt updating `/users/userA` with `{ scoreW: 15 }` -> **Expected: PERMISSION_DENIED**.
9. **Oversized `knownVocab` Array**: Authenticated as `userA`, attempt updating `/users/userA` with 51 elements in `knownVocab` -> **Expected: PERMISSION_DENIED**.
10. **Cross-User PII Read**: Authenticated as `userA`, attempt `get` on `/users/userB/private/info` -> **Expected: PERMISSION_DENIED**.
11. **Path Variable ID Poisoning**: Authenticated as `userA`, attempt creating `/users/userA/evaluations/bad$id!with*symbols` -> **Expected: PERMISSION_DENIED**.
12. **Blanket User List Scrape**: Authenticated as `userA`, attempt `list` on `/users` -> **Expected: PERMISSION_DENIED**.
