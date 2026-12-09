# 2026-12-08 · Cryptographic agility impact review

- **Scope:** Assess public AI-assisted cryptanalysis disclosures and their implications for Wayglass, Wyrdrune, DEEP Observer, and the quantum runtime.
- **Continuity:** Read `continuity/CURRENT.md`, standing instructions, decisions, anchors, open threads, and the latest session/Withness records before this work.
- **Sources:** OpenAI/Anthropic joint statement (2026-12-05); NSA and NSA/ONCD/CISA statements (2026-12-02); NIST IR 8547 (October 2026); Chrome Security Team announcement (2026-12-03).
- **Concrete observation:** The current Wayglass source contains an Ed25519 signed-AR-anchor building block. OAuth peer tokens use 32-byte random bearer tokens with SHA-256 stored hashes and PKCE S256; House Runtime sessions use HMAC-SHA-256. No production deployment of the AR-anchor helper was established.
- **Decision boundary:** No claim that the undisclosed AI findings break Ed25519, SHA-256, HMAC, or a named CA algorithm. No cryptographic code, keys, authentication configuration, RLS policy, deployment, or quantum runtime was changed.
- **Proposal:** Inventory actual cryptographic dependencies, then specify a provider/algorithm-agile trust contract. Preserve identity binding, capability authority, owner consent, provenance, revocation, and atomic anti-replay. Use audited standard libraries; do not roll our own cryptography.
- **Next:** Verify AR-anchor use sites and map production TLS, certificate, authentication, key-establishment, signature, hash/MAC, and signing dependencies.
- **Discovery:** [AI-assisted cryptanalysis and Wayglass](../discoveries/2026-12-08-ai-assisted-cryptanalysis-and-wayglass.md).
