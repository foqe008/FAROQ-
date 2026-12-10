# Security Specification

## Data Invariants
1. All write operations must be authenticated.
2. Users can only write with their own `username` or `userId` where applicable.
3. Transactions must have a valid `accountId`.
4. Sensitive fields like `role` in User entity cannot be modified by non-admins.
5. All document IDs must be valid alphanumeric strings.
6. `remittances` must have a valid `cashBoxId`.

## The Dirty Dozen Payloads
1. **Unauthenticated Read**: Attempting to read `accounts` without logging in. (Should be DENIED)
2. **Unauthenticated Write**: Attempting to create a `transaction` without logging in. (Should be DENIED)
3. **Identity Spoofing**: User 'A' trying to create a transaction as User 'B' (`createdBy` field mismatch). (Should be DENIED)
4. **Invalid Transaction Type**: Creating a transaction with type `INVALID`. (Should be DENIED)
5. **Jard Audit Bypass**: Non-admin attempting to approve a `Jard` record. (Should be DENIED)
6. **Remittance Negative Amount**: Creating a remittance with a negative amount. (Should be DENIED)
7. **Phantom User Creation**: Authenticated non-admin trying to create a new `User` document with `role: 'ADMIN'`. (Should be DENIED)
8. **Settings Tamper**: Non-admin trying to update global `rates`. (Should be DENIED)
9. **Blocklist Removal**: Non-admin trying to delete an entry from the `blocklist`. (Should be DENIED)
10. **Transaction Date Future**: Creating a transaction with a date 10 years in the future. (Should be DENIED)
11. **Account Name Oversize**: Creating an account with a 1MB string as the `name`. (Should be DENIED)
12. **Session Hijack**: User 'A' trying to delete User 'B's session. (Should be DENIED)

## Test Plan
- Verify that only authenticated users can read collections.
- Verify that `ADMIN` users can perform all operations.
- Verify that `USER` role is restricted from settings, user management, and sensitive audits.
