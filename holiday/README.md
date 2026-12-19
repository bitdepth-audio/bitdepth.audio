# Frostlight Village

The public game runs in the browser. Serve the site root and open `/holiday/`. The game starts immediately. The full map, character creator, quests and local sky controls are free. The soundtrack **Light on the Lake** uses the New Life instrumental and synthesized vocals in Ryan Bahan’s voice. The original pass entry is retained for existing links only.

## Optional document badge

This is a private, device-bound document check for adults. It never unlocks game features, proves age or establishes who is using the browser. Clearing site data loses the link. The game does not collect ID images, identity fields or Stripe secrets. A bearer token stays in browser storage. The server saves an opaque digest, mode, timestamp and Stripe session reference on a single durable volume. The browser only gets a status and, after confirmation, a Stripe-hosted redirect. Stripe processes documents and authorized dashboard users may access results.

The default state is off. Run `node --test identity.test.mjs` on Node 24 for mock tests. For local Stripe tests, serve the site on 127.0.0.1 port 8766 and run `node voice-server.mjs` with a restricted sandbox key in `STRIPE_IDENTITY_KEY`, `STRIPE_IDENTITY_MODE=test`, a local private SQLite file outside the web root in `STRIPE_IDENTITY_DB`, and a positive integer `STRIPE_IDENTITY_SESSION_LIMIT`. Use synthetic test data only.

Real checks incur Stripe costs. Keep live mode disabled until the operator has enabled Stripe Identity, reviewed the use case, privacy and retention terms, and funded the cost. Live mode requires a restricted live key in the server secret store, `STRIPE_IDENTITY_MODE=live`, a database under `/data/` and a finite lifetime session allocation. The limit caps distinct reserved sessions on the single persistent machine. It is not a dollar limit. Never reset the database to renew the allocation. Budget exhaustion leaves play open. Use the Stripe Dashboard to redact a verification on a validated deletion request and refer players to Stripe support for Stripe's own copy.

## Legacy pass and music system

Bloom Mini is an independent, compact Rust synthesizer inspired by Bloom's transport and track model. Its AudioWorklet runs sample-clocked synthesis in WebAssembly. Rebuild the checked-in binary with:

    rustc --edition=2021 --crate-type=cdylib --target wasm32-unknown-unknown -C opt-level=z -C lto=yes -C panic=abort -C strip=symbols bloom-mini.rs -o bloom-mini.wasm

The catalog snapshot comes from _build/shopify_catalog.json. The public Shopify products feed refreshes matching prices and availability when cross-origin access is supported; the snapshot is the fallback. Checkout uses Shopify cart links. Gift details are passed as an order note for shop fulfillment. Confirm the shop's gift fulfillment process before public launch.

Wish lists are stored locally; share links contain the display name and selected product IDs. Optional OIDC uses a public client with PKCE and requires a provider supporting browser token and userinfo requests. Register the exact /holiday/ URL as the redirect URI. No provider is needed for guest play.

## Voice service

Run `node voice-server.mjs` for the local preview. The browser connects to port 8767 when the page is served from localhost. For a public deployment, run the service behind HTTPS and set `window.BITDEPTH_VOICE_URL` before loading voice.js. Configure `VOICE_ORIGINS` with the exact allowed site origins and set `HOST` and `PORT` for the host. The service holds signaling state in memory and supports up to 24 choir participants. Production hosting needs a single signaling instance or shared state. WebRTC audio travels between peers, with a Google STUN server for discovery. A TURN service is needed for networks that block direct connections. The current preview uses STUN and has no TURN relay. Private rooms use an unguessable shared code. Microphones start muted. The service does not record audio.

## Commerce

Art, music, artwork downloads and gift links are free. Optional $0.99 contributions support Bitdepth Audio and do not purchase a commission or qualify as charitable donations. The old commission product is archived as a draft to preserve existing orders. Shopify gift cards remain optional at USD 10, 25 and 50.


The world service runs on Fly.io as `frostlight-world` (https://frostlight-world.fly.dev), one machine with a volume for durable game state. `./deploy-voice.sh` deploys it and writes `voice-config.js`. Set up TURN and operational monitoring before opening voice to a broad public audience.

## Village live and Holiday Wrapped

The in-game Village live popup connects to the same service as voice at
`/world-stats`. Guest tabs send a heartbeat every 15 seconds while visible.
The service reports approximate active tabs and gift and share events since
its last restart. Counts are in memory and reset when the instance restarts.
The service uses short-lived random tokens and receives no names, GPS
coordinates or audio from the stats client. Native shares and copied gift
links count as shares, so the number does not verify social posts.

Holiday Wrapped keeps personal visit, gift, share and quest counts in browser
storage. Players can share or save a PNG recap. The X and Facebook links open
share composers for the game URL only. Configure the HTTPS service URL in
`voice-config.js` for public counts. The popup remains usable for local
recaps when the service is unavailable. Multiple service instances need shared
state for accurate global counts.

## Listening stations and world changes

The town bell tower and headphone computer play looping audio. The sound station
includes pitch demonstrations and optional filter and pan controls. Santa's bag
accepts free stars and links to the optional Bitdepth support product.

The voxel decorations evolve every 90 seconds without reloading the page.
World rules are bounded and generated locally. Run `node evolve-world.mjs` to
also write generated JavaScript and JSON snapshots into `.generated/` using
atomic file replacement.

## Studio submissions

Adults can record audio, video and MIDI or select a media file. Recording
requires explicit consent and browser permissions. Local downloads work without
Box. To enable uploads on the server, configure `BOX_SUBMISSIONS_ENABLED=true`,
`BOX_ACCESS_TOKEN` and `BOX_FOLDER_ID` with a service identity authorized for the
destination. The token stays on the server. Files are limited to 25 MB.
Before opening uploads to the public, add authenticated access, rate limits,
content scanning and a retention policy. The included endpoint is disabled by
default. A Box token and folder have not been configured.

## Rendering

`world.js` renders the village with WebGL: one static vertex buffer with baked per-face lighting, a depth
buffer, distance fog, a procedural sky (aurora, stars, moon), GPU snow and fireworks. Labels are HTML,
decluttered nearest-first and hidden under HUD panels. Pixel density drops automatically on slow devices,
and rendering pauses when the world is off screen or the tab is hidden. Canvas 2D is the fallback.

## Paid passes: weather, Frozen Lake, Voice Pass

Three Shopify products (`shopify-frostlight-products.csv`, SKUs `FROSTLIGHT-WEATHER`, `FROSTLIGHT-EXPANSION`,
`FROSTLIGHT-VOICE`) are delivered by bloom-delivery as pass links on the thank-you and order-status pages:
`https://bitdepth.audio/holiday/#pass=<payload>.<hmac>`. bloom-delivery signs them, and the world service verifies them with
the shared `FROSTLIGHT_PASS_SECRET` (a Fly secret on both apps).

- Weather Change ($0.99): one change per unit bought. Everyone online sees blizzard, starry night, aurora storm or
  golden hour for 10 minutes, with the buyer's name. Changes queue when one is already running.
- Frozen Lake ($2.99): unlocks the lake district on the buyer's device for good. Each order also counts toward the
  community meter (`EXPANSION_GOAL`, default 50), which opens the lake for everyone.
- Voice Pass ($0.99): 7 days of 1:1 calls. Callers need a pass and receiving is free and opt-in. Every call is
  requested and must be accepted. Anyone can decline, hang up or block. Adults only. Audio is peer to peer and never recorded.

Wish lists can include passes, and shared wish lists let friends buy them as gifts. Unused passes can be given
away with a link, or put in Santa's sack. Dropping a pass in the sack revokes the giver's link and mints a fresh one
for a stranger to claim, limited to one claim per visitor every 12 hours.
