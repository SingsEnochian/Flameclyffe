# 2026-12-08 · AI-assisted cryptanalysis and Wayglass

## Scope

Assess the public December 2026 disclosures about frontier-model cryptanalysis and identify concrete implications for Wayglass, Wyrdrune, DEEP Observer, and the quantum runtime. This is a research checkpoint, not an implementation authorization.

## Verified external evidence

- [OpenAI and Anthropic joint statement, 2026-12-05](https://openai.com/index/joint-statement-recent-advances-cryptography/): researchers at both companies separately found mathematical weaknesses in some cryptography protecting the internet while testing unreleased models. The companies say the findings are not an immediate public threat and do not affect NIST's post-quantum standards. Methods and exact discovery timelines were withheld.
- [NSA advisory, 2026-12-02](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/): calls for cryptographic dependency inventory, risk assessment, prioritisation, post-quantum migration, and cryptographic agility.
- [NSA/ONCD/CISA joint statement, 2026-12-02](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/): assesses that recent SI advances do not present an immediate and widespread threat, while urging accelerated infrastructure modernisation.
- [NIST IR 8547, October 2026](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf): identifies ECDSA, EdDSA and RSA as quantum-vulnerable public-key signature families; identifies ML-DSA and SLH-DSA as quantum-resistant signature standards and ML-KEM as the approved post-quantum key-establishment mechanism. NIST's general transition schedule deprecates quantum-vulnerable public-key cryptography after 2030 and disallows it after 2035, with earlier priorities for sensitive systems.
- [Chrome Security Team, 2026-12-03](https://blog.google/security/keeping-https-connections-safe-in-chrome/): intends to stop trusting CA keys using ECDSA P-256 from 2027-03-15. This is a stated post-quantum transition measure; the announcement does not identify ECDSA P-256 as the algorithm affected by the undisclosed AI discoveries.

## Current Wayglass observations

Reviewed the canonical `SingsEnochian/Flameclyffe` repository and `wayglass/current` branch, its current development guide, continuity records, selected runtime code, Notion's WTL/Observer design pages, and the connected Supabase public-table inventory.

- `apps/starwell-server/wayglass/signed-ar-anchor.js` implements an Ed25519 signed-anchor building block. Its own contract says a trusted host must bind the principal to the authenticated caller, keep the private signing key private, resolve public keys from a trusted registry, and require a durable atomic anti-replay claim. It is explicitly not a browser permission, identity registry, or spatial-write endpoint. No production deployment or use site was established in this review.
- `apps/starwell-server/wayglass/oauth-peer.js` creates 32-byte random bearer tokens, stores SHA-256 token hashes, uses PKCE S256, and performs constant-time hash comparison.
- `apps/starwell-server/wayglass-runtime/house-session.mjs` uses HMAC-SHA-256 for session-token integrity and random nonces.
- Canonical source and receipt paths use SHA-256 digests. These are integrity fingerprints, not encryption and not proof of authorship by themselves.
- `docs/wayglass/APPLE_PASSKEY_OWNER_AUTH.md` is explicitly an implementation contract, not an enabled login. It calls for WebAuthn ceremony validation, server-side challenge binding, and owner-scoped sessions.
- The returned Supabase public-table inventory showed row-level security enabled on the listed tables. Wayglass route receipts and WTL program/revision records are durable and owner-scoped; RLS and receipts do not themselves provide end-to-end encryption or a post-quantum signature scheme.

## Interpretation

1. The disclosed AI findings cannot be mapped to a named algorithm from public information. Do not claim that they break Ed25519, SHA-256, TLS, a particular CA, or our systems.
2. Ed25519 is nevertheless in the known quantum-vulnerable EdDSA family under NIST's migration analysis. It belongs in our long-term cryptographic inventory, independent of the recent AI disclosure.
3. SHA-256 digests, HMAC-SHA-256, random bearer tokens, public-key signatures, and key-establishment protocols solve different problems. Do not treat them as interchangeable.
4. NIST assesses approved symmetric cryptographic primitives with at least 128 bits of classical security as significantly less vulnerable to known quantum attacks than public-key cryptography. Nothing in the public disclosure identifies SHA-256 or HMAC-SHA-256 as broken.
5. The Chrome CA-key transition and the undisclosed AI discoveries are related to the broader urgency of cryptographic modernisation, but the Chrome announcement does not establish that its P-256 cutoff is a response to the same specific mathematical weakness.

## Proposed engineering direction

- Do not invent or implement proprietary cryptographic primitives.
- Perform a source-and-runtime inventory before changing algorithms. Separate TLS/transport, key establishment, signatures, MACs, hashes, encryption-at-rest, application encryption, credentials, firmware/code signing, and trust roots.
- Give cryptographic providers explicit algorithm identifiers, key identifiers, key purpose, version, validity interval, issuer/trust source, rotation and revocation state, and verification policy.
- Keep trust-policy decisions separate from mathematical signature verification. A valid signature is evidence, not automatic permission.
- Preserve authenticated-principal binding, owner consent, capability scopes, provenance, atomic anti-replay, revocation, and receipts across any algorithm migration.
- Treat ML-DSA, SLH-DSA and ML-KEM as standards to evaluate through supported libraries and interoperable platform capabilities, not as a reason to hand-roll implementations.
- WTL may expose typed cryptographic concepts (KeyRef, Signature, Digest, Ciphertext, TrustPolicy, VerificationReceipt), but execution must delegate to audited, standard cryptographic providers.
- DEEP Observer should track source, evidence, uncertainty, affected algorithm, exposure, migration state, and verification receipt without promoting speculation into a finding.
- Keep quantum circuit execution isolated from private-key stores, credential material, and privileged host actions.

## Open questions / next verification

- Establish whether the Ed25519 AR-anchor helper is used by any live route or deployment; the source review did not establish production use.
- Inventory the actual TLS termination, certificate chains, Cloudflare Access, Supabase Auth, provider OAuth, GitHub signing, local session, and any firmware/code-signing dependencies.
- Determine which supported runtime and platform libraries can verify or produce post-quantum signatures and hybrid key establishment; do not claim platform support before interoperability testing.
- Decide whether a dedicated WTL cryptographic provider contract should be specified after the inventory.

## Continuity boundary

This checkpoint records findings and proposals only. No cryptographic code, key material, authentication configuration, RLS policy, deployment, or quantum runtime was changed.
