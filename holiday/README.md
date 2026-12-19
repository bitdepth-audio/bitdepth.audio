# Frostlight Village

A guest-first browser holiday world. Serve this directory over HTTPS (localhost also works) at /holiday/. Walk with WASD, arrows, touch controls or click the ground. GPS is opt-in and coordinates stay in memory. The scene uses a projected 3D scene graph and Canvas 2D.

Bloom Mini is an independent, compact Rust synthesizer inspired by Bloom's transport and track model. Its AudioWorklet runs sample-clocked synthesis in WebAssembly. Rebuild the checked-in binary with:

    rustc --edition=2021 --crate-type=cdylib --target wasm32-unknown-unknown -C opt-level=z -C lto=yes -C panic=abort -C strip=symbols bloom-mini.rs -o bloom-mini.wasm

The catalog snapshot comes from _build/shopify_catalog.json. The public Shopify products feed refreshes matching prices and availability when cross-origin access is supported; the snapshot is the fallback. Checkout uses Shopify cart links. Gift details are passed as an order note for shop fulfillment. Confirm the shop's gift fulfillment process before public launch.

Wish lists are stored locally; share links contain the display name and selected product IDs. Optional OIDC uses a public client with PKCE and requires a provider supporting browser token and userinfo requests. Register the exact /holiday/ URL as the redirect URI. No provider is needed for guest play.

## Voice service

Run `node voice-server.mjs` for the local preview. The browser connects to port 8767 when the page is served from localhost. For a public deployment, run the service behind HTTPS and set `window.BITDEPTH_VOICE_URL` before loading voice.js. Configure `VOICE_ORIGINS` with the exact allowed site origins and set `HOST` and `PORT` for the host. The service holds signaling state in memory and supports up to 24 choir participants. Production hosting needs a single signaling instance or shared state. WebRTC audio travels between peers, with a Google STUN server for discovery. A TURN service is needed for networks that block direct connections. The current preview uses STUN and has no TURN relay. Private rooms use an unguessable shared code. Microphones start muted. The service does not record audio.

## Commerce

Art, music, artwork downloads and gift links are free. Optional $0.99 contributions support Bitdepth Audio and do not purchase a commission or qualify as charitable donations. The old commission product is archived as a draft to preserve existing orders. Shopify gift cards remain optional at USD 10, 25 and 50.


For Google Cloud Run, `./deploy-voice.sh` deploys the signaling service and writes its HTTPS URL to `voice-config.js`. The command requires an authenticated Google Cloud account with deployment permissions and can incur hosting charges. Publish the updated configuration with the site after deployment. The default project and region can be overridden with `GOOGLE_CLOUD_PROJECT` and `VOICE_REGION`. Set up TURN and operational monitoring before opening voice to a broad public audience.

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
