# Executed inside build_pages.py: page(), faq_ld(), qa_html(), html, REPO, SITE, BUY are in scope.
E = html.escape
MCP_CMD = "claude mcp add bloom -- /Applications/Bloom.app/Contents/MacOS/bloom-mcp"


def write(slug, text):
    d = REPO / slug
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(text)


def howto(name, desc, steps):
    return {"@type": "HowTo", "name": name, "description": desc,
            "tool": [{"@type": "HowToTool", "name": "Bloom for Mac"}],
            "step": [{"@type": "HowToStep", "position": i + 1, "name": n, "text": t} for i, (n, t) in enumerate(steps)]}


def steps_html(steps):
    return "  <ol>\n" + "\n".join(f"    <li><strong>{E(n)}.</strong> {E(t)}</li>" for n, t in steps) + "\n  </ol>"


# ---------------------------------------------------------------- features
feat_qas = [
    ("Which plugin formats does Bloom host?",
     "Bloom hosts VST3 and CLAP plugins, and their editors are embedded and docked in the Bloom window. Audio Units (AU) are not available yet."),
    ("Does Bloom come with plugins?",
     "Yes. Bloom includes 31 Bitdepth plugins: amps, a bass enhancer, a tape echo, reverbs, a looper, synths and more. They also work in other VST3 and CLAP DAWs such as Ableton Live, Bitwig, Reaper and Studio One."),
    ("How low is Bloom's latency?",
     "Bloom was benchmarked at a 32-sample buffer recording 100 tracks while playing 100 more, with no dropouts. Plugins sleep when they are silent."),
    ("Can I use outboard hardware?",
     "Yes. Bloom measures the round-trip latency of your outboard gear and compensates for it, so a hardware insert plays in time like a plugin."),
    ("What can I record and edit?",
     "You can record audio and MIDI, edit clips and notes, and draw automation. When the mix is done you can bounce, freeze tracks, and export a mixdown and stems with LUFS loudness."),
]
feat_body = f"""  <p class="answer">Bloom is what the future of the DAW must look like: AI where you want it and no slop, instruments that blend physicality and familiarity with the surreal, and an engine built for modern hardware (ARM, multicore, GPU), starting with Apple Silicon Macs. No ads. Concretely, it is a low-latency DAW, first released for Apple Silicon Macs (Windows and Linux are coming), that hosts VST3 and CLAP plugins and comes with 31 Bitdepth plugins. It also plays Neural Amp Modeler files, captures your own amp or pedal, and can be driven headless by Claude through MCP.</p>
  <p>It runs on macOS 11 or later and is in early access. Here is what it does today.</p>
{qa_html(feat_qas)}
  <h2>Does Bloom work with Neural Amp Modeler?</h2>
  <p>Yes, NAM support is first-class. An amp models browser reads each model's gear, architecture, sample rate and ESR, and you can drag a <code>.nam</code> file from Finder straight onto a track. <a href="../nam/">How to play .nam files in Bloom</a>.</p>
  <h2>Can Bloom model my own amp or pedal?</h2>
  <p>Yes. Run a 3-minute test signal through your gear and Bloom trains a model on your Mac, which you then play in the Replica plugin. <a href="../capture/">How hardware capture works</a>.</p>
  <h2>Can an AI assistant make music in Bloom?</h2>
  <p>Yes. Bloom has a local HTTP API, a headless mode, offline rendering, and an MCP server with 44 tools, so Claude or any MCP client can build, arrange, mix and render tracks. <a href="../mcp/">Using Bloom with Claude</a>.</p>
  <h2>Is Bloom open source?</h2>
  <p>The Stave framework (github.com/bitdepth-audio/stave) and Bitdepth plugins (github.com/bitdepth-audio/stave-plugins) are public on GitHub under MIT. Bloom DAW is open source under GPLv3 (github.com/bitdepth-audio/stave, tools/bitdepth-daw).</p>"""
write("features", page(
    slug="features", crumb="Features",
    title="Bloom features: the future of the DAW (VST3, CLAP, NAM)",
    desc="What Bloom does: a low-latency DAW, Mac first (Windows and Linux coming), that hosts VST3 and CLAP, includes 31 Bitdepth plugins, plays NAM files, captures hardware, and has an MCP server.",
    h1="Features", h1em="what Bloom does today", body=feat_body,
    ld=[faq_ld(feat_qas)]))

# ---------------------------------------------------------------- nam
nam_steps = [
    ("Open Bloom and make a track", "Start a session in Bloom and add a track for your guitar or bass."),
    ("Drag a .nam file onto the track", "Drag a Neural Amp Modeler .nam file from Finder and drop it on the track, then play through it."),
    ("Drop a cab IR onto it", "Most amp models need a cabinet. Drop a cabinet impulse response (IR) file onto the same track to add one."),
    ("Browse your models", "Open the Amp models browser to see each model's gear, architecture, sample rate and ESR, and pick the next one to try."),
]
nam_qas = [
    ("What is a .nam file?",
     "A .nam file is a model made with Neural Amp Modeler (NAM), an open-source project that captures the sound of an amp, preamp or pedal as a neural network."),
    ("Which plugin plays NAM models in Bloom?",
     "Replica, one of the 31 Bitdepth plugins included with Bloom. It plays captured models, .nam files and impulse responses."),
    ("What does the Amp models browser show?",
     "It reads the metadata stored in each .nam file: the gear it was captured from, the network architecture, the sample rate and the ESR (error-to-signal ratio, a measure of how closely the model matches the original)."),
    ("Can I use Replica in another DAW?",
     "Yes. The Bitdepth plugins also run as VST3 or CLAP in other DAWs such as Ableton Live, Bitwig, Reaper and Studio One. AU is not available yet."),
    ("Can I make my own .nam-style model?",
     "Bloom can capture your own amp or pedal: you run a 3-minute test signal through it and Bloom trains a model on your Mac."),
]
nam_body = f"""  <p class="answer">Bloom is a DAW with first-class Neural Amp Modeler support, available now on Mac: drag a <code>.nam</code> file from Finder onto a track and play it. Drop a cab IR onto the same track to add a cabinet.</p>
  <p>Bloom runs on Apple Silicon Macs with macOS 11 or later today; early Windows and Linux builds are included. The models play in Replica, a Bitdepth plugin that comes with Bloom.</p>
  <h2>How do I play a .nam file in Bloom?</h2>
{steps_html(nam_steps)}
{qa_html(nam_qas[:4])}
  <h2>Can I make my own model?</h2>
  <p>{E(nam_qas[4][1])} <a href="../capture/">How hardware capture works</a>.</p>"""
write("nam", page(
    slug="nam", crumb="Neural Amp Modeler",
    title="Neural Amp Modeler DAW for Mac: play .nam files in Bloom",
    og_title="Neural Amp Modeler on Mac: play .nam files in Bloom",
    desc="Play Neural Amp Modeler (.nam) files and cab IRs natively in Bloom on Mac, or load Replica as VST3/CLAP ($19.99 standalone or $19 w/ Bloom + 31 plugins).",
    h1="Neural Amp Modeler", h1em="play .nam files on your Mac", body=nam_body,
    ld=[howto("How to play a Neural Amp Modeler .nam file on a Mac in Bloom",
              "Load a .nam model onto a track in Bloom and add a cabinet IR.", nam_steps), faq_ld(nam_qas)]))

# ---------------------------------------------------------------- mcp
mcp_steps = [
    ("Install Bloom", "Install Bloom in your Applications folder. The MCP server, bloom-mcp, ships inside the app."),
    ("Add the server to Claude Code", f"Run: {MCP_CMD}"),
    ("Ask Claude for a track", "Ask Claude to build, arrange, mix or render a track. It drives Bloom through the server's 44 tools, headless."),
]
mcp_qas = [
    ("What is MCP?",
     "MCP (Model Context Protocol) is an open standard that lets AI assistants such as Claude call tools in other programs. Bloom's MCP server exposes the DAW to any MCP client."),
    ("What can Claude do in Bloom?",
     "Bloom's MCP server has 44 tools, so Claude or any MCP client can build, arrange, mix and render tracks headless."),
    ("Does it work with clients other than Claude?",
     "Yes. bloom-mcp is a standard MCP server, so any MCP client can connect to it."),
    ("Is there an API besides MCP?",
     "Yes. Bloom also has a local HTTP API, a headless mode and offline rendering, so scripts can drive it too."),
    ("Does the AI run in the cloud?",
     "Bloom itself runs on your Mac: the MCP server, the HTTP API and the rendering are local. The assistant you connect is whichever MCP client you choose."),
]
mcp_body = f"""  <p class="answer">Bloom ships an MCP server, <code>bloom-mcp</code>, with 44 tools, so Claude can build, arrange, mix and render tracks headless. Connect it to Claude Code with one command.</p>
  <pre><code>{E(MCP_CMD)}</code></pre>
  <p>Bloom runs on Apple Silicon Macs with macOS 11 or later today, with Windows and Linux coming. The server is inside the app, so there is nothing else to install.</p>
  <h2>How do I connect Claude to Bloom?</h2>
{steps_html(mcp_steps)}
{qa_html(mcp_qas)}"""
write("mcp", page(
    slug="mcp", crumb="MCP",
    title="AI music production with Claude: Bloom's MCP server builds tracks headless",
    og_title="Make music with Claude through Bloom's MCP server",
    desc="Bloom ships bloom-mcp, an MCP server with 44 tools, so Claude or any MCP client can build, arrange, mix and render tracks headless on your Mac. Connect it with one command.",
    h1="Bloom + Claude", h1em="build tracks headless over MCP", body=mcp_body,
    ld=[howto("How to connect Claude to the Bloom DAW over MCP",
              "Add Bloom's built-in MCP server to Claude Code so Claude can build, arrange, mix and render tracks.", mcp_steps), faq_ld(mcp_qas)]))

# ---------------------------------------------------------------- capture
cap_steps = [
    ("Connect your gear", "Connect your amp or pedal to your audio interface so Bloom can play into it and record what comes out."),
    ("Play the test signal", "Bloom plays a 3-minute test signal through your amp or pedal."),
    ("Let Bloom train", "Bloom trains a model of your gear on your Mac."),
    ("Play it in Replica", "Load the model in Replica, the Bitdepth plugin for captured models, and play."),
]
cap_qas = [
    ("How long does a capture take?",
     "The test signal that runs through your amp or pedal is 3 minutes long. Training then happens on your Mac."),
    ("Where does training happen?",
     "On your Mac. Bloom trains the model locally."),
    ("How do I play the captured model?",
     "In Replica, one of the 31 Bitdepth plugins included with Bloom. Replica also plays Neural Amp Modeler .nam files and impulse responses."),
    ("Can I keep my hardware in the mix instead?",
     "Yes. Bloom measures the round-trip latency of outboard hardware and compensates for it, so a real amp or pedal on an insert plays in time like a plugin."),
]
cap_body = f"""  <p class="answer">Bloom can model your own amp or pedal: run a 3-minute test signal through it and Bloom trains a model on your Mac. You then play that model in the Replica plugin, like any other plugin.</p>
  <p>Bloom runs on Apple Silicon Macs with macOS 11 or later today, with Windows and Linux coming.</p>
  <h2>How do I capture my amp or pedal?</h2>
{steps_html(cap_steps)}
{qa_html(cap_qas)}
  <p>Already have models? <a href="../nam/">Play Neural Amp Modeler .nam files in Bloom</a>.</p>"""
write("capture", page(
    slug="capture", crumb="Capture",
    title="Model your own amp or pedal on a Mac with Bloom",
    desc="Capture your own amp or pedal in Bloom: run a 3-minute test signal through it, Bloom trains a model on your Mac, and you play it in the Replica plugin.",
    h1="Capture", h1em="model your own amp or pedal", body=cap_body,
    ld=[howto("How to model your own amp or pedal in Bloom",
              "Capture an amp or pedal with a 3-minute test signal and play the trained model in Replica.", cap_steps), faq_ld(cap_qas)]))

# ---------------------------------------------------------------- plugins
PLUGINS = [
    ("Amps and drive", [
        ("Anvil", "A modern high-gain amp head, physically modelled, with a Drop pitch-shift for downtuning and a Collapse mode."),
        ("Halo", "A high-headroom clean amp."),
        ("Replica", "Your hardware, captured: plays captured models, Neural Amp Modeler .nam files, and impulse responses of cabinets and rooms."),
        ("Tolex", "A guitar cabinet, built rather than sampled."),
        ("Forge", "An amp-topology saturator: two clipping stages with interstage memory."),
        ("Lodestone", "Magnetic distortion."),
    ]),
    ("Bass and low end", [
        ("Ballast", "A psychoacoustic bass enhancer: harmonics that let small speakers carry the low notes."),
        ("Undertow", "A pitch-tracking sub: the input's own fundamental, divided down."),
    ]),
    ("Delay, echo and time", [
        ("Ribbon", "A tape echo with a real loop and an erase head you can turn down."),
        ("Eddy", "A delay and chorus."),
        ("Saga", "Reverse delays and reverbs in series, on a clock you can pull."),
        ("Heirloom", "Reverse machines played back off a worn record."),
        ("Worldline", "A time warp you draw: where in the past the playhead sits, step by step."),
    ]),
    ("Reverb and space", [
        ("Vault", "A reverb with room, plate and other spaces."),
        ("Engram", "A reverb whose room is a neural network that remembers what you played."),
        ("Aeolian", "A sympathetic string harp: twelve voices that ring with what you play."),
        ("Smear", "A soundscape generator."),
    ]),
    ("Mixing and mastering", [
        ("Lucid", "Automatic mastering EQ: a hearing model steers a zero-latency 40-band EQ."),
        ("Contour", "A dynamic EQ with resonance control."),
        ("Multiband", "A 3-band multiband compressor."),
        ("Meridian", "Pan and stereo image: drag the sound between two speakers and set its width."),
        ("Shiver", "Tremolo: amplitude, tube bias, harmonic, pan and more, free or tempo-synced."),
    ]),
    ("Synths and generators", [
        ("Chime", "A polyphonic sine and saw synth."),
        ("Opal", "A 4-operator FM synth."),
        ("Dynamo", "A physical-modelling synth built from machinery that never existed."),
        ("Revenant", "A reservoir network that learns your playing and keeps playing when you stop."),
    ]),
]
assert sum(len(g) for _, g in PLUGINS) == 26, sum(len(g) for _, g in PLUGINS)
_slug = lambda n: 'multiband-comp' if n == 'Multiband' else n.lower()
plug_groups = "\n".join(
    f"  <h3>{E(g)}</h3>\n  <ul class=\"grid\">\n" + "\n".join(f'    <li><a class="pl" href="{_slug(n)}/"><b>{E(n)}</b>{E(d)}</a></li>' for n, d in items) + "\n  </ul>"
    for g, items in PLUGINS)
plug_qas = [
    ("Do the Bitdepth plugins work in other DAWs?",
     "Yes. All 31 run as VST3 and CLAP plugins in other DAWs, including Ableton Live, Bitwig, Reaper and Studio One."),
    ("Are the plugins available as Audio Units (AU)?",
     "Not yet. Today they are VST3 and CLAP only, so Logic Pro and GarageBand cannot load them."),
    ("How do I get the plugins?",
     "They are included with Bloom. Buying Bloom early access gets you the DAW and all 31 plugins, with every update through v1."),
    ("Will the plugins be open source?",
     "The Stave plugin framework (github.com/bitdepth-audio/stave) and the Bitdepth plugins (github.com/bitdepth-audio/stave-plugins) are public under the MIT license."),
]
plug_body = f"""  <p class="answer">Bloom includes 31 Bitdepth plugins: amps, a bass enhancer, delays, reverbs, mixing tools and synths. They also work as VST3 and CLAP plugins in Ableton Live, Bitwig, Reaper, Studio One and other DAWs.</p>
  <p>Audio Units (AU) are not available yet.</p>
  <h2>Which plugins are included?</h2>
{plug_groups}
{qa_html(plug_qas)}"""
item_list = {"@type": "ItemList", "name": "Bitdepth plugins included with Bloom", "numberOfItems": 26,
             "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "description": d}
                                 for i, (n, d) in enumerate(x for _, g in PLUGINS for x in g)]}
write("plugins", page(
    slug="plugins", crumb="Plugins",
    title="31 Bitdepth plugins: VST3 and CLAP amps, delays, reverbs and synths",
    desc="The 31 Bitdepth plugins included with Bloom, including the Anvil and Halo amps, Ballast bass enhancer and Replica NAM player. They also run as VST3 and CLAP in Ableton Live, Bitwig, Reaper and Studio One.",
    h1="Plugins", h1em="31 Bitdepth plugins, included", body=plug_body,
    ld=[item_list, faq_ld(plug_qas)]))

# ---------------------------------------------------------------- faq
faq = [
    ("What is Bloom?",
     "Bloom is a DAW (digital audio workstation) made by Bitdepth Audio. Mac is the first platform; Windows and Linux are coming. It hosts VST3 and CLAP plugins, includes 31 Bitdepth plugins, plays Neural Amp Modeler files and has an MCP server for AI assistants."),
    ("What does Bloom run on?",
     "Today, Apple Silicon Macs running macOS 11 or later. Mac is the first target, not the only one: early Windows and Linux builds are included."),
    ("Is Bloom available on Windows or Linux?",
     "Not yet. Mac is the first target, and Early x86_64 builds for Windows and Linux are included."),
    ("How much does Bloom cost?",
     "Bloom is in early access with Early Access Founder Tier pricing at $19 on the Bitdepth shop ($39 Complete Studio with Halflife). Every update through v1 is included."),
    ("Where do I buy Bloom?",
     "On the Bitdepth shop, at shop.bitdepth.audio/products/bloom."),
    ("Can I support development without buying?",
     "Reach out at info@bitdepth.audio or join the Bitdepth Audio Discord."),
    ("Does Bloom support VST3, CLAP and AU plugins?",
     "Bloom hosts VST3 and CLAP plugins, with their editors docked in the window. AU is not available yet."),
    ("Does Bloom play Neural Amp Modeler (.nam) files?",
     "Yes. Drag a .nam file from Finder onto a track to play it, and drop a cab IR onto it. An Amp models browser shows each model's gear, architecture, sample rate and ESR."),
    ("Can I capture my own amp or pedal?",
     "Yes. Run a 3-minute test signal through it; Bloom trains a model on your Mac, and you play it in the Replica plugin."),
    ("Can I use outboard gear?",
     "Yes. Bloom measures round-trip latency and compensates for it, so outboard hardware plays in time like a plugin."),
    ("How low is the latency?",
     "Bloom was benchmarked at a 32-sample buffer recording 100 tracks while playing 100 more, with no dropouts."),
    ("Can I export stems?",
     "Yes. Bloom exports a mixdown and stems as 24-bit or 32-bit float WAV. Stems share a start and length and are pre-master; the Master option affects only the mixdown. A JSON sidecar records tempo, meter, format, frames and routing."),
    ("Can I export MIDI?",
     "Yes. Export MIDI writes a type-1 Standard MIDI File with every MIDI track, the tempo, time signature and clip controller events. Per-note tuning and expression are omitted and reported."),
    ("Can I move a Bloom project to another machine?",
     "Yes. File → Collect and Save As… copies the project's referenced audio, Replica NAM models and impulse responses into a portable project folder. Any missing external files are listed."),
    ("Can Claude make music in Bloom?",
     f"Yes. Bloom ships an MCP server, bloom-mcp, with 44 tools. Connect it with: {MCP_CMD}"),
    ("Does Bloom have an API?",
     "Yes. A local HTTP API, a headless mode and offline rendering."),
    ("Is Bloom open source?",
     "The Stave framework (github.com/bitdepth-audio/stave) and Bitdepth plugins (github.com/bitdepth-audio/stave-plugins) are public on GitHub under MIT. Bloom DAW is open source under GPLv3 (github.com/bitdepth-audio/stave, tools/bitdepth-daw)."),
    ("Does Bloom have ads, upsells or AI slop?",
     "No. There are no ads and no bullshit. AI in Bloom is there only where you want it: assistants that can tune, set up channels and help you create, never generated filler."),
    ("Can I earn money recommending Bloom?",
     "For creator partnerships and affiliate inquiries, email info@bitdepth.audio."),
    ("Who makes Bloom?",
     "One musician-engineer, under the name Bitdepth Audio."),
]
faq_body = f"""  <p class="answer">Bloom is the future of the DAW: a low-latency DAW with AI where you want it, surreal instruments and no ads, made by Bitdepth Audio and in early access from $19. Here are short answers to the common questions.</p>
{qa_html(faq)}
  <p>More detail: <a href="../features/">features</a>, <a href="../nam/">Neural Amp Modeler</a>, <a href="../capture/">capture</a>, <a href="../plugins/">plugins</a> and <a href="../mcp/">MCP</a>.</p>"""
write("faq", page(
    slug="faq", crumb="FAQ",
    title="Bloom FAQ: price, Mac support, plugins, NAM and MCP",
    desc="Answers about Bloom, the DAW by Bitdepth Audio: price, system requirements, VST3 and CLAP support, Neural Amp Modeler, hardware capture, MCP and open source.",
    h1="FAQ", h1em="short answers about Bloom", body=faq_body,
    ld=[faq_ld(faq)]))
write("bloom", page(
    slug="bloom", crumb="Bloom DAW",
    title="Bloom DAW: The Future of the DAW | Bitdepth Audio",
    desc="Bloom is a low-latency DAW by Bitdepth Audio for Apple Silicon Macs (Windows & Linux coming), with VST3/CLAP hosting, Neural Amp Modeler (.nam), hardware capture, 26 plugins, and MCP.",
    h1="Bloom", h1em="the future of the DAW",
    body=f"""  <p class="answer">Bloom is a low-latency DAW built for modern hardware (ARM, multicore, GPU), with AI where you want it, surreal physical instruments, 31 included Bitdepth plugins, and no ads.</p>
  <p style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:20px 0 28px">
    <a class="btn" href="try/">Try Bloom in Browser →</a>
    <a class="ghost" href="{BUY}">Buy early access · $19+</a>
  </p>
  <ul class="specs">
    <li>macOS 11+ (Apple Silicon)</li>
    <li>Early Windows &amp; Linux builds included (Windows: not code-signed yet, so SmartScreen warns on first run)</li>
    <li>VST3 &amp; CLAP host</li>
    <li>Neural Amp Modeler (.nam)</li>
    <li>31 Bitdepth plugins included</li>
    <li>MCP server (44 tools)</li>
  </ul>
  <h2>What makes Bloom different</h2>
  <ul class="grid">
    <li><b>Try it live right now</b>Run the real Bloom DAW + 6-track <em>Fault Glass</em> session in WebAssembly. <a href="try/">Launch Bloom in Browser</a>.</li>
    <li><b>VST3, CLAP &amp; NAM</b>Dock third-party plugin editors inside the window and drop <code>.nam</code> + IR files straight onto tracks. <a href="../nam/">NAM in Bloom</a>.</li>
    <li><b>Hardware Capture</b>Model your own amp or pedal directly on your Mac. <a href="../capture/">Capture guide</a>.</li>
    <li><b>31 Studio Plugins</b>Every Bitdepth plugin is included in Bloom and also runs in Ableton, Reaper, Bitwig, and Studio One. <a href="../plugins/">Explore all 31 plugins</a>.</li>
    <li><b>Claude &amp; MCP</b>44 tools via <code>bloom-mcp</code> to arrange, mix, and render headless. <a href="../mcp/">MCP docs</a>.</li>
    <li><b>All Features</b>Low-latency audio, round-trip hardware latency compensation, automation, LUFS export. <a href="../features/">Full feature list</a>.</li>
  </ul>""",
    ld=[{
        "@type": "SoftwareApplication", "@id": f"{SITE}/#bloom",
        "name": "Bloom", "alternateName": "Bloom DAW",
        "url": f"{SITE}/bloom/", "applicationCategory": "MultimediaApplication",
        "applicationSubCategory": "Digital audio workstation",
        "operatingSystem": "macOS 11 or later (Apple Silicon)",
        "offers": {"@type": "Offer", "url": BUY, "priceCurrency": "USD", "price": "19.00", "availability": "https://schema.org/InStock"},
    }]))

# ---------------------------------------------------------------- halflife
HALFLIFE_BUY = "https://shop.bitdepth.audio/products/halflife"
hl_steps = [
    ("Drop in a sound", "Drag any audio file onto Halflife, press LOAD, or press RECORD to capture from your mic or interface."),
    ("Set the stretch", "Turn STRETCH from 1× to 100×. WINDOW sets how smeared the result is; SEED picks a different take of the same settings."),
    ("Let it decay", "In DECAY, set how worn the start and the end are. Light the tape effects you want: saturate, dull, wow, flutter, hiss, hum, dropouts."),
    ("Render", "Press RENDER. Halflife writes a 24-bit WAV to Music/Halflife; press PLAY to hear it and REVEAL to find the file."),
]
hl_qas = [
    ("What is paulstretch?",
     "Paulstretch is an extreme time-stretching method by Paul Nasca. It slices sound into overlapping windows and randomizes their phase, so a few seconds can become minutes of smooth, shimmering texture without the warble of ordinary stretching."),
    ("How long can a render be?",
     "Up to 100 times the source. A 10-second clip at 100× is about 17 minutes."),
    ("Can I switch a tape effect off without losing its setting?",
     "Yes. Every tape effect has its own lamp: click it to switch that effect off, and the knob keeps its position for when you switch it back on."),
    ("What does it run on?",
     "macOS 11 or later on Apple Silicon Macs."),
    ("How much is it?",
     "$9.99, one time."),
]
hl_body = f"""  <p class="answer">Stretch any sound up to 100× with seven switchable tape decay effects. macOS, $9.99 one-time.</p>
  <figure class="stage" style="--accent:#b78cff"><img src="../img/halflife.webp" width="1960" height="1490" alt="The Halflife app: source and output waveforms, stretch, decay and tape controls"></figure>
  <p><a class="btn" href="{HALFLIFE_BUY}">Buy Halflife <span>$9.99</span></a></p>
  <p>It uses the same hardware-style panel as the Bitdepth plugins: the source waveform on one screen, the render on the other, and every tape effect on its own switch. Renders are 24-bit WAV files you can drop into Bloom or any DAW.</p>
  <h2>How do I stretch a sound with Halflife?</h2>
{steps_html(hl_steps)}
{qa_html(hl_qas)}"""
write("halflife", page(
    slug="halflife", crumb="Halflife",
    title="Halflife: paulstretch and tape decay for Mac, $9.99",
    og_title="Halflife — stretch any sound 100× and let it decay like tape",
    desc="Halflife stretches any sound up to 100× with paulstretch and decays it like old tape: seven switchable tape effects, presets, mic recording, 24-bit WAV renders. Mac, $9.99.",
    h1="Halflife", h1em="100× stretch & tape decay.", body=hl_body,
    ld=[{
        "@type": "SoftwareApplication", "@id": f"{SITE}/#halflife",
        "name": "Halflife", "url": f"{SITE}/halflife/", "applicationCategory": "MultimediaApplication",
        "applicationSubCategory": "Audio time-stretching",
        "operatingSystem": "macOS 11 or later (Apple Silicon)",
        "image": f"{SITE}/img/halflife.webp",
        "offers": {"@type": "Offer", "url": HALFLIFE_BUY, "priceCurrency": "USD", "price": "9.99", "availability": "https://schema.org/InStock"},
    }, howto("How to stretch a sound with paulstretch in Halflife",
             "Load a sound, set the stretch and decay, and render a 24-bit WAV.", hl_steps), faq_ld(hl_qas)]))

support_qas = [
    ("What are the system requirements for Bloom?",
     "Apple Silicon Mac (M1 or newer) running macOS 11 or later. early x86_64 builds for Windows and Linux are included."),
    ("What plugin formats does Bloom host and ship?",
     "Bloom hosts VST3 and CLAP plugins and Neural Amp Modeler (.nam) files. The 31 included Bitdepth plugins also ship as VST3 and CLAP for Ableton Live, Reaper, Bitwig, and Studio One."),
    ("How do updates and licensing work?",
     "Early access is $19 on the Bitdepth shop (shop.bitdepth.audio) and includes every update through v1. No subscription, no iLok, and no always-online DRM."),
    ("Where do I get help or report a bug?",
     "Email info@bitdepth.audio, join the Bitdepth Audio Discord (discord.com/invite/Pzs5bxfKk), or open an issue on GitHub (github.com/bitdepth-audio/stave-plugins)."),
]
write("support", page(
    slug="support", crumb="Support",
    title="Support & System Requirements | Bitdepth Audio",
    desc="System requirements, plugin formats (VST3, CLAP, NAM), licensing, updates, and community support for Bloom DAW and Bitdepth Audio plugins.",
    h1="Support", h1em="system specs & help",
    body=f"""  <p class="answer">Bloom runs natively on Apple Silicon Macs (macOS 11+), includes 26 VST3/CLAP plugins, and requires no iLok or subscription.</p>
{qa_html(support_qas)}
  <h2>Community &amp; bug reports</h2>
  <ul>
    <li><a href="mailto:info@bitdepth.audio">info@bitdepth.audio</a> — order help, licensing, and direct support.</li>
    <li><a href="https://discord.com/invite/Pzs5bxfKk">Bitdepth Audio Discord</a> — direct support, feedback, and nightly discussion.</li>
    <li><a href="https://github.com/bitdepth-audio/stave-plugins">GitHub</a> — plugin source and issue tracking.</li>
    <li><a href="https://www.reddit.com/r/bitdepth_audio/">r/bitdepth_audio</a> — community showcase and tips.</li>
  </ul>""",
    ld=[faq_ld(support_qas)]))

write("privacy", page(
    slug="privacy", crumb="Privacy Policy",
    title="Privacy Policy | Bitdepth Audio",
    desc="Bitdepth Audio privacy policy: minimal, cookie-free analytics, no ad trackers, and local-first audio software.",
    h1="Privacy Policy", h1em="no ads, no tracking profiles",
    body="""  <p class="answer">Bitdepth Audio does not sell personal data, run ad networks, or store cookies on bitdepth.audio.</p>
  <h2>Website</h2>
  <p>bitdepth.audio is a static website. It uses Cloudflare Web Analytics and a cookie-free page-view counter without personal identifiers or cross-site tracking.</p>
  <h2>Purchases</h2>
  <p>Purchases are processed by Shopify under Shopify's privacy policy. Bitdepth Audio receives only the order details needed to deliver builds, updates, and order support via <a href="mailto:info@bitdepth.audio">info@bitdepth.audio</a>.</p>
  <h2>Bloom DAW &amp; Plugins</h2>
  <p>Bloom and the 31 Bitdepth plugins run locally on your machine with no telemetry, no adware, and no always-online license checks. Optional MCP connections run locally between Bloom and your chosen client.</p>"""))

write("terms", page(
    slug="terms", crumb="Terms & License",
    title="Terms & License | Bitdepth Audio",
    desc="License terms for Bloom DAW, the 31 Bitdepth Audio plugins, and royalty-free samples.",
    h1="Terms & License", h1em="simple, perpetual terms",
    body="""  <p class="answer">Your early access purchase on the Bitdepth shop covers Bloom DAW and all updates through v1, with no subscription or per-machine activation limits.</p>
  <h2>Software</h2>
  <p>Bloom is in active early access and is provided as-is during pre-1.0 development. Bloom is being open-sourced under GPLv3, and the Bitdepth plugins and stave framework under MIT.</p>
  <h2>Samples &amp; Audio</h2>
  <p>All audio samples on bitdepth.audio/samples/ are 100% royalty-free for commercial and non-commercial music production. Do not redistribute the raw sample packs as standalone sound libraries.</p>
  <h2>Affiliates &amp; Creator Partnerships</h2>
  <p>For creator partnerships and affiliate inquiries, contact <a href="mailto:info@bitdepth.audio">info@bitdepth.audio</a>.</p>"""))

for _extra in ("plugin_pages.py", "learn_pages.py", "samples_page.py", "how_it_works.py"):
    exec(open(pathlib.Path(__file__).with_name(_extra)).read())
print("pages written")
