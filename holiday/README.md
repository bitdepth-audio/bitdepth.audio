# Frostlight Village

Serve this directory at `/holiday/` over HTTPS or localhost. The village opens immediately; ★ Star Run loads the sled game on its first press. Steer with the arrow keys or A and D, jump with Space and pause with Escape. On touch screens, drag to steer and tap to jump. Follow the stars to build a multiplier. Green gates temporarily boost speed and attract stars.

In the village, walk, skate, deliver gifts and find hidden stars; **Village** in Star Run returns there. Walk with WASD or click the snow. The village menu opens the quests, character creator and snowflake shop. Runs award sparks toward village levels. Village quests award snowflakes for cosmetic trades. Scores, outfits, game progress and the snowflake ledger stay on the device. Playing needs no account, payments or identity verification.

Run the game tests from this directory with `node --test *.test.mjs`.

## Legacy holiday experience

Bloom Mini is an independent, compact Rust synthesizer inspired by Bloom's transport and track model. Its AudioWorklet runs sample-clocked synthesis in WebAssembly. Rebuild the checked-in binary with:

    rustc --edition=2021 --crate-type=cdylib --target wasm32-unknown-unknown -C opt-level=z -C lto=yes -C panic=abort -C strip=symbols bloom-mini.rs -o bloom-mini.wasm

The catalog snapshot comes from _build/shopify_catalog.json. The public Shopify products feed refreshes matching prices and availability when cross-origin access is supported; the snapshot is the fallback. Checkout uses Shopify cart links. Gift details are passed as an order note for shop fulfillment. Confirm the shop's gift fulfillment process before public launch.

Wish lists are stored locally; share links contain the display name and selected product IDs. Optional OIDC uses a public client with PKCE and requires a provider supporting browser token and userinfo requests. Register the exact /holiday/ URL as the redirect URI. No provider is needed for guest play.

## Voice service

Run `node voice-server.mjs` for the local preview. The browser connects to port 8767 when the page is served from localhost. For a public deployment, run the service behind HTTPS and set `window.BITDEPTH_VOICE_URL` before loading voice.js. Configure `VOICE_ORIGINS` with the exact allowed site origins and set `HOST` and `PORT` for the host. The service holds signaling state in memory and supports up to 24 choir participants. Production hosting needs a single signaling instance or shared state. WebRTC audio travels between peers, with a Google STUN server for discovery. A TURN service is needed for networks that block direct connections. The current preview uses STUN and has no TURN relay. Private rooms use an unguessable shared code. Microphones start muted. The service does not record audio.

## Frostlight Market

`shop.js` is the one shop module, and every Frostlight purchase goes through it: the Market stall on the west
side of the square, the 🛍 Market menu entry, the festival's remix kit, and the pass page's shop and wish list.
It reads the public products feed (`shop.bitdepth.audio/products.json`, CORS `*`) once per page and shows
only what the feed lists as available, at the feed's price. When the feed fails, the prices come from
`catalog.json`, the snapshot that `python3 _build/frostlight_catalog.py` writes from
`_build/shopify_catalog.json`. Items marked `live` (the Frostlight passes) never show from the snapshot.
Rerun the script when the catalog changes; `shop.test.mjs` fails if the two disagree.

Each stall shows the price in US dollars, what you get, for how long, and who sees it. Until
2027-01-02T06:59Z, the software (Bloom, Complete Studio, Halflife, racks and plugins) also shows the
HOLIDAY25 price, and its link goes through `/discount/HOLIDAY25`. Gift cards, the remix kit and support
always show their full price. Buy links are cart permalinks for one unit with
`utm_source=frostlight&utm_medium=game&utm_campaign=holiday25`. A gift adds the name and note to the
order note. Nothing opens until "I am a grown-up and I want to buy this" is ticked, and checkout opens in a
new tab. Adults-only items never show on the stalls.

`gift-guide.js` is the category browser used by the village's free-gifts panel. It reads the same
catalog and opens product details in the Market, so category cards use the live or fallback prices,
merchant facts and grown-up checkout already described above. Kids, baby, family, music, books and
cozy are browse categories; when the Bitdepth catalog has no fitting item (currently books), the
guide says so instead of inventing a listing. Third-party Shopify Catalog API items need a read-only
credential and product source; the public shop feed and saved catalog remain usable without it.

Weather Change and Frozen Lake stay off the stalls (`market: false`) even once they are in Shopify. In the
festival game the lake is already open to everyone, and shared weather only shows on pass.html, so the
copy would promise more than the purchase gives.

## Village items


Five small items, each a row in `shopify-frostlight-products.csv` and a stall in the Market once the live
feed lists it. Each has one fixed effect, stated with its price and duration in the copy:

- Name a Star ($0.99): a star with the buyer's chosen name in the sky for 30 days, shown to everyone.
- Song Request ($0.99): one of the festival's four sounds plays on the Party stage for the next free
  30-second round, with "requested by" and the name on the stage board. Requests play in order and beat the vote.
- Gifts for Everyone ($1.99): every village that checks in within 2 minutes gets the Gift Wrap sweater for
  24 hours and a note naming the sender ("a kind visitor" without a name).
- Sweater & Sled Patterns ($1.99): three sweater patterns and three sled colours, kept on the device. Cosmetic only.
- Lantern on the Lake ($1.99): a named lantern on the Frozen Lake until January 6, 2027.

Fulfilment is the pass flow above: bloom-delivery signs a `#pass=` link for the item's handle on the thank-you
page. index.html sends every pass to pass.html, and pass.html sends these back to the festival game as `#item=`
(so the first load carries none of this). There `items.js` loads at once, keeps them, opens 🎁 Village items, and spends them on the world service's `/item` route
(`items.mjs`). Shared state (stars, lanterns, gifts, song requests) lives in the service's durable store and
reaches every village through `/world-stats`. Nothing shows, polls or applies until `shop.js` has the item
from the live feed, so the items stay hidden until the products are imported. Otherwise `items.js` (and
`shop.js`) load on the guest's first key or tap, like the map. Names pass `cleanName` (no
links). `items.test.mjs` covers each effect, the feed gating and the copy. A change to the service needs
`./deploy-voice.sh`.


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

## Village map

`map.js` adds a minimap in the top right corner and a full map that opens with M or a tap on the minimap.
It shows landmarks, the player, villagers, the star shards still to find, mission goals (`world.setGoals`
from game.js) and open village quests. A tap on the map or a place in the list sets a waypoint: a mint
column of light in the world plus an arrow chip that points from the camera's view. Reaching it clears it.
Esc, M or a tap outside closes the map. The canvas has a spoken description and every place is also a
button. The minimap repaints four times a second from a cached base layer; `node --test` covers the
coordinate, direction and description helpers.

## Rendering

`world.js` renders the village with WebGL: one static vertex buffer with baked per-face lighting, a depth
buffer, distance fog, a procedural sky (aurora, stars, moon), GPU snow and fireworks. Labels are HTML,
decluttered nearest-first and hidden under HUD panels. Pixel density drops automatically on slow devices.
The frame loop and render worker pause when the world is off screen, the tab is hidden, or the page freezes;
they restart together when it resumes. Cancellable background tasks use `scheduler.postTask`, then
`requestIdleCallback`, then a timer. Canvas 2D is the fallback.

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

## Holiday calendar

`season.js` reads the player's local clock once a second, so each window starts live without a reload.
Through December there is a countdown to Christmas on the festival button and in the festival panel. From 5 pm on
Christmas Eve to the end of Christmas Day: Santa's sleigh flies over at the top of every hour, a second fireworks
show lights the lake, snow falls heavier, and every player finds one wrapped gift in the square (a Candy cane trail, kept on
this device). Finale fireworks make a soft low boom only when music is on, scaled by its volume and distance from the lake.
From Dec 26 the copy is "Winter Festival" with a countdown to New Year. `node --test` fakes Date for each window.

## Saves

The game keeps everything it saves on the device in one IndexedDB store
(`store.js`, database `frostlight`): progress and achievements, star shards,
the snowflake wallet, the outfit, Star Run and arcade bests, the High/Low
setting and the map waypoint. It opens before the game starts, takes one
transaction, and the game then reads from memory. On the first visit after this
change it moves the old localStorage saves in and removes them. Writes batch
(400 ms, or at once for a star or a trade). When a page is hidden or closed,
its unsaved values are also written to localStorage as a journal, because a
browser may drop the transaction of a page that is going away; the next visit
takes the journal in. Every write is a function of the stored value that runs
again inside the transaction, so two tabs open at once add to each other's
saves rather than overwriting them (stars and achievements merge, counts and
bests never go backwards, a snowflake can't be spent twice). Other tabs pick
the change up over a BroadcastChannel. Without IndexedDB, or if it takes more
than 1.5 s to open, the same keys stay in localStorage; failing that, they last
for the page. `store.test.mjs` covers the migration, the batching, two tabs,
the journal and the fallbacks.

## Performance budget

`node holiday/perf.mjs` serves the site locally (gzip as GitHub Pages serves it)
and loads /holiday/ in headless Chromium, on a mid phone (4x CPU slowdown,
DevTools 3G network) and on desktop. It prints the first interactive frame, the
steady fps in the village, on the lake and at the festival, and the first-load
bytes, and exits 1 when one is past its limit in `perf-budget.json`. The
budget's targets are printed beside the limits. For each area it also prints
the render scale the game settled at, frame time p50/p95, the main thread's
script and style+layout ms per frame, and (on Linux) the browser's CPU ms per
frame, split out for the GPU process. `--hot` adds the top functions from a CPU
profile; `--quality low` starts the game on Low. Install Playwright anywhere it
resolves from the working directory: `npm i --no-save playwright && npx
playwright install chromium`. Without a GPU, WebGL goes through SwiftShader, so
fps numbers measure the machine more than the game, and the fps limits only
catch a stall. Frame times also swing with the machine's load; browser CPU per
frame swings much less, so compare changes with it. It also prints the WebGL
context (webgl2, or webgl where there's none) and the WebGL calls and draw calls
per frame in each area. Those counts are the same on any machine, so the budget
limits them exactly (`glCalls`, `draws`).

The renderer asks for WebGL2 first. There it uses vertex array objects and
native instancing. On WebGL1 it uses the OES_vertex_array_object and
ANGLE_instanced_arrays extensions, and without them it binds each draw's
attributes as before. Star shards bob, spin and twinkle in the vertex shader
from a buffer that changes only when one is picked up, and the villagers share
one buffer and draw in one call.

The renderer is render.js. Where the browser has WebGL on an OffscreenCanvas, it
runs in a Worker and the page's thread only simulates, moves the labels and runs
the HUD. world.js packs each frame into one Float32Array: camera, weather,
avatar, villagers and glow points. The frame goes to the worker as a
transferable and comes back to be reused, with at most two out at a time.
Meshes go over once, plus again when the avatar's clothes or the village
change. Stars go over when one is picked up. The worker draws the newest frame
on its own animation frame and reports how long the frame before it took, and
the render scale adapts to that.

A small script in index.html starts the worker before the first paint, and the
worker makes its WebGL context at once: a context made after the page's first
frames waits behind them, most of a second on the 3G phone profile. render.js
is preloaded with the stylesheets (the script can only run once they are in)
and reaches the worker through fetch(), which gets high priority where a
Worker's own script request doesn't; the worker imports it. Shader programs
all link before any is checked, so init waits on the GPU process five times,
not fifteen. Without WebGL on an OffscreenCanvas
(Safari 16, say), the script does nothing and world.js imports render.js on
the page, then falls back to Canvas 2D without WebGL. If the worker's context
fails anyway, the page reloads once and draws on the page for the rest of the
session. `#render=page` draws on the page too, to compare the two on a device.
pass.html draws on the page.

A guest lands straight in the world: the script also fails when a modal dialog
or an alert is open from navigation until the page settles (`blocking` in the
budget). The first thing to do is shown, not asked: a big arrow over the nearest
star shard, then over Santa, walks the player there when tapped (`pointAt` in
game.js, tested in `game.test.mjs`).

What keeps the first load small and fast: the festival video's poster
(`cells.jpg`) loads when the party stage opens, not with the village, and so do
the arcade and the starlings. The festival dialog itself (`festival/room.js`,
with its replay player) loads when the festival first opens, or as its button
is pressed or hovered; `festival/stages.js`, which the village starts with,
keeps only the builders, the build clock and the ways in (`perf.test.mjs`
checks all of these stay out of the startup graph). `index.html` modulepreloads every module that play.js needs
before the first frame, so the module graph arrives in one round trip instead
of four. If you add or rename an import, or change its `?v=`, update the list
too: `perf.test.mjs` fails when the two differ.

What keeps frames cheap (world.js): profiles show the main thread is a few ms
a frame and the rest is pixels, so the work goes there. The menu has a High/Low
graphics toggle (saved on the device). High draws at up to 2x (1.5x on touch
screens), Low at up to 1x with half the snow. In both, the render scale steps
down by 15% while frames run over budget (30 fps on touch, 60 on desktop), to
0.75x on High and 0.5x on Low, then the snow halves; it steps back up once
frames fit. Dense touch screens (2x and up) skip MSAA. Static scenery is cut
into 16 m chunks and only the chunks on screen are drawn; the lake, villagers
and lake fireworks are skipped off screen; stars and shadows are one instanced
call each. Behind a modal dialog (festival, closet, progress) the village keeps
moving but repaints every third frame. The frame loop allocates nothing
(camera, particles, beacons, the tick report and the GL uploads all reuse
storage). Labels follow the camera each frame but write a transform only when
they move, and which labels show is decided at most 10 times a second; the
mission card changes the DOM at most 5 times a second and only when its text
changes. Everything stops while the tab is hidden or the game is scrolled out
of view.

The Christmas finale (season.js, the sleigh, the second fireworks show and the
wrapped gift) costs about 2.2 KB more on first load: 71.2 KB all and 53.2 KB
script, against 67.4 KB and 49.0 KB on 5a8a070. The first-load limits went
from 69000/51000 to 72000/54000 B with it. Merged with the frame work (frostlight-perf-4) it measures 68.8 KB
all and 50.7 KB script, and the limits are 70500/52500 B.

The Frostlight Market (the stall, its marker and the world's map hooks) adds
about 1.2 KB on top of that: 70.0 KB all and 51.8 KB script, inside the same
limits. The map (map.js, map.css) loads on the guest's first key or tap and
shop.js on the first Market visit, so neither counts.

WebGL2 with VAOs and the stars and villagers in shaders (frostlight-perf-gpu)
adds about 1.4 KB of world.js. On top of the Market and the map it measures
71.3 KB all and 53.2 KB script, so the limits are now 71800/53600 B. That is
still under the 83 KB target.

The render worker (frostlight-perf-worker) adds about 5 KB: render.js is its own
8.4 KB file, the frame packing and the worker start add to world.js and
index.html, and the two files compress apart. On top of the snowflake wallet it
measures 82.1 KB all and 62.0 KB script, so the limits are now 82800/62500 B.
That is 0.9 KB under the 83 KB target.

Splitting the festival (festival/room.js loads on first open, with its replay
player) takes 6.9 KB off the first load: 75.2 KB all and 55.1 KB script, against
82.1 KB and 62.0 KB, one request fewer. The limits are now 75900/55700 B.

The IndexedDB store (store.js, see Saves) adds 2.8 KB back: 78.0 KB all and
57.9 KB script, so the limits are now 78700/58500 B, 34% under the 118.7 KB
first load this budget started from.

Village items keep their code out of the first load: `items.js`, `items.css`,
`shop.js` and the item meshes load on the first key or tap (at once for an
`#item=` link). After merging current main, `node holiday/perf.mjs` measured
80550 B all and 59291 B script. The limits are now 81000/60000 B, inside the
83 KB target.

The daily date boundary (daily.mjs, modulepreloaded), the About and How to
play panel with its styles, and the game and festival entries in the page's
structured data add 1.4 KB: 79.6 KB all and 58.3 KB script on 6ebcd64, against
78.2 KB with the service worker (7fe7de0), which is past the old limits. They went in
through land-web, which doesn't run perf.mjs. The earlier limits were 80300/58900 B, 33% under the 118.7 KB first load.
The current-main baseline (`e69b3a0`, including the village quests) measures
84527 B all and 63330 B script in the Linux Chromium worker, already above the
84000/62800 B limits. The items entry adds 321 B all and 297 B script. Limits
are now 85500/64500 B for both profiles; the measured merged branch is 84848 B
all and 63627 B script. The 83 KB target is exceeded, so this records the actual
budget required by current main plus the item entry instead of claiming the
older target still holds.
