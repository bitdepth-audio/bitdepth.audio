# Listings kit

Copy and assets for the places producers look for software. ctrl.work thread
m-b87e0fb1 (Revenue 5/6). The owner creates every account and submits every
listing; agents keep this folder true to the site.

Jekyll does not serve this folder (`_` prefix), so pitch emails stay private.

## Facts (bitdepth.audio, read 2026-12-20)

Every listing uses these and only these. When the site changes, change this
table first, then the files that quote it.

| Fact | Value | Source |
|---|---|---|
| Bloom | DAW + all 31 plugins, $19 early access (reg. $79), one-time, updates through v1 | /bloom/, /llms-full.txt |
| Complete Studio | Bloom + Halflife + 31 plugins + 4 upcoming v1 plugins, $39 (reg. $149) | /llms-full.txt |
| Halflife | macOS app, 1×–100× paulstretch + 7 tape decay switches, 24-bit WAV, $9.99 (reg. $19.99) | /halflife/ |
| Plugins | 31 VST3 + CLAP on macOS, 26 on early Windows/Linux; $14.99/$19.99 each; 5 racks $29 | /llms-full.txt |
| Platforms | macOS 11+ Apple Silicon (DMG); early Windows x86_64 and Linux x86_64 (Windows not code-signed: SmartScreen warns) | /faq/, /trust/ |
| Formats | Bloom hosts VST3 + CLAP (editors docked), MPE/MIDI 2.0, NAM (.nam) + IRs. No AU yet | /faq/ |
| Latency | "benchmarked at a 32-sample buffer recording 100 tracks while playing 100 more, with no dropouts" | /faq/ |
| MCP | bloom-mcp, 44 tools, local; `claude mcp add bloom -- /Applications/Bloom.app/Contents/MacOS/bloom-mcp` | /mcp/ |
| Free | Real Bloom in WebAssembly, 6-track session: /bloom/try/. 26 royalty-free 24-bit WAVs (16 Signature + 10 Session, no credit required): /samples/. 12 Halflife "Destroyed" WAVs: /halflife/ | /samples/, /halflife/ |
| Open source | Stave framework and stave-plugins are MIT. Bloom is NOT open source yet (GPLv3 release being prepared) | /faq/ |
| Maker | One musician-engineer, under the name Bitdepth Audio. Contact info@bitdepth.audio | /faq/ |
| No | subscriptions, iLok, ads | /bloom/ |

Never say: Bloom is open source; AU/Logic plugin support; Intel Mac support;
"signed" for the Windows/Linux builds; "notarized" for any download until
/trust/ shows the signing audit passing (roadmap buyer-trust-2).

## Assets

| Asset | URL | Size | Use |
|---|---|---|---|
| Bloom screenshot (arrangement + mixer) | https://bitdepth.audio/img/bloom-preview.png | 1406×823 | KVR, AlternativeTo, PH gallery 1, HN |
| Social card | https://bitdepth.audio/img/og.png | 1200×630 | PH gallery 2, news post |
| App icon | https://bitdepth.audio/img/apple-touch-icon.png | 180×180 | AlternativeTo logo; PH needs 240×240, upscale or export from the icon source |
| Studio photo | https://bitdepth.audio/img/studio.jpg | | KVR developer page |
| Halflife | https://bitdepth.audio/img/halflife.webp | | KVR Halflife page (convert to PNG/JPG) |
| Plugin cards | https://bitdepth.audio/img/plugins/ | | KVR bundle page, PH gallery |

Video (PH, optional for KVR): the 30–60 s "Claude drives Bloom" capture from the
Reddit launch (m-7ffc30d3) is reused, not recorded twice.

## Tracking

Referrals show in the Cloudflare Web Analytics pull as referrer hosts:

    GET /v1/connections/traffic?org=cmd-ctrl&connection=ctrl%3Aconnection%2Fbitdepth-audio-web-analytics&days=7

Watch `kvraudio.com`, `alternativeto.net`, `producthunt.com`,
`news.ycombinator.com`, `bedroomproducersblog.com`, `audioplugin.deals`.
Baseline 2026-12-14..20: only news.ycombinator.com (16 page views, from the
owner's 12-14 and 12-19 posts). The Revenue 3/6 daily report (m-c8161df3) lists
top referrers; a listing counts as live when its owner page is answered with a URL.

## Files

- `kvr.md`: developer account, Bloom, Halflife, Complete Studio, news post
- `alternativeto.md`: Bloom as an alternative to Logic Pro, Reaper, Ableton Live
- `product-hunt.md`: launch kit
- `show-hn.md`: Show HN draft
- `bedroom-producers-blog.md`, `audio-plugin-deals.md`: pitch emails
