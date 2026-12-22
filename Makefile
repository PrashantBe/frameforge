FLAGS = -std=c++17 -O3 --no-entry -sINITIAL_MEMORY=33554432 -sEXPORTED_FUNCTIONS=_buffers,_sobel,_motion,_sharpen,_blur,_emboss
.PHONY: all serve test demo
all: docs/scalar.wasm docs/simd.wasm
docs/scalar.wasm: src/filters.cpp
	em++ $< $(FLAGS) -fno-vectorize -fno-slp-vectorize -o $@
	chmod 644 $@
docs/simd.wasm: src/filters.cpp
	em++ $< $(FLAGS) -msimd128 -o $@
	chmod 644 $@
serve:
	python3 -m http.server 8217 --directory docs --bind 127.0.0.1
test:
	node tests/kernels.cjs
demo:
	node tools/render.cjs
	ffmpeg -loglevel error -y -i docs/sunset.webm -frames:v 1 -q:v 2 docs/poster.jpg

.PHONY: offline
offline:
	python3 tools/offline.py
