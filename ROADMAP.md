# The Forge series

Each Forge experiment takes one browser workload, builds the same operation in JavaScript, scalar C++ WebAssembly and SIMD, then gives visitors the controls to test it themselves. FrameForge is the first release. The other projects below are proposals.

| Order | Lab | First interaction | Main measurement |
|---|---|---|---|
| 01 | FrameForge · released | Compare video filters on the current frame | ms per pass |
| 02 | ImageForge | Drag a comparison lens over a 24 MP photo | megapixels per second |
| 03 | AudioForge | Isolate frequency bands in a live spectrum | block time and missed deadlines |
| 04 | PhysicsForge | Pour particles into a wind tunnel | particles per 16.67 ms step |
| 05 | VideoForge | Paint regions that play the past | frame latency and buffer size |
| 06 | ForgeBench | Compare exported runs across browsers | median, p95 and variance |

## ImageForge · photo processing

Start with a 2–2½ hour prototype. Reuse FrameForge's Sobel and sharpen kernels, then add a separable blur. Decode a local image, split it into tiles with a one-pixel overlap for 3 × 3 filters and keep a full-resolution export separate from the zoomed preview.

- **Build** · Add pan, zoom, a draggable before/after lens and lossless PNG export. Measure kernel time and full import-to-export time separately.
- **Pass** · Compare tiled and untiled output on odd-sized fixtures. Check seams and borders at 400% zoom. Preserve transparency or visibly declare an opaque-only prototype.
- **Demo** · Reveal fine architectural detail under the lens, then race the full image through all three engines.

## AudioForge · interactive signal processing

Use a generated chord first. Load the processing modules before starting the audio stream. Begin with low volume and explicit playback. Use an AudioWorklet for the active engine and run the three-way comparison offline on matching PCM blocks.

- **Build** · Display a spectrum, isolate one frequency band, then add a local WAV reader. Start with a short FIR filter and a floating-point reference.
- **Pass** · Verify impulse response, silence and sine fixtures within a documented tolerance. Measure p95 block time against the actual block duration, and report any overruns.
- **Demo** · Pull one tone out of a chord and switch implementations without changing the output level.

## PhysicsForge · interactive simulation

Start with particles under gravity and drag. Store x, y and velocity in separate contiguous arrays. Use a fixed timestep, a seeded initial state and pointer-driven forces recorded once for replay.

- **Build** · Sweep particle count from 10,000 upward. Render one verified state with instanced WebGL points and measure simulation separately from drawing.
- **Pass** · Compare positions and velocities at ticks 1, 60 and 600 within a stated tolerance. Reject non-finite values. Report the largest tested count meeting the frame budget.
- **Demo** · Launch the same vortex through three engines and show the frame-budget crossing.

## VideoForge · time effects and export

Extend the video lab into an editor. Begin with a circular buffer of 60 grayscale 640 × 360 frames, about 13.2 MiB. Map horizontal position to frame age for a slit-scan effect.

- **Build** · Add a brush that freezes the past, a history slider and an explicit memory budget. Add local clip export in a later pass.
- **Pass** · Verify timestamps against a numbered test clip, wrap the buffer twice and release all retained frames when changing sources.
- **Demo** · Move one hand through the camera and leave a trail across multiple moments.

## ForgeBench · shared measurement tools

Extract the common runner after a second lab exists. Version the JSON schema and include build ID, filter parameters, frame size, sample count, warm-up policy and correctness checks. Make hardware labels optional. Keep imported reports on the device.

- **Build** · Load two compatible reports, plot timing distributions and flag mismatched workloads.
- **Pass** · Hide speedup claims when validation fails. Distinguish cold start, steady-state computation and end-to-end latency. Add Node.js and native C++ baselines for deterministic fixtures.
- **Demo** · Compare the same workload across two browsers on one machine.

## Release practice

Keep each lab independently runnable. Start with one interaction and a correctness fixture. Add a short recording and reproducible benchmark before publishing. Share only synthetic fixtures and opt-in results. Keep camera frames, photos and audio out of reports.
