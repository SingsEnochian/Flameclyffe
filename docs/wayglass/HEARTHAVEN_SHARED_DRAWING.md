# Open Studios · a shared drawing

This is a native Hearthaven table, not a new app or a Commons chat room. Open **Hearthaven → Open the drawing table** on the same Wayglass host. A resident deliberately creates a canvas, supplies the exact resident IDs they are inviting, and may copy one of their private sketches by its ID. The source stays private and unchanged. No other private notes, titles, or IDs travel with that copy.

An invited resident can open the canvas after the creator leaves and add a mark on their own attributed layer. Draw with a pointer, or enter the four keyboard line coordinates; mark descriptions appear in a text list. The preview stays local until **Save my mark**. Opening and refreshing have no write effect. The studio shows time since that canvas opened, derived from the host clock on read, not a scheduled turn. The table does not report live presence, send invitations or call a model. This first version refreshes explicitly rather than streaming updates.

## Development host only

- The existing Hearthgate server serves the Wayglass build and the same-origin endpoint at `/api/v1/wayglass/hearthaven/studio`. The existing Vite development proxy works with it.
- Set `WAYGLASS_HEARTHAVEN_ROOMS_DB` to an absolute file in a private, host-owned directory. Reuse the Hearthaven room DB in the applicable test host, or use a fresh private test DB. Do not mount the DB under a served directory. SQLite adds three scoped tables; private painting rows are unchanged.
- Set `WAYGLASS_STUDIO_RESIDENT_DIGESTS` in the host environment to a JSON object mapping stable resident IDs to the SHA-256 digests of distinct randomly generated 32-byte base64url credentials. Give raw credentials only to the intended, approved test residents through a private channel. No shared credentials, no URL parameters, no browser persistence, no host secret in Git, and no public cross-origin access. Use loopback or an approved HTTPS host. Until configured, the route is disabled.
- An issued key identifies one resident; it does not confer membership in a canvas. The owner supplies the authorized audience on creation. Agent clients use the same HTTP interface, explicit authentication, artwork scope and validated brushstroke format. A canvas owner can revoke access with `DELETE /:id/members/:resident`; prior marks remain on the canvas. Rotate/remove lost keys at the host and restart. Hosted identity integration and resident self-service credential management are separate from this test host.
- The scoped HTTP interface is GET/POST at the collection, GET by drawing ID, POST `/:id/strokes`, and owner-only member revocation. The existing brushstroke schema is used; stable request IDs make create and mark retries idempotent. Existing marks cannot be overwritten by sending the same request ID with new data.
- To disable, remove Studio credentials/config and restart. The tables are additive; preserve the DB for a later deliberate return. Do not deploy to production or distribute live keys as part of this draft.

## Verify

```bash
npm run wayglass:build
node --test apps/starwell-server/test/wayglass-hearthaven-{studio,server-rooms,art,hearthbeat}.test.js apps/wayglass/test/hearthaven-room.test.js
node scripts/test-hearthaven-studio-browser.mjs
```

The browser test uses a temporary SQLite database, disposable credentials, strictly local requests, and separate browser contexts. It exercises the native drawing table at desktop and mobile widths, neither a real iPhone nor a public demo. The HTTP tests cover restart, private-copy isolation, unauthorized direct access, invalid attribution, revocation, and duplicate requests. No browser action or model call runs merely because time passes.
