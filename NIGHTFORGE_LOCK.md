# NIGHTFORGE LOCK — Security Architecture

Status: foundation specification, not yet enforced in production.

## Locked product decisions

- One active registered device per account.
- Zero-hour offline authorization: every new game launch requires a successful online authorization.
- License revocation immediately blocks new launch authorizations and protected online services.
- If connectivity is lost after a launch has been authorized, the client may use a short reconnect grace period (proposed: 120 seconds). A confirmed revocation is not covered by this grace period.
- NIGHTFORGE Launcher is the only supported installation and launch path for protected packs.

## Trust boundaries

1. Cloudflare Worker + D1 are authoritative for accounts, licenses, registered devices and launch sessions.
2. A future native Windows launcher creates an Ed25519 key pair on first enrollment. The private key remains on the device and is protected with Windows DPAPI; only the public key is registered with the API.
3. The launcher proves possession of the private key by signing a server challenge. A device fingerprint, IP address, user-agent or client-supplied boolean is never accepted as proof of device identity.
4. The server issues short-lived, opaque launch-session credentials only after checking the account, active device, pack license and signed content manifest.
5. The private signing key for content manifests is kept outside the repository and outside the client. The launcher contains only the public verification key.
6. Protected online servers validate authorization server-side. Local client checks alone are not considered an enforcement boundary.

## Database foundation

Migration `0002_lock_foundation.sql` creates:
- `pack_licenses`: per-user pack entitlements and revocation state.
- `registered_devices`: Ed25519 public keys; a partial unique index permits only one non-revoked device per account.
- `launcher_sessions`: hashed session credentials tied to a registered device.
- `lock_audit_events`: security events without storing passwords, raw session tokens or private keys.

## Planned API contract

- `POST /api/lock/device/challenge`: create a short-lived, single-use challenge after account authentication.
- `POST /api/lock/device/enroll`: verify a signature and register the first device. If another active device exists, deny enrollment and require explicit device replacement.
- `POST /api/lock/device/replace`: revoke the previous device and its sessions, then enroll the new device after re-authentication and explicit confirmation.
- `POST /api/lock/authorize-launch`: verify device proof, account, pack entitlement and manifest; issue a short-lived launch session.
- `POST /api/lock/heartbeat`: validate an active session and return current authorization state.
- `POST /api/lock/revoke-device`: revoke a device and all of its launch sessions.
- `POST /api/lock/revoke-license`: administrative operation; revoke license and invalidate affected sessions.

These endpoints must not be enabled until the native launcher challenge-signing flow, rate limits, replay protection, audit logging and admin authorization are implemented together.

## Launch policy

- No offline launch authorization.
- A fresh online authorization is required for every new launch.
- Suggested launch-session lifetime: 5 minutes, renewed by heartbeat while playing.
- Suggested network-loss reconnect grace: 120 seconds after the last successful heartbeat.
- A server-confirmed license/device/account revocation immediately denies renewal and protected online access.
- Do not kill the game process solely because one heartbeat timed out; allow the short reconnect grace period. A confirmed revocation is a distinct, immediate denial state.

## Content delivery

- Each release has a canonical manifest containing pack ID, version, file paths, sizes and SHA-256 hashes.
- The manifest is signed with Ed25519 by an offline or tightly controlled release-signing key.
- The client verifies the signature before trusting hashes, then verifies files after download and before launch.
- Downloads use short-lived authorized URLs. Do not expose permanent public object URLs for protected content.
- Hashes detect modification; they do not encrypt content or prevent copying.
- Only NIGHTFORGE-owned assets and assets whose licenses permit this distribution model may be marked as proprietary/protected.

## Important limitations

A user controls their own computer. A determined user can patch client-side checks or extract downloaded files. NIGHTFORGE LOCK can make supported launching exclusive, protect account entitlements and online services, detect tampering and attribute marked leaks; it cannot guarantee that every copied offline file is impossible to run in a modified third-party client.

## Rollout

1. Apply the database migration.
2. Implement and test device challenge/enrollment and explicit device replacement.
3. Implement license administration and launch authorization.
4. Build the native Windows launcher and DPAPI-backed key storage.
5. Add signed manifests and protected content delivery.
6. Integrate with a test pack first; only then migrate production packs.
