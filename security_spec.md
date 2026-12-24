# MrHerbal Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be created, read, or updated by the verified owner (`request.auth.uid == userId` and `email_verified == true`) or an admin.
2. Every `CartItem` at `/users/{userId}/cartItems/{itemId}` belongs strictly to the parent user (`data.userId == userId == request.auth.uid`) and enforces strict positive numeric `price >= 0` and `1 <= quantity <= 99`.
3. Every `Order` at `/users/{userId}/orders/{orderId}` must initialize with `status == "pending"`, belong to `userId == request.auth.uid`, enforce server timestamps (`createdAt == request.time`, `updatedAt == request.time`), and lock updates once `status` becomes `"confirmed"` or `"cancelled"`.
4. Every `Consultation` at `/users/{userId}/consultations/{consultId}` must initialize with `status == "scheduled"`, belong to `userId == request.auth.uid`, enforce bounded string lengths, and lock updates once `"completed"` or `"cancelled"`.
5. No client may attach shadow fields, bypass `isValidId()` path checks, or list another user's subcollection documents.
6. Public `CatalogProduct` (`/catalogProducts/{productId}`) and `StoreConfig` (`/storeConfig/{configId}`) documents contain zero PII, are publicly readable for storefront rendering, and may ONLY be created, updated, or deleted by a verified Admin (`isAdmin()`), enforcing strict schema validation, bounded image payloads (<= 450000 chars), bounded `ingredients` arrays (<= 20 items), and server timestamps (`updatedAt == request.time`).

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1/orders/o1`.
2. Unverified email write (`email_verified == false`) to `/users/u1/consultations/c1`.
3. Cross-user profile read (PII leak) from `u2` on `/users/u1`.
4. UID spoofing on Order create (`userId: "u2"` under `/users/u1/orders/o1`).
5. Shadow field injection (`isAdmin: true`) on `/users/u1`.
6. Direct terminal status (`status: "confirmed"`) on Order create.
7. Post-terminal update on confirmed/cancelled Order or completed/cancelled Consultation.
8. Immutable field tampering (`createdAt` or `totalAmount`) on existing Order.
9. Client timestamp forgery instead of `request.time`.
10. Oversized string or invalid ID path poisoning (`notes` > 600 chars, ID > 128 chars).
11. Negative price or zero quantity on `CartItem`.
12. Spoofed admin email when `email_verified == false`, or non-admin write/delete to `/catalogProducts/{productId}` or `/storeConfig/{configId}`.
