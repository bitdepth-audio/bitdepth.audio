# Show HN

Show HN is for something people can try now; the browser build qualifies. The
owner posted bitdepth.audio on 2026-12-14 ("I made the next generation of music
software", 1 point) and /holiday/ on 2026-12-19 (2 points); neither drew a
discussion, so a Show HN is allowed. If it does not take off, do not repost it.

Suggested time: Mon 2027-01-04, 08:00 America/Los_Angeles. Stay for the first
two hours to answer comments.

| Field | Value |
|---|---|
| Title (80 max) | Show HN: Bloom – a DAW I built in Rust, running in your browser |
| URL | https://bitdepth.audio/bloom/try/ |

Text:

> I built a DAW, Bloom, and its plugins in Rust, on my own. The link is the real app compiled to WebAssembly with a 6-track session, so you can play with it before reading anything else.
>
> A DAW lives by one rule: the audio callback can never wait. At a 32-sample buffer and 44.1 kHz that is 725 µs for every track, synth and amp model. So the audio thread never allocates, locks or does I/O. Parameters live in preallocated atomics. A graph edit (from the UI, or from Claude over MCP) compiles a new immutable schedule off-thread, and the audio thread swaps one pointer at the next quantum. The old graph goes back over a ring buffer, so a worker drops it, never the audio thread. Silent plugins sleep. Benchmarked on Apple Silicon at a 32-sample buffer, Bloom records 100 tracks while playing back 100 more with zero xruns. The same no-alloc DSP crates compile to wasm32 inside an AudioWorklet, which is what the link runs. Write-up: https://bitdepth.audio/blog/audio-thread-never-waits/
>
> It hosts VST3 and CLAP, plays Neural Amp Modeler files, captures your own amp or pedal, and ships an MCP server (44 tools) so Claude can arrange and mix in it locally. It comes with 31 instruments and effects I wrote: a reverb that uses softmax attention to recall earlier chords, a 96-neuron reservoir trained live on your playing, a pixel-sorting effect, a physically modelled guitar.
>
> The plugin framework (Stave) and the plugins are MIT: https://github.com/bitdepth-audio/stave and https://github.com/bitdepth-audio/stave-plugins. Bloom itself is not open source yet; I'm preparing a GPLv3 release. The native app is for Apple Silicon Macs, with early Windows and Linux builds, and is $19 in early access.
>
> Happy to go into the realtime host, the plugin wrappers or the WebAssembly build.

Be ready for: "on what machine, interface and sample rate was the 100/100
benchmark run?" Have the answer before posting; if it can't be named, cut that
sentence.
