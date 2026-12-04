# Clips AI Security Specification

## Data Invariants
1. Every API key configuration under `/users/{userId}/apiKeys/{keyId}` belongs strictly to the authenticated verified user matching `userId` and `data.userId`.
2. Every Telegram DB configuration under `/users/{userId}/settings/telegram` is readable and writable only by the authenticated verified owner `userId`.
3. Every generated clip under `/users/{userId}/clips/{clipId}` enforces immutable `userId` and `createdAt`, valid aspect format (`9:16` or `16:9`), and bounded string lengths.
4. All creates and updates reject shadow fields via `hasAll` and `hasOnly` plus `affectedKeys().hasOnly(...)`.

## Adversarial Test Cases (Dirty Dozen)
1. Cross-user API key read (`userB` attempts to read `users/userA/apiKeys/k1`) -> Denied.
2. Unverified email write (`email_verified == false`) -> Denied.
3. Shadow field injection (`isAdmin: true`) on API key creation -> Denied.
4. Ownership spoofing (`userId: 'otherUser'`) inside `users/userA/apiKeys/k1` -> Denied.
5. Invalid AI provider enum (`provider: 'UnknownLLM'`) -> Denied.
6. Oversized API key (> 512 chars) -> Denied.
7. Client-forged `createdAt` timestamp not equal to `request.time` -> Denied.
8. Invalid `keyId` path variable with special characters (`../etc`) -> Denied.
9. Updating `createdAt` or `userId` on existing API key -> Denied.
10. Writing to an arbitrary settings doc other than `telegram` -> Denied.
11. Viral score out of bounds (`viralScore: 999`) on clip creation -> Denied.
12. Unauthenticated list query on `apiKeys` or `clips` -> Denied.
