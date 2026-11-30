# Copy awaiting review

These pages are committed on `site` but not landed on `main`. Each one opens with a two-sentence answer, uses question-shaped H2s, and carries FAQPage, HowTo or ItemList JSON-LD. Every claim comes from the approved fact list. Lines that go beyond that list are flagged **[check]**.

The commit also adds a small mono nav to the homepage header (Features, NAM, Capture, Plugins, MCP, FAQ). It adds the six pages to `sitemap.xml` and `llms.txt`, and adds `overflow-wrap` to `site.css` so long paths wrap on phones. The homepage still has no scroll at 1200x707, 1200x700, 768x1024, 390x844, 390x667 and 360x640. On phones the nav wraps to its own row under the header.

To land: delete this file (Pages would serve it), commit, then run `ctrl queue add bitdepth-audio/land-domain-site <sha>`.

## /features/ — "Bloom features: a low-latency Mac DAW with VST3, CLAP and NAM"
- Answer: a low-latency DAW for Apple Silicon Macs that hosts VST3 and CLAP and comes with 26 Bitdepth plugins. It also plays NAM, captures hardware and can be driven by Claude over MCP.
- VST3 and CLAP with docked editors; no AU yet.
- The 26 plugins also work in Ableton Live, Bitwig, Reaper and Studio One.
- 32-sample buffer: recording 100 tracks while playing 100 more, with no dropouts. Plugins sleep when silent.
- Outboard round-trip latency compensation.
- Record audio and MIDI, edit clips and notes, automation, bounce, freeze, mixdown and stems with LUFS.
- Being open-sourced (GPLv3 for Bloom, MIT for the plugins and framework). The code is not public yet.

## /nam/ — "Neural Amp Modeler DAW for Mac: play .nam files in Bloom"
- Answer: first-class NAM support. Drag a `.nam` from Finder onto a track, then drop a cab IR onto it.
- HowTo: make a track, drag the .nam, drop the IR, browse models.
- The Amp models browser shows gear, architecture, sample rate and ESR.
- Replica plays the models, and it works in other VST3/CLAP DAWs.
- **[check]** Defines NAM as "an open-source project that captures the sound of an amp, preamp or pedal as a neural network" (general knowledge, not from the fact list).
- **[check]** Explains ESR as "error-to-signal ratio, a measure of how closely the model matches the original".

## /capture/ — "Model your own amp or pedal on a Mac with Bloom"
- Answer: run a 3-minute test signal through your gear, Bloom trains a model on your Mac, and you play it in Replica.
- **[check]** HowTo step 1: "Connect your amp or pedal to your audio interface so Bloom can play into it and record what comes out." This reamp routing is inferred.
- The page also mentions outboard latency compensation as an alternative.

## /plugins/ — "26 Bitdepth plugins: VST3 and CLAP amps, delays, reverbs and synths"
- Answer: 26 included plugins that also run as VST3 and CLAP in Ableton Live, Bitwig, Reaper and Studio One.
- All 26 are listed with one line each. Names and lines come from `stave-plugins/plugins/*/Cargo.toml` descriptions and `lib.rs` headers. The Anvil, Halo, Ballast and Replica lines also use the approved facts.
- **[check]** Groupings: Amps and drive, Bass and low end, Delay/echo/time, Reverb and space, Mixing and mastering, Synths and generators.
- **[check]** The `multiband-comp` crate is shown as "Multiband" (its lib.rs calls it "Stave Multiband").
- **[check]** Contour is described as "a dynamic EQ with resonance control", from lib.rs. Its Cargo description still says "scaffold: honest passthrough", so confirm it ships.
- **[check]** Vault is described as "a reverb with room, plate and other spaces", from its topology list.
- **[check]** The approved facts mention a looper, but the page does not say which plugin it is. Add it if you want it named.
- **[check]** "Logic Pro and GarageBand cannot load them" (inferred from no AU).
- The plugins and framework are being open-sourced under MIT.

## /mcp/ — "AI music production with Claude: Bloom's MCP server builds tracks headless"
- Answer: `bloom-mcp` has 35 tools, so Claude can build, arrange, mix and render headless. Connect with one command, shown in a code block.
- HowTo: install Bloom, run `claude mcp add bloom -- /Applications/Bloom.app/Contents/MacOS/bloom-mcp`, then ask Claude.
- Any MCP client works. There is also a local HTTP API, a headless mode and offline rendering.
- **[check]** Defines MCP as "an open standard that lets AI assistants such as Claude call tools in other programs".
- **[check]** "Does the AI run in the cloud?" says Bloom's server, API and rendering are local, and the assistant is whichever client you choose.

## /faq/ — "Bloom FAQ: price, Mac support, plugins, NAM and MCP"
- 16 Q&As, all from the fact list: price tiers, Apple Silicon and macOS 11+, VST3/CLAP and no AU, NAM, capture, outboard, the 32-sample benchmark, stems with LUFS, MCP, the HTTP API, open source, and one musician-engineer.
- **[check]** "Is Bloom available on Windows or Linux? No."

## Every page
- The footer box repeats the founder pricing and macOS 11+ / Apple Silicon, with a Buy button.
- The title, description, canonical, OG and Twitter tags, and the BreadcrumbList are generated from one template.
