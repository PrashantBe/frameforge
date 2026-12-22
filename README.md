# FrameForge

**How much faster can C++ run inside your browser?** Give three engines the same video frame, check every output byte, and time the filters on your machine.

[**Open the video lab**](https://prashantbe.github.io/frameforge/) · [C++ kernels](src/filters.cpp) · [JavaScript kernels](docs/kernels.js) · [Forge roadmap](ROADMAP.md)

[![FrameForge comparing three engines on a synthwave drive, switching filters and running a benchmark](media/preview.gif)](https://prashantbe.github.io/frameforge/)

## Try a 4K race

1. Leave **Sunset Drive** playing or drop a local video onto the page. The camera button requests video only. Return to Sunset Drive to stop the camera.
2. Select **Sobel edges** and drag **Mix** from 0% to 100%. At zero you see the original colors. At 100% you see the filter output. The slider changes the preview blend while all engines keep doing the same work.
3. Set processing resolution to **4K UHD** and click **Run benchmark**. Download the JSON for all 15 measured batches.
4. Repeat with **Motion mask**, **Sharpen**, **Soft blur** or **Emboss**. Try a different browser or device.

Click any preview to enlarge it. Use Space for playback when the page has focus, 1–3 to focus a lane, and Esc to return. The app processes media locally. It has no analytics or upload endpoint.

## What runs where

```text
Video / camera → sample one frame → dedicated worker → 8-bit luminance
                                                        │
                       ┌────────────────────────────────┼────────────────────┐
                       ▼                                ▼                    ▼
                  JS typed arrays                 C++ scalar Wasm      C++ Wasm SIMD
                       │                                │                    │
                       └────────────────────────────────┼────────────────────┘
                                                        ▼
                                        exact byte comparison → preview
```

[The worker](docs/worker.js) runs the three filters **sequentially** on identical inputs, rotating the first engine each sample. WebAssembly modules are preloaded, each with its own fixed memory. Each call processes a whole frame. C++ uses 16 byte lanes for motion detection and widens eight pixels at a time to 16-bit lanes for the other filters. Scalar tails handle odd widths.

- **Sobel** adds absolute horizontal and vertical gradients, capped at 255. **Motion** marks luminance changes greater than 48 between consecutive sampled frames.
- **Sharpen** subtracts the four direct neighbors from five times the center pixel. **Blur** averages those neighbors with a fourfold center weight. **Emboss** combines horizontal and vertical differences with an offset of 128.
- Neighborhood filters leave a black one-pixel border. Color blending happens after timing. Once all three byte arrays agree, a single 640 × 360 composite is displayed across all panes. Any mismatch stops the run.

## Reading the measurements

The cards show median filter time over up to 21 recent samples. The graph shows individual samples from the last 12 seconds. A live sample averages 1–4 passes depending on size. The playback counter measures complete comparisons per second. The player skips input frames when processing falls behind. Changing processing resolution resamples the source. The included 960 × 540 clip becomes a 3840 × 2160 workload at 4K.

**Run benchmark** freezes one input pair. Six warm-up batches precede 15 timed batches. Each contains 2, 4 or 10 passes per engine depending on resolution. Speedup is the median JavaScript time divided by the engine median. Decoding, scaling, luminance conversion, memory copies, verification and drawing are excluded. Timer granularity can obscure very short calls. A dash indicates an unavailable ratio.

One local 4K Sobel run on a Ryzen 7 7735HS in WSL with headless Chromium 153 produced the following medians.

| Engine | Milliseconds per pass | Relative throughput |
|---|---:|---:|
| JavaScript | 39.00 | 1.00× |
| Scalar C++ Wasm | 24.40 | 1.60× |
| C++ Wasm SIMD | 2.75 | 14.18× |

This measures one CPU filter on one machine. Frame rate also depends on the rest of the pipeline. Hardware, scheduling, source content, compiler and browser versions affect results. The recorded demo uses 720p.

## Run locally

```sh
git clone https://github.com/PrashantBe/frameforge.git
cd frameforge
make serve
```

Open [localhost:8217](http://127.0.0.1:8217). The checked-in build needs Python 3, Make and a modern browser with Wasm SIMD, OffscreenCanvas, workers and WebM playback. Webcam access requires permission and a secure context such as localhost or HTTPS. Local video formats depend on browser codecs.

| Command | Purpose |
|---|---|
| `make` | Rebuild both modules with an activated Emscripten SDK. Tested with 4.0.10. |
| `make test` | Run Node kernel tests against the checked-in modules, including 4K, tiny frames and scalar tails. |
| `make offline` | Build a single self-contained `build/FrameForge.html` file with Python 3. |
| `make demo` | Regenerate the original [Sunset Drive](tools/sunset.js) clip with Playwright, Chromium and FFmpeg with libvpx-vp9. |

Both C++ builds use C++17 and `-O3`. Scalar disables LLVM vectorization. The SIMD build enables `-msimd128` and uses explicit intrinsics. No third-party runtime libraries are needed.

For the browser tests, keep the local server running and open a second terminal with Node.js 22 or newer.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
```

The browser suite exercises playback, resizing, the JSON download, local uploads, an invalid video, a synthetic camera and stream cleanup. Pass a served URL as the first argument to exercise another deployment.

Built by [Prashant Beniwal](https://github.com/PrashantBe).
