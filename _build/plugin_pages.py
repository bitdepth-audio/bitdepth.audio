# Plugin detail pages: /plugins/<slug>/. Exec'd from pages_content.py (page, write, E, faq_ld, qa_html in scope).
# Controls come from each plugin's params.rs in stave-plugins; the facts from each plugin's lib.rs.
import json as _json

P = {}

def plugin(slug, name, group, kind, line, lede, does, uses, controls, related, note=None):
    P[slug] = dict(slug=slug, name=name, group=group, kind=kind, line=line, lede=lede,
                   does=does, uses=uses, controls=controls, related=related, note=note)

# ------------------------------------------------------------------ amps and drive
plugin("anvil", "Anvil", "Amps and drive", "Amp head",
    "A modern high-gain amp head with Drop &amp; Collapse pedals and CAB.",
    "Anvil is a modern high-gain amp head, modelled from the circuit up. It holds two complete rigs, one honest tube path and one where the low end cannot muddy the pick attack, and its FOCUS knob crossfades between them. A built-in drop pedal tunes you down, and Collapse turns each pick into a decaying loop.",
    ["FOCUS sets how separately the lows and highs saturate: at 0 one tube path, at 1 a tight squash where the chug never smears the top.",
     "SUB adds the octave below a power chord from the chord's own intermodulation, in tune with no pitch tracking.",
     "DROP shifts the input down one to seven semitones or an octave, with BLEND for the dry signal.",
     "COLLAPSE records each pick into a loop that decays over its LIFE, mixed back under the amp."],
    ["Metalcore and modern metal rhythm tones", "Drop tunings without retuning the guitar", "Tight low end that survives a dense mix", "Ambient swells from a single pick with Collapse"],
    [("Preamp", ["gain", "tight"]), ("Tone", ["bass", "mid", "treble", "presence", "depth"]),
     ("Character", ["focus", "sub", "edge", "squash"]), ("Drop", ["drop", "blend"]),
     ("Collapse", ["collapse", "time", "life", "mix"]), ("Output", ["output"])],
    ["tolex", "halo", "replica", "forge"])

plugin("halo", "Halo", "Amps and drive", "Amp head",
    "A high-headroom clean amp that blooms, with Still, Drift &amp; CAB.",
    "Halo is a clean amp head with a lot of headroom. Its attack can stay cleaner than its sustain, so a hard pick stays clear and the note blooms as it rings. Its power reserves are split, so heavy bass does not use up the sparkle on top.",
    ["HEADROOM sets how much it takes before the amp starts to work.",
     "BLOOM sets how much the note swells after the attack.",
     "RESERVE and RESPONSE shape how the power supply gives and recovers under playing.",
     "A three-band tone stack: BASS, MID and TREBLE."],
    ["Clean and edge-of-breakup guitar", "Chimey arpeggios and chords that stay clear", "A clean platform for pedals"],
    [("Preamp", ["gain"]), ("Tone", ["bass", "mid", "treble"]), ("Dynamics", ["headroom", "bloom", "reserve", "response"]), ("Output", ["output"])],
    ["tolex", "anvil", "shiver", "ribbon"])

plugin("replica", "Replica", "Amps and drive", "Model and IR player",
    "Your hardware, captured: NAM models, Bloom captures and impulse responses.",
    "Replica plays neural models of amps, preamps, pedals and processors, and loads impulse responses of cabinets and rooms, in one chain. It plays Neural Amp Modeler .nam files and the models Bloom trains from your own gear. In Bloom, drag a .nam file onto a track and it loads into Replica.",
    ["Plays Neural Amp Modeler (.nam) files and models trained by Bloom's Capture.",
     "Loads a cabinet or room impulse response after the model, with its own IR MIX.",
     "One chain: INPUT drive, then MODEL, then IR, then MIX, then OUTPUT.",
     "Runs as VST3 and CLAP, so your captures play in other DAWs too."],
    ["Playing community NAM captures of amps and pedals", "Playing your own amp after capturing it in Bloom", "Cab IRs for direct-recorded guitar and bass"],
    [("Model", ["model file", "model", "input"]), ("Cabinet", ["ir file", "ir", "ir mix"]), ("Output", ["mix", "output"])],
    ["tolex", "anvil", "halo"],
    note=("Bloom's NAM and capture pages", [("../../nam/", "Play NAM files in Bloom"), ("../../capture/", "Capture your own gear")]))

plugin("tolex", "Tolex", "Amps and drive", "Guitar cabinet",
    "A guitar cabinet, built rather than sampled.",
    "Tolex is a guitar speaker cabinet modelled physically: the box, the speakers' cones and their breakup, the back, and the microphone and where it sits. Because it is built rather than sampled, you can change what a real cab would never let you, like the cone's mass or the box's size, and hear the result on its live response screen.",
    ["Cabinet: SIZE, RESONANCE and Q of the box, open or closed BACK.",
     "Speaker: CONE, MASS, BREAKUP, DOPING and DAMPING, and the number of SPEAKERS.",
     "Microphone: MIC model and POSITION.",
     "A response screen that shows the curve you are hearing."],
    ["The cab after Anvil or Halo", "Direct-recorded guitar that needs a speaker", "Designing a cab tone instead of auditioning IRs"],
    [("Cabinet", ["cab", "size", "resonance", "q", "back", "material", "speakers"]),
     ("Speaker", ["model", "cone", "mass", "breakup", "doping", "damping", "drive"]),
     ("Microphone", ["mic", "position"]), ("Output", ["output"])],
    ["anvil", "halo", "replica"])

plugin("forge", "Forge", "Amps and drive", "Saturator",
    "An amp-topology saturator: two clipping stages with interstage memory.",
    "Forge is a saturator built like an amplifier: two clipping stages with memory between them, so how it distorts depends on what you just played. It works in mid/side, adds an optional sub layer, and shows its transfer curve, harmonics and stages as you play.",
    ["STACK and CHARACTER set how the stages are arranged and how they clip.",
     "MEMORY sets how much the stage remembers, from static clipping to a responsive, amp-like feel.",
     "FILTER and POST FILTER shape what goes into and comes out of the drive.",
     "SUB MIX and SUB MOD add a low layer under the drive."],
    ["Drums and bass that need weight and grit", "Synths that need an amp's feel", "Parallel saturation with MIX"],
    [("Drive", ["input", "drive", "character", "edge", "bias", "stack", "memory"]),
     ("Tone", ["filter", "post filter", "tone", "depth", "grit", "iron"]),
     ("Sub", ["sub mix", "sub mod"]), ("Output", ["width", "mix", "output"])],
    ["lodestone", "anvil", "ballast"])

plugin("lodestone", "Lodestone", "Amps and drive", "Distortion",
    "Magnetic distortion: the wave is a ball on a spring over a floor of magnets.",
    "Lodestone is a distortion that is not a waveshaper. The wave is a ball on a spring chasing the input over a floor of magnets: it sits in a well until the input pulls hard enough, then tears free and slips to the next one, ringing as it lands. Slow waves come out as staircases, quiet tails stick at zero, and loud notes rip through with grit.",
    ["MAGNET sets how strongly each well holds the wave.",
     "GRID sets how far apart the wells are.",
     "FOLLOW scales the wells with your playing, so the texture holds at any level.",
     "PULL, WOBBLE and DRIFT change how the ball moves between wells."],
    ["Gated, sputtering fuzz textures", "Bit-crush-like stepping that responds to dynamics", "Sound design on drums and synths"],
    [("Field", ["magnet", "grid", "follow", "pull"]), ("Motion", ["wobble", "drift"]), ("Output", ["mix", "output"])],
    ["forge", "anvil", "worldline"])

# ------------------------------------------------------------------ bass
plugin("ballast", "Ballast", "Bass and low end", "Bass enhancer",
    "A psychoacoustic bass enhancer: bass that reads on phones and laptops.",
    "Ballast makes bass audible on speakers that cannot play it. It splits off the low band with a phase-coherent crossover, generates its 2nd to 5th harmonics, and places them just above. Your ear hears the missing fundamental from those harmonics, so the bass line reads on phones, laptops and in crowded mixes.",
    ["FREQ sets where the low band is split; the harmonics sit between FREQ and five times FREQ.",
     "INTENSITY sets how much harmonic content is added; CHARACTER sets its balance.",
     "ORIGINAL turns the low band itself down to win back headroom.",
     "SOLO lets you hear only what Ballast adds."],
    ["Bass and 808s that disappear on small speakers", "Kick drums in dense mixes", "Mastering for phones and laptops"],
    [("Enhance", ["freq", "intensity", "character"]), ("Mix", ["original", "solo", "output"])],
    ["undertow", "lucid", "multiband-comp"])

plugin("undertow", "Undertow", "Bass and low end", "Pitch-tracking sub",
    "A pitch-tracking sub made from the input's own fundamental.",
    "Undertow adds a sub under any monophonic part, made from the input itself rather than a synth under it. It finds the fundamental, follows its phase at every sample, and divides it, so an octave down follows bends, vibrato, slides and the pick's attack with no latency and stops the instant the note does.",
    ["INTERVAL picks an exact ratio of the input: two octaves down, a twelfth, an octave, a fifth and more, so it never beats.",
     "DRIVE runs the sub through a tube stage for harmonics small speakers can play.",
     "ROOT is an EQ bell that follows the note; GROWL is a tuned, driven resonator in parallel.",
     "GLIDE and FLOOR set how it follows and where it stops."],
    ["Octave-down bass guitar and synth bass", "Doubling a vocal or lead with a sub", "Low end under baritone and drop-tuned guitar"],
    [("Sub", ["sub", "interval", "focus", "glide", "floor"]), ("Tone", ["drive", "root", "growl", "width"]), ("Output", ["mix", "output"])],
    ["ballast", "anvil", "forge"])

# ------------------------------------------------------------------ delay and time
plugin("ribbon", "Ribbon", "Delay, echo and time", "Tape echo",
    "A tape echo with a real loop and an erase head you can turn down.",
    "Ribbon is a tape echo built the way the machine is built: a loop of tape with an erase head, a record head and three playback heads, a motor with inertia, a 12AX7 in front of the record head, and a two-spring reverb tank. Turn the ERASE knob down and the loop keeps what it held, recording each pass on top of the last, every generation a little duller.",
    ["HEADS picks which of the three playback heads you hear.",
     "RATE and INTENSITY set the repeat time and the feedback.",
     "WEAR and DRIVE age the tape and push the tube.",
     "ERASE, SPRING and BRAKE: sound-on-sound, the spring tank, and a motor stop."],
    ["Vintage slapback and multi-head echo", "Sound-on-sound loops that slowly fade", "Dub throws with the motor brake"],
    [("Tape", ["rate", "intensity", "heads", "wear", "erase", "brake"]), ("Tone", ["drive", "spring"]), ("Output", ["mix", "output"])],
    ["eddy", "saga", "heirloom"])

plugin("eddy", "Eddy", "Delay, echo and time", "Delay and chorus",
    "A delay and chorus with modern and vintage motion.",
    "Eddy is a stereo delay and chorus. Its echoes run in mid/side lanes with their own feedback, and its modulation ranges from pristine to the classic chorus and vibe recipes. Further down it has grain, diffusion and texture controls that turn repeats into washes.",
    ["TIME, FEEDBACK, DRY and WET for the echo.",
     "RATE, DEPTH, MOTION and FLAVOR for the chorus and vibrato.",
     "ALGO and CIRCUIT pick the delay's character; HEAT and SAG drive it.",
     "GRAIN, SPLICE, DIFFUSION and SMEAR break repeats into texture."],
    ["Stereo chorus on guitars and synths", "Rhythmic delays", "Washed-out ambient repeats"],
    [("Echo", ["time", "feedback", "dry", "wet", "spread"]), ("Motion", ["rate", "depth", "motion", "flavor", "wander", "bend"]),
     ("Character", ["algo", "circuit", "heat", "sag", "inertia", "shift"]),
     ("Texture", ["grain", "splice", "orbit", "diffusion", "diffuse", "density", "smear", "spray", "motes", "size", "weave", "hold", "bleed"]),
     ("Output", ["output"])],
    ["ribbon", "saga", "vault"])

plugin("saga", "Saga", "Delay, echo and time", "Reverse and reverb soundscapes",
    "Reverse delays and reverbs in series, on a clock you can pull.",
    "Saga is a stereo soundscape generator: two time machines in series, reverse delays and reverbs, each with its own feedback path, running on a clock you can pull down and push up. DIVE and RAMP bend the clock, and SHIFT moves the pitch of what comes back.",
    ["MODE picks the machines in the chain.",
     "TIME, FEEDBACK and REGEN set the length and how it builds.",
     "MOD, MOD RATE and MOD SHAPE move it; DIVE and RAMP bend the clock.",
     "TONE, WIDTH and SHIFT shape what comes back."],
    ["Ambient guitar and keys", "Reverse swells", "Pitch-shifted, evolving pads from simple parts"],
    [("Machine", ["mode", "time", "feedback", "regen", "x", "sync"]), ("Motion", ["mod", "mod rate", "mod shape", "dive", "ramp", "shift"]),
     ("Tone", ["tone", "width"]), ("Output", ["mix", "output"])],
    ["heirloom", "ribbon", "engram"])

plugin("heirloom", "Heirloom", "Delay, echo and time", "Reverse machines on vinyl",
    "Reverse machines played back off a worn record.",
    "Heirloom takes Saga's reverse delays and reverbs and plays them back off a worn record: a warped platter's wobble and a worn-media stage, behind a six-knob pedal face with a spinning record.",
    ["TIME, REPEATS and MIX for the reverse machine.",
     "WOBBLE and RPM for the warped platter.",
     "AGE, MEDIA and WARP for the wear.",
     "HOLD freezes it; SYNC locks it to tempo."],
    ["Lo-fi ambient beds", "Wobbly, aged reverse textures", "Making clean parts sound found"],
    [("Machine", ["machine", "time", "repeats", "hold", "sync"]), ("Record", ["wobble", "rpm", "age", "media", "warp"]), ("Output", ["mix", "output"])],
    ["saga", "ribbon", "worldline"])

plugin("worldline", "Worldline", "Delay, echo and time", "Time warp",
    "A time warp you draw: where in the past the playhead sits, step by step.",
    "Worldline records the recent past, and you draw where in that past the playhead sits at each of sixteen steps. Hold a depth and the past plays back late; let it grow and the playhead slows, stops and runs backwards; jump and it stutters. One knob, DOPPLER, decides what a moving playhead means: a time stretch at 0, tape at 100%.",
    ["Sixteen drawable steps per CYCLE, synced to TEMPO.",
     "GLIDE and SNAP set how the playhead moves between steps.",
     "DOPPLER: 0 keeps pitch (time stretch), 100% is tape (speed is pitch).",
     "FOLD writes the output back into the past, so the line reads its own warps."],
    ["Tape stops and stutters drawn to the beat", "Half-time and reverse moments", "Glitch edits on drums and vocals"],
    [("Line", ["cycle", "tempo", "glide", "snap"]), ("Grains", ["size", "pitch", "doppler", "spray", "fold"]), ("Output", ["mix", "output"])],
    ["heirloom", "saga", "lodestone"])

# ------------------------------------------------------------------ reverb and space
plugin("vault", "Vault", "Reverb and space", "Reverb",
    "A reverb with room, plate and other spaces.",
    "Vault is an algorithmic reverb built on an eight-line feedback delay network, with input diffusion and a character space you move through: material, topology and distance as well as size and decay. Its decay time is a measured promise, tested against the setting.",
    ["SIZE, DECAY and PREDELAY for the space.",
     "MATERIAL, TOPOLOGY and DISTANCE for its character.",
     "EARLY, DIFFUSE and WIDTH for the shape of the tail.",
     "DUCK pulls the reverb down while you play."],
    ["Rooms and plates on vocals and drums", "Big ambient tails", "Ducked reverb that stays out of the way"],
    [("Space", ["size", "decay", "predelay", "early", "distance"]), ("Character", ["material", "topology", "diffuse", "stand", "whip", "ascend", "fuse", "dawn"]),
     ("Tone", ["tone", "high energy", "low energy", "width"]), ("Output", ["duck", "mix", "output"])],
    ["engram", "eddy", "saga"])

plugin("engram", "Engram", "Reverb and space", "Associative reverb",
    "A reverb that remembers what you played and answers with it.",
    "Engram is a reverb with a memory. As you play it stores short moments, keyed by harmony, timbre and groove, and its tail is retrieved as much as reverberated: what you play now picks the past moments most like it, and those play back into a room of sixteen nodes you can drag. Play something you played before and the room answers with that earlier moment.",
    ["RECALL sets how much of the tail is memory rather than room.",
     "TEXTURE goes from seamless to shattered; MATCH sets how close a memory must be.",
     "PLASTICITY lets the room rewire itself as you play; FORGET lets memories fade.",
     "Sixteen nodes in a SPACE you can drag and STEER."],
    ["Ambient and generative performance", "Reverb that responds to the song's harmony", "Drums that echo earlier hits"],
    [("Room", ["size", "decay", "tone", "space", "space x", "space y", "steer", "drift", "focus"]),
     ("Memory", ["recall", "hold", "plasticity", "deja", "forget", "match", "texture"]), ("Output", ["mix", "output"])],
    ["revenant", "vault", "saga"],
    note=("Plus sixteen draggable node positions (node 1 to 16, x and y).", []))

plugin("aeolian", "Aeolian", "Reverb and space", "Sympathetic strings",
    "A sympathetic string harp: twelve strings that ring with what you play.",
    "Aeolian is a harp of twelve plucked strings, one for each pitch class, that ring when you play their note in any octave. Run a guitar, piano or voice through it and the strings answer in sympathy, like the open strings of a sitar or a piano with the pedal down. The face shows the twelve strings vibrating as they sing.",
    ["WIND sets how hard the strings are excited by your playing.",
     "SUSTAIN sets how long they ring.",
     "REGISTER picks the octave the strings sit in.",
     "AIR and SWAY add movement."],
    ["A halo of sympathetic resonance on guitar or piano", "Drones that follow the harmony", "Ambient beds from simple parts"],
    [("Strings", ["wind", "sustain", "register", "tone"]), ("Motion", ["air", "sway", "drift"]), ("Output", ["mix", "output"])],
    ["smear", "engram", "vault"])

plugin("smear", "Smear", "Reverb and space", "Resonator soundscape",
    "A soundscape generator: a garden of coupled resonators.",
    "Smear grows a garden of cross-coupled resonators from your input, turning any sound into a sustained, evolving soundscape. It runs in stereo, with a 5.1 surround version.",
    ["SEED and SMEAR set how the garden grows and how much it blurs the input.",
     "BLOOM, DECAY and FLUX shape how it swells, fades and changes.",
     "SHIMMER and DRIVE brighten and push it.",
     "MOTION and DEPTH move it; TONE shapes it."],
    ["Pads and textures from any source", "Long ambient tails", "Surround sound design"],
    [("Garden", ["seed", "smear", "bloom", "decay", "flux"]), ("Color", ["shimmer", "drive", "tone"]), ("Motion", ["motion", "depth"]), ("Output", ["mix", "output"])],
    ["aeolian", "engram", "saga"])

# ------------------------------------------------------------------ mixing and mastering
plugin("lucid", "Lucid", "Mixing and mastering", "Automatic mastering EQ",
    "Automatic mastering EQ: a hearing model steers a zero-latency 40-band EQ.",
    "Lucid listens to the mix with a model of the ear, finds which bands are covered by others and which stand out, and moves a 40-band EQ to fix both. RECOVER raises what is masked, TAME lowers what sticks out, and the curve runs with zero latency.",
    ["RECOVER raises masked bands; TAME pulls down bands that stand out.",
     "BIAS, BRIGHTEN and BOOST lean the result.",
     "SPEED sets how fast it follows the music; LOW and HIGH limit its range.",
     "DELTA lets you hear only the change; LEVEL MATCH keeps A/B comparisons honest."],
    ["Mix bus and mastering tone balance", "Clearing up dense mixes", "A fast starting point before manual EQ"],
    [("Correction", ["recover", "tame", "bias", "brighten", "boost"]), ("Behavior", ["speed", "low", "high"]),
     ("Monitoring", ["delta", "level match"]), ("Output", ["mix", "output"])],
    ["contour", "multiband-comp", "ballast"])

plugin("contour", "Contour", "Mixing and mastering", "Dynamic EQ",
    "A dynamic EQ with resonance control.",
    "Contour is a dynamic EQ with eight band slots, each a bell, shelf, cut or notch, on the whole signal, one side, the mid or the side, and each able to move when its own region gets loud. After the bands, a resonance suppressor finds peaks that stand out from their neighbours and pulls them down only as far and as long as they ring.",
    ["Eight bands: bells, shelves, cuts up to 48 dB/oct and notches.",
     "Each band on stereo, left, right, mid or side, static or dynamic.",
     "Resonance suppression: RESONANCE, DEPTH, SHARPNESS and SELECTIVITY.",
     "FOCUS LOW and FOCUS HIGH limit where it works; DELTA plays only what it removes."],
    ["Taming harsh resonances in vocals and guitars", "Dynamic de-essing and de-muding", "Surgical mastering fixes"],
    [("Resonance", ["resonance", "depth", "sharpness", "selectivity", "res mix", "res attack", "res release", "focus low", "focus high"]),
     ("Monitoring", ["delta"]), ("Output", ["output"])],
    ["lucid", "multiband-comp", "meridian"],
    note=("Plus the eight EQ band slots, edited on the curve.", []))

plugin("multiband-comp", "Multiband", "Mixing and mastering", "Multiband compressor",
    "A 3-band multiband compressor with four compressor styles.",
    "Multiband is a three-band compressor. Each band has its own threshold, ratio, knee, timing and makeup, one of four compressor styles (VCA, FET, opto and vari-mu, each with its own program dependence), its own saturation, and a dry blend. An external sidechain input is supported.",
    ["Two crossovers split the signal into low, mid and high bands.",
     "Per-band style: VCA, FET, OPTO or VARI-MU.",
     "Per-band saturation and parallel MIX.",
     "External sidechain, with a sidechain high-pass per band."],
    ["Controlling low end on the mix bus", "Mastering dynamics", "Taming a boomy or harsh source in one band"],
    [("Crossover", ["low/mid", "mid/high", "ext sc"]),
     ("Per band", ["threshold", "ratio", "knee", "attack", "release", "makeup", "style", "transient", "rms", "sidechain hpf"]),
     ("Per band color", ["drive", "saturation", "saturation mix", "mix", "solo", "mute"])],
    ["lucid", "contour", "ballast"])

plugin("meridian", "Meridian", "Mixing and mastering", "Pan and stereo image",
    "Pan and stereo image: drag the sound between two speakers and set its width.",
    "Meridian answers two questions: where is the sound, and how big is it? Drag it between two speakers and pull its ends to set its width. Under that are the studio's tools: pan laws, stereo pan or balance, time panning, mono below a frequency, swap and polarity flips, a mono check, a vectorscope and correlation. At its defaults the signal passes bit-exact.",
    ["PAN and WIDTH set by dragging the image.",
     "LAW and MODE: pan law, stereo pan or balance.",
     "TIME PAN pans with delay instead of level.",
     "MONO BELOW, SWAP, FLIP L, FLIP R and MONO CHECK."],
    ["Placing tracks in the stereo field", "Mono-ing the low end", "Checking mono compatibility"],
    [("Image", ["pan", "width", "law", "mode", "time pan"]), ("Utility", ["mono below", "swap", "flip L", "flip R", "mono check"]), ("Output", ["output"])],
    ["contour", "lucid", "shiver"])

plugin("shiver", "Shiver", "Mixing and mastering", "Tremolo",
    "Tremolo with seven ways to move the sound, free or tempo-synced.",
    "Shiver is a tremolo with seven modes: a clean VCA (with an optional photocell's lag), a tube power amp's bias, the classic harmonic split, an equal-power auto-pan, and three stranger ones: a rising multiband spiral, a stepped 16-step chop and a tape warble that bends pitch with the level. It runs free or locked to the host's tempo and bar.",
    ["MODE picks one of the seven tremolos.",
     "RATE or SYNC and DIVISION set the speed.",
     "DEPTH, SHAPE, LEAN and SWING shape the wave.",
     "STEREO, OPTICAL, BIAS and THUMP add character; at DEPTH 0 the input passes bit-exact."],
    ["Vintage amp tremolo on guitar", "Rhythmic chop on pads", "Auto-pan and stereo movement"],
    [("Motion", ["mode", "rate", "sync", "division", "depth", "shape", "lean", "swing"]),
     ("Character", ["stereo", "bias", "thump", "optical", "crossover", "direction"]), ("Output", ["mix", "output"])],
    ["halo", "meridian", "eddy"])

# ------------------------------------------------------------------ synths and generators
plugin("chime", "Chime", "Synths and generators", "Synth",
    "A polyphonic sine and saw synth.",
    "Chime is a simple polyphonic synth with sixteen voices, a sine-to-saw SHAPE control, an ADSR envelope and an LFO with tempo sync, rise and retrigger. It is quick to play and easy to sit in a mix.",
    ["SHAPE morphs the oscillator from sine to saw.",
     "ATTACK, DECAY, SUSTAIN and RELEASE envelope.",
     "An LFO with RATE, SHAPE, SYNC, RISE and TRIG.",
     "Sixteen-voice polyphony with MIDI expression."],
    ["Bells, keys and simple leads", "Sketching chords and melodies", "Soft pads"],
    [("Oscillator", ["shape"]), ("Envelope", ["attack", "decay", "sustain", "release"]),
     ("LFO", ["lfo rate", "lfo shape", "lfo sync", "lfo rise", "lfo trig"]), ("Output", ["output"])],
    ["opal", "dynamo", "eddy"])

plugin("opal", "Opal", "Synths and generators", "FM synth",
    "A 4-operator FM synth.",
    "Opal is a four-operator FM synth with selectable algorithms, operator feedback, velocity modulation and two LFOs. Each operator has its own ratio, level and envelope, and the face shows the algorithm as a diagram.",
    ["ALGO picks how the four operators modulate each other; FEEDBACK drives the top one.",
     "Per operator: RATIO, LEVEL, ATTACK, DECAY, SUSTAIN and RELEASE.",
     "VEL MOD maps velocity to brightness.",
     "Two LFOs with sync, rise and retrigger."],
    ["Electric pianos, bells and mallets", "FM bass", "Metallic and glassy textures"],
    [("Algorithm", ["algo", "feedback", "vel mod"]),
     ("Operators 1 to 4", ["ratio", "level", "attack", "decay", "sustain", "release"]),
     ("LFOs", ["lfo rate", "lfo shape", "lfo sync", "lfo rise", "lfo trig", "lfo2 rate", "lfo2 shape", "lfo2 sync", "lfo2 rise", "lfo2 trig"]),
     ("Output", ["output"])],
    ["chime", "dynamo", "vault"])

plugin("dynamo", "Dynamo", "Synths and generators", "Physical-modelling synth",
    "A physical-modelling synth built from machinery that never existed.",
    "Dynamo is a physical-modelling synth built from an impossible machine: a rotor, wires with memory, one shared bridge, one shared boiler and an escapement. Notes are played on the machine rather than generated, so they clank, hum, steam and drift, and the face shows the machine running.",
    ["The machine: MASS, SAG, POLES, WHEEL, RING and STIFF.",
     "Its wear: MEMORY, CONTACT, GRIT, BEARING, CLANK and CRACKLE.",
     "Shared parts: COUPLE, STEAM, TENSION and HUM.",
     "CHAOS and FORCE push it toward instability."],
    ["Evolving, mechanical pads and drones", "Percussive, metallic plucks", "Sound design for film and games"],
    [("Envelope", ["attack", "decay", "sustain", "release"]),
     ("Machine", ["mass", "sag", "poles", "wheel", "ring", "stiff", "memory", "width"]),
     ("Wear", ["contact", "grit", "bearing", "clank", "crackle"]),
     ("Shared", ["couple", "steam", "tension", "hum", "chaos", "force"]),
     ("LFO", ["lfo rate", "lfo shape", "lfo sync", "lfo rise", "lfo trig"]), ("Output", ["output"])],
    ["opal", "chime", "revenant"])

plugin("revenant", "Revenant", "Synths and generators", "Learning effect",
    "A listening machine that learns your playing and keeps playing when you stop.",
    "Revenant contains a reservoir computer, a small recurrent network, whose output learns as you play to predict what you will play a few milliseconds from now. What you hear is its guess: a ghost a step ahead of you. Let it dream and it listens to itself instead, and keeps playing in the shape of what it learned after you stop. The face shows the living network and a surprise meter.",
    ["LEARN sets how fast it learns your playing.",
     "MEMORY and HORIZON set how much it remembers and how far ahead it guesses.",
     "DREAM lets it listen to itself instead of you.",
     "CHAOS makes it wilder; SLEEP lets it rest."],
    ["Generative performance", "Textures that continue after the part ends", "Experimental sound design"],
    [("Learning", ["learn", "memory", "horizon"]), ("Dream", ["dream", "chaos", "sleep"]), ("Output", ["mix", "output"])],
    ["engram", "dynamo", "worldline"])

assert len(P) == 26, len(P)
NAMES = {s: p["name"] for s, p in P.items()}


MEDIA = _json.loads((pathlib.Path(__file__).with_name("plugin_media.json")).read_text()) if (pathlib.Path(__file__).with_name("plugin_media.json")).exists() else {}

PLAYER_JS = """<script>
document.querySelectorAll('.hear').forEach(function (box) {
  var audio = box.querySelector('audio'), buttons = box.querySelectorAll('button');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var same = audio.dataset.src === b.dataset.src;
      buttons.forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      if (same && !audio.paused) { audio.pause(); return; }
      var t = same ? audio.currentTime : 0;
      if (!same) { audio.src = b.dataset.src; audio.dataset.src = b.dataset.src; }
      audio.currentTime = t; audio.play();
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
    });
  });
  audio.addEventListener('ended', function () { buttons.forEach(function (x) { x.classList.remove('on'); }); });
});
</script>"""


DEFAULT_CLIP = {
    "halo": 0, "anvil": 0, "tolex": 0, "replica": 0,
    "ballast": 1, "undertow": 1,
    "dynamo": 2, "vault": 2, "multiband-comp": 2, "forge": 2, "contour": 2,
    "engram": 3, "shiver": 3, "smear": 3, "meridian": 3, "revenant": 3, "ribbon": 3,
    "saga": 3, "eddy": 3, "heirloom": 3, "worldline": 3, "lucid": 3, "lodestone": 3, "aeolian": 3,
    "opal": 0, "chime": 0,
}
SYNTH_SLUGS = {"opal", "chime", "dynamo"}

WASM_SLUGS = {
    "aeolian", "anvil", "ballast", "chime", "contour", "dynamo", "eddy", "engram",
    "forge", "halo", "heirloom", "lodestone", "lucid", "meridian", "multiband-comp",
    "opal", "replica", "revenant", "ribbon", "saga", "shiver", "smear", "tolex",
    "undertow", "vault", "worldline",
}

WASM_PLAYER = """<style>
.live-plug { margin: 1.2rem 0 1.6rem; border: 1px solid #222b3e; border-radius: 10px; overflow: hidden; background: #0e1320; box-shadow: 0 24px 60px rgba(0,0,0,.5); }
.live-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; padding: 9px 11px; background: #161d2d; border-bottom: 1px solid #222b3e; font: 500 11.5px/1 "JetBrains Mono", monospace; }
.live-bar button, .live-bar select { background: #0e1320; color: #e3e8f2; border: 1px solid #2a3448; border-radius: 6px; padding: 6px 8px; font: inherit; cursor: pointer; white-space: nowrap; }
.live-bar select { max-width: 118px; text-overflow: ellipsis; }
.live-bar button.on { background: #37e3cf; border-color: #37e3cf; color: #04110f; font-weight: 700; }
.live-bar button.byp.on { background: #ffb547; border-color: #ffb547; color: #120c00; }
.live-bar .clips { display: flex; flex-wrap: wrap; gap: 5px; }
.live-bar .clipbtn.on { background: #163038; border-color: #37e3cf; color: #37e3cf; }
.live-bar .grow { flex: 1; }
.live-stage { padding: 14px; background: #070a12; }
.live-frame { position: relative; width: 100%; margin: 0 auto; border-radius: 6px; overflow: hidden; background: #0b101b; }
.live-frame canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; opacity: 0; transition: opacity .28s ease; }
.live-frame canvas.ready { opacity: 1; }
.live-frame canvas:active { cursor: grabbing; }
.live-frame img[data-fallback] { display: block; width: 100%; height: 100%; object-fit: contain; }
.live-frame img[data-fallback][hidden] { display: none; }
.live-boot { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 10px; font: 500 12px/1.4 "JetBrains Mono", monospace; color: #8c96ad; background: radial-gradient(circle at 50% 45%, #121929 0%, #0b101b 70%); pointer-events: none; transition: opacity .28s ease; }
.live-boot.gone { opacity: 0; }
.live-boot .spin { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #263149; border-top-color: #37e3cf; animation: lspin .8s linear infinite; }
@keyframes lspin { to { transform: rotate(360deg); } }
</style>
<script type="module">
(async function () {
  const host = document.getElementById("live-plug");
  if (!host) return;
  const slug = host.dataset.slug;
  const isSynth = host.dataset.synth === "1";
  const CLIPS = [
    ["gtr", "Guitar DI", "../../audio/fg-gtr-dry.mp4"],
    ["bass", "Bass DI", "../../audio/fg-bass-dry.mp4"],
    ["drums", "Drums", "../../audio/fg-drums-dry.mp4"],
    ["synth", "Opal + Chime", "../../audio/fg-synth-dry.mp4"],
    ["lead", "Lead DI", "../../audio/fg-lead-dry.mp4"]
  ];
  const bar = host.querySelector(".live-bar");
  const playBtn = bar.querySelector("[data-play]");
  const bypBtn = bar.querySelector("[data-bypass]");
  const presetSel = bar.querySelector("[data-preset]");
  const clipsEl = bar.querySelector(".clips");
  const canvas = host.querySelector("canvas");
  const boot = host.querySelector("[data-boot]");
  const fallback = host.querySelector("[data-fallback]");

  let mod, api, plugin;
  try {
    const [wasmBuf, jsMod] = await Promise.all([
      fetch("../../wasm/bloom_web_bg.wasm").then((r) => r.arrayBuffer()),
      import("../../wasm/bloom_web.js"),
    ]);
    mod = await WebAssembly.compile(wasmBuf);
    await jsMod.default({ module_or_path: mod });
    api = jsMod;
    plugin = new api.WebPlugin(slug);
    if (!plugin.has_face()) throw new Error("no face");
  } catch (e) {
    if (boot) boot.classList.add("gone");
    if (fallback) fallback.hidden = false;
    return;
  }

  const pc = plugin.preset_count();
  let initPreset = 0;
  for (let i = 0; i < pc; i++) {
    const nm = plugin.preset_name(i) || ("Preset " + (i + 1));
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = nm;
    presetSel.appendChild(opt);
    if (i === 0 && /^init$/i.test(nm.trim()) && pc > 1) initPreset = 1;
  }
  if (initPreset > 0) {
    plugin.set_preset(initPreset);
    presetSel.value = String(initPreset);
  }
  presetSel.style.visibility = pc ? "visible" : "hidden";
  if (!pc) presetSel.style.display = "none";

  const fw = plugin.face_width(), fh = plugin.face_height();
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const pw = Math.max(1, Math.ceil(fw * scale)), ph = Math.max(1, Math.ceil(fh * scale));
  canvas.width = pw; canvas.height = ph;
  const c2d = canvas.getContext("2d");
  const rgba = new Uint8ClampedArray(pw * ph * 4);
  const imgData = new ImageData(rgba, pw, ph);
  const nParams = plugin.param_count();
  const snap = new Float32Array(nParams);
  for (let i = 0; i < nParams; i++) snap[i] = plugin.param_get(i);

  let ctx = null, worklet = null, srcNode = null, midiTimer = null, lastNote = -1, step = 0, playing = false, bypass = false, activeClip = Number(host.dataset.clip || 0), buffers = {};
  const LOOP = 32 * (60 / 92);
  const ARP = [62, 69, 72, 76, 65, 69, 72, 76, 60, 67, 72, 74, 67, 71, 74, 79];

  function pushChanged() {
    for (let i = 0; i < nParams; i++) {
      const v = plugin.param_get(i);
      if (Math.abs(v - snap[i]) > 1e-5) {
        snap[i] = v;
        if (worklet) worklet.port.postMessage({ type: "param", slot: 0, idx: i, value: v });
      }
    }
  }

  async function ensureAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    await ctx.audioWorklet.addModule("../../wasm-worklet.js");
    worklet = new AudioWorkletNode(ctx, "stave-rack-processor", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
    worklet.port.postMessage({ type: "init", module: mod, slugs: [slug] });
    worklet.connect(ctx.destination);
    if (initPreset > 0) worklet.port.postMessage({ type: "preset", slot: 0, preset: initPreset });
    for (let i = 0; i < nParams; i++) worklet.port.postMessage({ type: "param", slot: 0, idx: i, value: snap[i] });
    if (bypass) worklet.port.postMessage({ type: "bypass", slot: 0, bypass: true });
  }

  function stopSynth() {
    if (midiTimer) { clearInterval(midiTimer); midiTimer = null; }
    if (worklet && lastNote >= 0) {
      worklet.port.postMessage({ type: "midi", slot: 0, status: 0x80, data1: lastNote, data2: 0 });
      lastNote = -1;
    }
  }

  async function startClip(idx) {
    activeClip = idx;
    clipsEl.querySelectorAll(".clipbtn").forEach((b, i) => b.classList.toggle("on", i === idx));
    if (!playing) return;
    await ensureAudio();
    if (ctx.state === "suspended") await ctx.resume();
    if (isSynth) {
      stopSynth();
      const tick = () => {
        if (!playing || !worklet) return;
        if (lastNote >= 0) worklet.port.postMessage({ type: "midi", slot: 0, status: 0x80, data1: lastNote, data2: 0 });
        const n = ARP[step++ % ARP.length];
        lastNote = n;
        worklet.port.postMessage({ type: "midi", slot: 0, status: 0x90, data1: n, data2: 100 });
      };
      tick();
      midiTimer = setInterval(tick, 326);
      return;
    }
    if (srcNode) { try { srcNode.stop(); } catch (_) {} }
    const [, , url] = CLIPS[idx];
    if (!buffers[url]) {
      const r = await fetch(url);
      buffers[url] = await ctx.decodeAudioData(await r.arrayBuffer());
    }
    const b = buffers[url];
    const s = ctx.createBufferSource();
    s.buffer = b; s.loop = true;
    const lead = Math.max(0, b.duration - LOOP);
    s.loopStart = lead; s.loopEnd = lead + LOOP;
    s.connect(worklet);
    s.start(ctx.currentTime + 0.02, lead);
    srcNode = s;
  }

  clipsEl.querySelectorAll(".clipbtn").forEach((b, idx) => {
    b.addEventListener("click", () => startClip(idx));
  });

  playBtn.addEventListener("click", async () => {
    playing = !playing;
    playBtn.classList.toggle("on", playing);
    playBtn.textContent = playing ? "■ Stop" : "▶ Play clip";
    if (playing) { await startClip(activeClip); }
    else {
      stopSynth();
      if (srcNode) { try { srcNode.stop(); } catch (_) {} srcNode = null; }
    }
  });

  bypBtn.addEventListener("click", () => {
    bypass = !bypass;
    bypBtn.classList.toggle("on", bypass);
    bypBtn.textContent = bypass ? "Dry (Bypass)" : "Wet";
    if (worklet) worklet.port.postMessage({ type: "bypass", slot: 0, bypass });
  });

  presetSel.addEventListener("change", () => {
    const idx = Number(presetSel.value);
    plugin.set_preset(idx);
    pushChanged();
    if (worklet) worklet.port.postMessage({ type: "preset", slot: 0, preset: idx });
  });

  function coords(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * (fw / r.width), (e.clientY - r.top) * (fh / r.height)];
  }
  let dragging = false;
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true; canvas.setPointerCapture(e.pointerId);
    const [x, y] = coords(e);
    plugin.pointer_down(x, y, e.shiftKey, e.detail || 1);
    pushChanged();
  });
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = coords(e);
    if (dragging) { plugin.pointer_drag(x, y, e.shiftKey); pushChanged(); }
    else plugin.pointer_move(x, y);
  });
  canvas.addEventListener("pointerup", () => { dragging = false; plugin.pointer_up(); pushChanged(); });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [x, y] = coords(e);
    plugin.wheel(x, y, -e.deltaY * 0.05, e.shiftKey);
    pushChanged();
  }, { passive: false });

  let shown = false;
  function draw(now) {
    if (plugin.render_face(scale, now / 1000, rgba)) {
      c2d.putImageData(imgData, 0, 0);
      if (!shown) {
        shown = true;
        canvas.classList.add("ready");
        if (boot) boot.classList.add("gone");
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
</script>"""


def stage(slug, name, m, root):
    if not m:
        return ""
    if slug in WASM_SLUGS and root == "../../":
        clip_idx = DEFAULT_CLIP.get(slug, 0)
        is_synth = slug in SYNTH_SLUGS
        if is_synth:
            clips_html = '<button type="button" class="clipbtn on">MIDI Arp</button>'
            play_label = "▶ Play synth"
        else:
            clip_names = ["Guitar DI", "Bass DI", "Drums", "Opal + Chime", "Lead DI"]
            clips_html = "".join(
                f'<button type="button" class="clipbtn{" on" if i == clip_idx else ""}">{lbl}</button>'
                for i, lbl in enumerate(clip_names)
            )
            play_label = "▶ Play clip"
        return (
            f'  <div class="live-plug" id="live-plug" data-slug="{slug}" data-clip="{clip_idx}" data-synth="{"1" if is_synth else "0"}">'
            f'<div class="live-bar">'
            f'<button type="button" data-play>{play_label}</button>'
            f'<div class="clips">{clips_html}</div>'
            f'<span class="grow"></span>'
            f'<select data-preset aria-label="Preset" style="visibility:hidden"></select>'
            f'<button type="button" class="byp" data-bypass>Wet</button>'
            f'</div>'
            f'<div class="live-stage">'
            f'<div class="live-frame" style="aspect-ratio: {m["w"]} / {m["h"]}">'
            f'<canvas></canvas>'
            f'<div class="live-boot" data-boot><span class="spin" aria-hidden="true"></span><span>Loading {E(name)}…</span></div>'
            f'<img data-fallback hidden src="{root}img/plugins/{slug}.webp" width="{m["w"]}" height="{m["h"]}" alt="The {E(name)} plugin interface">'
            f'</div></div></div>\n{WASM_PLAYER}'
        )
    return (f'  <figure class="stage" style="--accent:{m["accent"]}"><img src="{root}img/plugins/{slug}.webp" '
            f'width="{m["w"]}" height="{m["h"]}" alt="The {E(name)} plugin interface" fetchpriority="high"></figure>')


def plugin_card(slug, root, cls="pcard"):
    p, m = P[slug], MEDIA.get(slug)
    img = (f'<span class="pthumb" style="--accent:{m["accent"]}"><img src="{root}img/plugins/{slug}-card.webp" '
           f'width="{m["cw"]}" height="{m["ch"]}" alt="" loading="lazy"></span>') if m else ""
    return (f'<a class="{cls}" href="{root}plugins/{slug}/">{img}<span class="pn">{E(p["name"])}</span>'
            f'<span class="pk">{E(p["kind"])}</span><span class="pl2">{E(p["line"])}</span></a>')


def plugin_page(p):
    s = p["slug"]
    m = MEDIA.get(s)
    ctl = "\n".join(
        f'    <li><b>{E(g)}</b>' + " ".join(f"<code>{E(c.upper())}</code>" for c in cs) + "</li>" for g, cs in p["controls"])
    note = p["note"]
    note_html = ""
    if note:
        text, links = note
        note_html = f"  <p>{E(text)}" + "".join(f' <a href="{h}">{E(t)}</a>.' for h, t in links) + "</p>\n"
    rel = "\n".join(f"    {plugin_card(r, '../../')}" for r in p["related"])
    hear = ""
    if m and m.get("demos"):
        btns = "".join(f'<button type="button" data-src="../../audio/plugins/{d["file"]}" aria-pressed="false">'
                       f'<span class="ic" aria-hidden="true"></span>{E(d["label"])}</button>' for d in m["demos"])
        hear = (f'  <h2>Hear it</h2>\n  <p>Factory presets on a short loop, rendered by the plugin itself. Click one to play, and switch while it plays to compare.{(" <b>DRY</b> is the loop without " + E(p["name"]) + ".") if any(d["label"] == "DRY" for d in m["demos"]) else ""}</p>\n'
                f'  <div class="hear" style="--accent:{m["accent"]}"><div class="presets">{btns}</div><audio preload="none"></audio></div>')
    else:
        fg_wets = sorted((REPO / "audio").glob(f"fg-*-{s}.mp4"))
        if fg_wets and m:
            stem = fg_wets[0].stem.split("-")[1]
            dry_file = REPO / "audio" / f"fg-{stem}-dry.mp4"
            items = []
            if dry_file.exists():
                items.append(("DRY", f"../../audio/{dry_file.name}"))
            for wf in fg_wets:
                lbl = f"WET · {wf.stem.split('-')[1].upper()} ({E(p['name'])})"
                items.append((lbl, f"../../audio/{wf.name}"))
            btns = "".join(f'<button type="button" data-src="{src}" aria-pressed="false"><span class="ic" aria-hidden="true"></span>{lbl}</button>' for lbl, src in items)
            hear = (f'  <h2>Hear it</h2>\n  <p>Wet &amp; dry examples from the <em>Fault Glass</em> session, rendered through {E(p["name"])}. Switch while playing to compare.</p>\n'
                    f'  <div class="hear" style="--accent:{m["accent"]}"><div class="presets">{btns}</div><audio preload="none"></audio></div>')
    # Free samples rendered through this plugin, and its YouTube Short, when they exist.
    _sm = json.loads((REPO / "samples" / "manifest.json").read_text()) if (REPO / "samples" / "manifest.json").exists() else {}
    _shorts = {"halo": "bAH7uLOnVtQ", "engram": "QfP8MCUKhRU", "revenant": "zrRJU-4WaDU", "worldline": "OMI1LRs6aaM", "heirloom": "ykkdjMlN-jk", "lodestone": "TRqorhfkN6A", "ribbon": "ldEYA1uA_7c"}
    _groups = [(k, g) for k, g in _sm.items() if isinstance(g, dict) and p["name"] in g.get("chain", "")]
    if _groups:
        k, g = _groups[0]
        _n = sum(len(x["items"]) for _, x in _groups)
        hear += (f'\n  <p><a href="../../samples/#{k}">Free samples: {_n} sounds from a real session, through {E(p["name"])}</a>, '
                 f'royalty-free 24-bit WAV.</p>')
    if s in _shorts:
        hear += f'\n  <p><a href="https://youtube.com/shorts/{_shorts[s]}">Watch {E(p["name"])} on YouTube</a>.</p>'
    _explain = {"engram": ("Ls4WTAsYXOI", "How Engram remembers"), "revenant": ("dCaO3XQN_hE", "How Revenant learns your playing")}
    if s in _explain:
        _v, _t = _explain[s]
        hear += (f'\n  <h2>How it works</h2>\n  <iframe style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px" '
                 f'src="https://www.youtube-nocookie.com/embed/{_v}" title="{E(_t)}" loading="lazy" '
                 f'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>')
    qas = [
        (f"Does {p['name']} work in other DAWs?",
         f"Yes. {p['name']} runs as a VST3 and CLAP plugin in Ableton Live, Bitwig, Reaper, Studio One and other VST3 or CLAP hosts. It is not available as an Audio Unit yet, so Logic Pro cannot load it."),
        (f"How do I get {p['name']}?",
         f"{p['name']} is one of the 31 Bitdepth plugins included with Bloom early access. Buying Bloom gets you the DAW and all 31 plugins, with every update through v1."),
    ]
    feats = "\n".join(f'    <li><span class="fn">{i + 1:02d}</span>{E(d)}</li>' for i, d in enumerate(p["does"]))
    body = f"""{stage(s, p['name'], m, '../../')}
  <p class="answer">{E(p['lede'])}</p>
  <ul class="specs"><li>{E(p['kind'])}</li><li>{E(p['group'])}</li><li>VST3 and CLAP</li><li>macOS, Windows &amp; Linux (VST3 &amp; CLAP)</li><li>Included with Bloom</li></ul>
{hear}
  <h2>What does {E(p['name'])} do?</h2>
  <ul class="feats">
{feats}
  </ul>
  <h2>What is it good for?</h2>
  <ul class="uses">{"".join(f"<li>{E(u)}</li>" for u in p['uses'])}</ul>
  <h2>Controls</h2>
  <ul class="controls">
{ctl}
  </ul>
{note_html}{qa_html(qas)}
  <h2>Related plugins</h2>
  <div class="pgrid small">
{rel}
  </div>
  <p><a href="../">All 31 Bitdepth plugins</a></p>
{PLAYER_JS if hear else ""}"""
    url = f"{SITE}/plugins/{s}/"
    app = {"@type": "SoftwareApplication", "@id": url + "#app", "name": f"Bitdepth {p['name']}",
           "applicationCategory": "MultimediaApplication", "applicationSubCategory": f"Audio plugin ({p['kind']})",
           "operatingSystem": "macOS 11 or later (Apple Silicon)", "description": p["line"],
           "publisher": {"@type": "Organization", "name": "Bitdepth Audio", "url": f"{SITE}/"},
           "isPartOf": {"@id": f"{SITE}/#bloom"}, "url": url,
           **({"image": f"{SITE}/img/plugins/{s}.webp", "screenshot": f"{SITE}/img/plugins/{s}.webp"} if m else {}),
           "offers": {"@type": "Offer", "url": BUY, "price": "19.00", "priceCurrency": "USD",
                      "description": "Included with Bloom early access"}}
    out = page(slug=f"plugins/{s}", crumb=p["name"], root="../../",
               # Search shows ~60 characters of a title: name and kind first; the full line is the
               # social title and the H1.
               title=f"{p['name']}, {p['kind'][0].lower() + p['kind'][1:]} plugin for Mac | Bitdepth",
               og_title=f"{p['name']}: {p['line'].rstrip('.')}",
               desc=f"{p['line']} A {p['kind'][0].lower() + p['kind'][1:]} for Mac (VST3, CLAP), included with the Bloom DAW.",
               h1=p["name"], h1em=E(p["line"].rstrip(".")), body=body, ld=[app, faq_ld(qas)], parents=[("Plugins", "plugins")])
    write(f"plugins/{s}", out)


for _p in P.values():
    plugin_page(_p)

# The plugins index: each group's list becomes a grid of cards with the UI.
import re as _re
_idx = REPO / "plugins" / "index.html"
_t = _idx.read_text()
_t = _re.sub(r'<ul class="grid">(.*?)</ul>',
             lambda mm: '<div class="pgrid">\n' + "\n".join(
                 "    " + plugin_card(sl, "../") for sl in _re.findall(r'href="([a-z-]+)/"', mm.group(1))) + "\n  </div>",
             _t, flags=_re.S)
_idx.write_text(_t)
print(f"{len(P)} plugin pages written")
