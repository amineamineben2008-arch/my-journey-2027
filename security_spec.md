# Security Specification — MY JOURNEY 2027

## 1. Data Invariants
1. Every document resides strictly under `/users/{userId}/...` and belongs solely to that verified authenticated user (`request.auth.uid == userId && data.ownerId == request.auth.uid`).
2. `ownerId` and `createdAt` (where present) are immutable after creation.
3. All write timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
4. All path variables (`userId`, `versionId`, `dateKey`, `weekKey`, `noteId`, `habitId`, `pillarId`) are validated with strict regex and length limits (`<= 128`).
5. Every string and array field enforces strict `.size()` upper bounds to prevent resource exhaustion attacks.
6. No blanket reads or client-delegated list filters exist; every `list` rule enforces `userId == request.auth.uid && resource.data.ownerId == request.auth.uid`.
7. Shadow/extra fields are blocked on `create` via `hasAll` + `hasOnly` and on `update` via `affectedKeys().hasOnly(...)`.
8. Unverified emails cannot mutate data (`request.auth.token.email_verified == true`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice/notes/n1`.
2. Cross-user read: Bob reads `/users/alice/days/2027-01-01`.
3. Cross-user write: Bob creates `/users/alice/notes/n1` with `ownerId: "bob"`.
4. Spoofed `ownerId`: Alice creates `/users/alice/notes/n1` with `ownerId: "bob"`.
5. Unverified email write: Alice (`email_verified: false`) writes `/users/alice/settings/prefs`.
6. Shadow field injection on create: Alice adds `isAdmin: true` to `/users/alice/notes/n1`.
7. Shadow field injection on update: Alice updates `role: "owner"` on `/users/alice/habits/h1`.
8. Poisoned path ID: Alice creates `/users/alice/notes/` with a 200-char ID containing invalid characters (`../../bad`).
9. Client-spoofed timestamp: Alice creates a note with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
10. Immutable field mutation: Alice updates `ownerId` or `createdAt` on `/users/alice/notes/n1`.
11. Oversized payload: Alice creates a note with a 50,000-character `content` string or 500-item `completedIds` array.
12. Invalid enum value: Alice creates a habit with `pillar: "invalid_pillar"` or settings with `language: "fr"`.
