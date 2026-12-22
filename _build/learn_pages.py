# Learn: /learn/ hub + /learn/<slug>/ lessons. Exec'd from pages_content.py.
# To publish a video, set `video` on a lesson: a YouTube id ("yt:XXXXXXXXXXX") or an
# mp4 URL, plus `duration` ("PT2M30S" style for schema, shown as m:ss). Nothing else changes.

SECTIONS = [
    ("start", "Getting started", "Install Bloom, set up your audio interface and make your first recording."),
    ("make", "Making music", "Record, edit clips, write MIDI, use plugins and mix."),
    ("guitar", "Guitar and hardware", "Amp models, outboard gear and capturing your own rig."),
    ("finish", "Finishing", "Export, bounce, freeze and keep your projects safe."),
    ("ai", "AI and automation", "Let Claude or a script drive Bloom."),
]

LESSONS = []


def lesson(slug, section, title, summary, minutes, steps, keys=(), video=None, duration=None):
    LESSONS.append(dict(slug=slug, section=section, title=title, summary=summary, minutes=minutes,
                        steps=steps, keys=list(keys), video=video, duration=duration))


# ---------------------------------------------------------------- getting started
lesson("install", "start", "Install Bloom and open it for the first time",
    "Download Bloom, move it to Applications and open it.", 2,
    [("Download", "After buying on the Bitdepth shop, download the Bloom .dmg file directly from your thank-you page or order status page."),
     ("Install", "Open the .dmg and drag Bloom into the Applications folder."),
     ("Open it", "Open Bloom from Applications. If macOS says it cannot check Bloom, open System Settings, then Privacy and Security, and choose Open Anyway."),
     ("Allow the microphone", "When macOS asks, allow microphone access. Bloom needs it to record from your audio interface."),
     ("Plugins are installed for you", "On launch, Bloom installs the 31 Bitdepth plugins into your Plug-Ins folder, so they also show up in your other DAWs.")])

lesson("audio-setup", "start", "Set up your audio interface",
    "Choose your device and buffer size, and let Bloom find what is plugged in.", 3,
    [("Open Audio Settings", "Press ⌘, to open Audio Settings. Bloom starts on your default audio device at a 64-sample buffer."),
     ("Pick your interface", "Choose your audio interface as the device."),
     ("Pick a buffer size", "Lower buffers mean lower latency while you play; raise it if you hear clicks on a big session."),
     ("Detect connections", "On first run Bloom listens to every input and sends a quiet test tone out of each line output. Inputs with something plugged in become ports and tracks, and outboard gear patched output to input becomes a hardware insert with its latency measured."),
     ("Run it again any time", "Changed your cables? Run Detect Connections again from Audio Settings.")],
    keys=[("⌘,", "Audio Settings")])

lesson("first-recording", "start", "Make your first recording",
    "Add a track, arm it and record.", 3,
    [("Add a track", "Press ⌘T for a new audio track, or ⇧⌘T for a MIDI track."),
     ("Pick the input", "Set the track's input to the port your instrument or mic is plugged into."),
     ("Arm it", "Click the track's red dot to arm it."),
     ("Record", "Press R or the record button, play, then press Space to stop."),
     ("Play it back", "Press Space to play from the start of the selection.")],
    keys=[("⌘T", "New audio track"), ("⇧⌘T", "New MIDI track"), ("R", "Record"), ("Space", "Play and stop")])

# ---------------------------------------------------------------- making music
lesson("clips", "make", "Edit clips: move, trim, fade and crossfade",
    "The arrangement's editing moves, from trimming to crossfades.", 4,
    [("Move and trim", "Drag a clip to move it. Drag its edges to trim it."),
     ("Fades", "Drag the top corners of a clip to set its fade in and fade out."),
     ("Split and duplicate", "Press ⌘E to split at the playhead and ⌘D to duplicate. Copy and paste with ⌘C and ⌘V."),
     ("Crossfade", "Press ⌥⌘F to crossfade a clip into the next one."),
     ("Colour and tidy up", "Right-click a track header to set its colour.")],
    keys=[("⌘E", "Split"), ("⌘D", "Duplicate"), ("⌥⌘F", "Crossfade into next clip")])

lesson("midi", "make", "Write MIDI in the piano roll",
    "Make a MIDI clip, draw notes and set velocity.", 4,
    [("Make a clip", "Double-click a MIDI track's lane to create a clip."),
     ("Open the piano roll", "Double-click the clip."),
     ("Draw notes", "Click to add a note. Drag to move it or drag its end to resize it."),
     ("Velocity", "Use the lane under the notes to set each note's velocity."),
     ("Quantize", "Press ⌘U to quantize the selected notes."),
     ("Play from a controller", "A connected MIDI controller plays the track when it is armed or selected.")],
    keys=[("⌘U", "Quantize")])

lesson("plugins", "make", "Add plugins and open them large",
    "Inserts, the docked plugin view and the expanded editor.", 3,
    [("Add a plugin", "In a mixer strip's Inserts, click + and pick a plugin. Bitdepth plugins are listed first."),
     ("See it docked", "Devices shows the track's plugins docked in the window, not floating."),
     ("Make it bigger", "Double-click an insert's name, or use the expand button on its header, to give that plugin the whole panel. Do it again to go back."),
     ("Automate it", "Any plugin parameter can be automated from the track's lanes."),
     ("Safe mode", "If a plugin crashes Bloom while loading, Bloom turns it off at the next launch. Click it in Inserts to try it again.")])

lesson("mixing", "make", "Mix with sends, returns and automation",
    "Returns, pre- and post-fader sends, solo and automation.", 4,
    [("Add a return", "Press ⌥⌘T for a return track and put a reverb or delay on it."),
     ("Send to it", "Turn up a track's send to that return, pre or post fader."),
     ("Solo in place", "Solo keeps returns audible, so you hear the track with its effects."),
     ("Record automation", "Turn on Automation Arm, then move any control while playing."),
     ("Edit automation", "Open the track's lanes to draw and edit it.")],
    keys=[("⌥⌘T", "New return track")])

lesson("import", "make", "Import audio and use the Browser",
    "Bring in samples and loops from Finder or the Browser.", 2,
    [("Drag from Finder", "Drop audio files onto a track. Bloom reads WAV, AIFF, FLAC, MP3 and M4A."),
     ("Open the Browser", "Press ⌥⌘B to browse your folders inside Bloom."),
     ("Preview and drop", "Preview a file in the Browser, then drag it onto a track.")],
    keys=[("⌥⌘B", "Browser")])

# ---------------------------------------------------------------- guitar and hardware
lesson("nam", "guitar", "Play a Neural Amp Modeler (.nam) model",
    "Drop a .nam file on a track and add a cabinet IR.", 3,
    [("Make a guitar track", "Add an audio track with your guitar's input, and arm it so you can hear yourself."),
     ("Drop the model", "Drag a .nam file from Finder onto the track. Bloom loads it into Replica."),
     ("Add a cabinet", "Load a cab impulse response in Replica's IR slot, and set IR MIX."),
     ("Browse models", "The Amp models browser lists your models with their gear, architecture, sample rate and ESR."),
     ("Use it elsewhere", "Replica is a VST3 and CLAP plugin, so the same model plays in your other DAWs.")])

lesson("hardware-inserts", "guitar", "Use outboard gear as an insert",
    "Run a return through hardware and keep it in time.", 4,
    [("Patch it", "Connect an interface output to the gear's input, and the gear's output to an interface input."),
     ("Detect it", "Run Detect Connections in Audio Settings. Bloom finds the loop and measures its round trip."),
     ("Use it on a return", "Set a return track to run through the hardware insert, and send tracks to it."),
     ("Stay in time", "Bloom compensates for the hardware's latency along with plugin delay, so it lands on the grid.")])

lesson("capture", "guitar", "Capture your own amp or pedal",
    "Record a test signal through your gear and train a model of it.", 6,
    [("Open Capture Hardware", "Press ⇧⌘K."),
     ("Choose what to capture", "An impulse response (a mic'd cab, a reverb, a room) or a device (an amp, preamp or pedal) to model."),
     ("Run the test signal", "Bloom plays its test signal through the gear and records what comes back. A device capture takes about three minutes."),
     ("Train", "For a device, Bloom trains a model of it on your Mac."),
     ("Play it", "Load the capture or model in Replica, in Bloom or any VST3 or CLAP host.")],
    keys=[("⇧⌘K", "Capture Hardware")])

# ---------------------------------------------------------------- finishing
lesson("export", "finish", "Export a mixdown and stems",
    "Render WAV files with loudness and true-peak readings.", 2,
    [("Open Export", "Press ⇧⌘R."),
     ("Choose what to render", "The mixdown, stems, or both, as 24-bit or 32-bit float WAV."),
     ("Normalize if you want", "Optionally normalize to −1 dBTP."),
     ("Read the numbers", "When it finishes, Bloom shows each file's loudness (LUFS) and true peak.")],
    keys=[("⇧⌘R", "Export")])

lesson("bounce-freeze", "finish", "Bounce and freeze heavy tracks",
    "Turn CPU-heavy tracks into audio.", 2,
    [("Bounce in place", "Press ⌘B to render a track's plugins into a new audio clip."),
     ("Freeze", "Press ⇧⌘F to freeze a track: it plays as audio until you unfreeze it to edit."),
     ("From the header", "Both are also in the track header's right-click menu.")],
    keys=[("⌘B", "Bounce in place"), ("⇧⌘F", "Freeze")])

lesson("projects", "finish", "Projects, backups and crash recovery",
    "Templates, saving, backups and getting work back after a crash.", 2,
    [("New from a template", "Press ⌘N and pick a template."),
     ("Save", "⌘S saves, ⇧⌘S saves as. Every save keeps a backup in the project's Backup folder."),
     ("Recover", "Unsaved work is journalled continuously. After a crash, Bloom offers to recover it."),
     ("Send a report", "After a crash, the next launch offers a crash report you can send.")],
    keys=[("⌘N", "New project"), ("⌘O", "Open"), ("⌘S", "Save"), ("⇧⌘S", "Save as")])

# ---------------------------------------------------------------- ai
lesson("claude-mcp", "ai", "Make music with Claude through MCP",
    "Connect Claude Code to Bloom and let it build a track.", 4,
    [("Connect it", f"In a terminal, run: {MCP_CMD}"),
     ("Ask for something", "Ask Claude to make a project, add tracks and plugins, write notes, arrange and mix."),
     ("Watch or go headless", "With Bloom open you see it happen. If Bloom is closed, the server starts it headless and renders offline."),
     ("Get the files", "Ask for a render: Claude returns the mixdown and stems with their loudness and true peak."),
     ("Script it yourself", "The same things are available from Bloom's local HTTP API on port 7350.")])

SEC = {k: (t, d) for k, t, d in SECTIONS}
ORDER = [l["slug"] for l in LESSONS]
assert all(l["section"] in SEC for l in LESSONS)

PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>'


def mmss(minutes):
    return f"{minutes} min"


def thumb(l, n):
    t, _ = SEC[l["section"]]
    state = "" if l["video"] else '<span class="soon">Video soon</span>'
    return (f'<span class="thumb" data-sec="{l["section"]}" aria-hidden="true"><span class="num">{n:02d}</span>'
            f'<span class="play">{PLAY}</span>{state}<span class="dur">{mmss(l["minutes"])}</span></span>')


def card(l, root):
    n = ORDER.index(l["slug"]) + 1
    return (f'    <li><a class="lesson" href="{root}{l["slug"]}/">{thumb(l, n)}'
            f'<span class="lt">{E(l["title"])}</span><span class="ls">{E(l["summary"])}</span></a></li>')


LEARN_CSS = """
<style>
  .wrap.learn { max-width: 1080px; }
  .sections { display: flex; flex-wrap: wrap; gap: 8px; margin: 22px 0 6px; padding: 0; list-style: none; }
  .sections a { display: inline-block; padding: 7px 12px; border: 1px solid var(--line); border-radius: 999px; color: var(--fg); text-decoration: none; font-size: 14px; }
  .sections a:hover { border-color: var(--teal); color: var(--teal); }
  .lessons { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
  .lessons li { margin: 0; }
  .lesson { display: block; color: inherit; text-decoration: none; }
  .lesson:hover .lt { color: var(--teal); }
  .lesson:hover .thumb { border-color: var(--teal); }
  .thumb { position: relative; display: block; aspect-ratio: 16/9; border-radius: 10px; border: 1px solid var(--line); overflow: hidden;
    background: radial-gradient(120% 90% at 85% 10%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 60%),
      repeating-linear-gradient(90deg, transparent 0 22px, rgba(255,255,255,.025) 22px 23px), var(--panel); }
  .thumb[data-sec="start"] { --accent: #37e3cf; } .thumb[data-sec="make"] { --accent: #7aa2ff; }
  .thumb[data-sec="guitar"] { --accent: #ffb547; } .thumb[data-sec="finish"] { --accent: #b48cff; } .thumb[data-sec="ai"] { --accent: #ff6fa8; }
  .thumb .num { position: absolute; left: 14px; top: 10px; font: 800 34px/1 var(--display); font-stretch: 118%; color: transparent; -webkit-text-stroke: 1px var(--accent); }
  .thumb .play { position: absolute; inset: 0; margin: auto; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: rgba(7,10,18,.65); border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent); color: var(--accent); }
  .thumb .play svg { width: 22px; height: 22px; margin-left: 2px; }
  .thumb .dur, .thumb .soon { position: absolute; bottom: 8px; font: 500 11px/1 var(--mono); padding: 4px 6px; border-radius: 4px; background: rgba(7,10,18,.8); color: var(--fg); }
  .thumb .dur { right: 8px; } .thumb .soon { left: 8px; color: var(--dim); }
  .lt { display: block; margin-top: 10px; font: 700 16px/1.3 var(--display); font-stretch: 108%; color: var(--fg); }
  .ls { display: block; margin-top: 4px; font-size: 14px; color: var(--dim); line-height: 1.45; }
  .featured { display: grid; grid-template-columns: 1.4fr 1fr; gap: 22px; align-items: center; margin: 26px 0 8px; padding: 18px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; }
  .featured .thumb { border-radius: 8px; }
  .featured .kicker { font: 500 11px/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--teal); }
  .featured h2 { margin: 8px 0 6px; }
  .featured p { margin: 0 0 14px; }
  .sec-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .sec-head p { margin: 0; color: var(--dim); font-size: 14px; }
  .player { position: relative; aspect-ratio: 16/9; border-radius: 12px; overflow: hidden; border: 1px solid var(--line); background: #000; margin: 6px 0 10px; }
  .player iframe, .player video { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  .player .thumb { position: absolute; inset: 0; border: 0; border-radius: 0; aspect-ratio: auto; }
  .player .notice { position: absolute; left: 0; right: 0; bottom: 18px; text-align: center; font-size: 14px; color: var(--fg); }
  .player .notice a { color: var(--teal); }
  .lmeta { font: 500 12px/1.4 var(--mono); color: var(--dim); letter-spacing: .04em; }
  .keys { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 8px 0 0; }
  .keys kbd { font: 500 13px var(--mono); background: var(--raise); border: 1px solid var(--line); border-bottom-width: 2px; border-radius: 5px; padding: 2px 7px; color: var(--fg); justify-self: start; }
  .steps { counter-reset: s; list-style: none; padding: 0; }
  .steps li { counter-increment: s; position: relative; padding: 2px 0 2px 44px; margin: 14px 0; }
  .steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--teal); color: var(--teal); font: 600 13px var(--mono); }
  .pager { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 40px 0 0; }
  .pager a { display: block; padding: 14px 16px; border: 1px solid var(--line); border-radius: 10px; text-decoration: none; color: var(--fg); }
  .pager a:hover { border-color: var(--teal); }
  .pager small { display: block; font: 500 11px/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--dim); margin-bottom: 6px; }
  .pager .next { text-align: right; grid-column: 2; }
  @media (max-width: 720px) { .featured { grid-template-columns: 1fr; } .pager { grid-template-columns: 1fr; } .pager .next { grid-column: 1; } }
</style>"""


def with_css(html_text, wide=False):
    out = html_text.replace("</head>", LEARN_CSS + "\n</head>", 1)
    if wide:
        out = out.replace('<main class="wrap">', '<main class="wrap learn">', 1)
    return out


def player(l, root):
    v = l["video"]
    if v and v.startswith("yt:"):
        return (f'  <div class="player"><iframe src="https://www.youtube-nocookie.com/embed/{v[3:]}" title="{E(l["title"])}" '
                'allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>')
    if v:
        return f'  <div class="player"><video controls preload="metadata" src="{E(v)}"></video></div>'
    n = ORDER.index(l["slug"]) + 1
    return (f'  <div class="player">{thumb(l, n)}<p class="notice">The video for this lesson is coming soon. '
            f'<a href="#steps">Follow the written steps</a>.</p></div>')


# ---------------------------------------------------------------- lesson pages
for i, l in enumerate(LESSONS):
    sec_title, _ = SEC[l["section"]]
    prev_l = LESSONS[i - 1] if i > 0 else None
    next_l = LESSONS[i + 1] if i + 1 < len(LESSONS) else None
    keys = ""
    if l["keys"]:
        keys = "  <h2>Shortcuts</h2>\n  <div class=\"keys\">\n" + "\n".join(
            f"    <kbd>{E(k)}</kbd><span>{E(d)}</span>" for k, d in l["keys"]) + "\n  </div>"
    pager = '  <nav class="pager" aria-label="Lessons">'
    if prev_l:
        pager += f'<a href="../{prev_l["slug"]}/"><small>Previous</small>{E(prev_l["title"])}</a>'
    if next_l:
        pager += f'<a class="next" href="../{next_l["slug"]}/"><small>Next</small>{E(next_l["title"])}</a>'
    pager += "</nav>"
    body = f"""{player(l, "../")}
  <p class="lmeta">Lesson {i + 1} of {len(LESSONS)} · {E(sec_title)} · {mmss(l["minutes"])}</p>
  <p class="answer">{E(l["summary"])}</p>
  <h2 id="steps">Steps</h2>
  <ol class="steps">
{chr(10).join(f"    <li><strong>{E(n)}.</strong> {E(t)}</li>" for n, t in l["steps"])}
  </ol>
{keys}
{pager}
  <p><a href="../">All lessons</a></p>"""
    ld = [howto(l["title"], l["summary"], l["steps"])]
    if l["video"]:
        vurl = f"https://www.youtube.com/watch?v={l['video'][3:]}" if l["video"].startswith("yt:") else l["video"]
        vo = {"@type": "VideoObject", "name": l["title"], "description": l["summary"], "contentUrl": vurl,
              "thumbnailUrl": f"{SITE}/img/og.png", "uploadDate": "2026-12-01"}
        if l["duration"]:
            vo["duration"] = l["duration"]
        ld.append(vo)
    out = page(slug=f"learn/{l['slug']}", crumb=l["title"], root="../../", parents=[("Learn", "learn")],
               title=f"{l['title']} | Learn Bloom",
               desc=f"{l['summary']} A step-by-step Bloom tutorial.",
               h1=E(l["title"]), h1em=None, body=body, ld=ld)
    write(f"learn/{l['slug']}", with_css(out))

# ---------------------------------------------------------------- hub
first = LESSONS[0]
chips = '  <ul class="sections">\n' + "\n".join(f'    <li><a href="#{k}">{E(t)}</a></li>' for k, t, _ in SECTIONS) + "\n  </ul>"
blocks = []
for k, t, d in SECTIONS:
    ls = [l for l in LESSONS if l["section"] == k]
    blocks.append(f'  <div class="sec-head"><h2 id="{k}">{E(t)}</h2><p>{E(d)}</p></div>\n  <ul class="lessons">\n'
                  + "\n".join(card(l, "") for l in ls) + "\n  </ul>")
hub_body = f"""  <p class="answer">Short lessons for Bloom, from installing it to capturing your amp and making music with Claude. Every lesson has written steps; videos are on the way.</p>
  <div class="featured">
    <a class="lesson" href="{first['slug']}/">{thumb(first, 1)}</a>
    <div><span class="kicker">Start here</span><h2>{E(first['title'])}</h2><p>{E(first['summary'])} Then work down the list: about {sum(l['minutes'] for l in LESSONS if l['section'] == 'start')} minutes to your first recording.</p>
    <a class="btn" href="{first['slug']}/">Start lesson 1</a></div>
  </div>
{chips}
{chr(10).join(blocks)}
  <h2>Reference</h2>
  <ul>
    <li><a href="../faq/">Bloom FAQ</a></li>
    <li><a href="../plugins/">The 31 Bitdepth plugins</a></li>
    <li><a href="../mcp/">The MCP server and its tools</a></li>
  </ul>"""
course = {"@type": "ItemList", "name": "Learn Bloom", "numberOfItems": len(LESSONS),
          "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": f"{SITE}/learn/{l['slug']}/", "name": l["title"]}
                              for i, l in enumerate(LESSONS)]}
out = page(slug="learn", crumb="Learn", title="Learn Bloom: video tutorials and getting started",
           desc="Learn Bloom, the DAW by Bitdepth Audio: short video tutorials and written steps for setup, recording, MIDI, plugins, mixing, NAM amp models, hardware capture, export and MCP.",
           h1="Learn", h1em="tutorials and getting started", body=hub_body, ld=[course])
write("learn", with_css(out, wide=True))
print(f"learn: hub + {len(LESSONS)} lessons written")
