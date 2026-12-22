#include <cstdint>
#ifdef __wasm_simd128__
#include <wasm_simd128.h>
#endif
using Byte = uint8_t;

static inline int magnitude(int x) { return x < 0 ? -x : x; }
extern "C" __attribute__((noinline))
void motion(const Byte* a, const Byte* b, Byte* __restrict out, int w, int h) {
    int i=0;
#ifdef __wasm_simd128__
    for (; i+16<=w*h; i+=16) {
        auto x=wasm_v128_load(a+i), y=wasm_v128_load(b+i);
        auto d=wasm_i8x16_sub(wasm_u8x16_max(x,y),wasm_u8x16_min(x,y));
        wasm_v128_store(out+i,wasm_u8x16_gt(d,wasm_i8x16_splat(48)));
    }
#endif
    for (; i<w*h; ++i)
        out[i] = -(magnitude(a[i]-b[i]) > 48);
}
extern "C" __attribute__((noinline))
void sobel(const Byte* a, const Byte*, Byte* __restrict out, int w, int h) {
    // Leave the one-pixel border at zero.
    for (int y=1; y<h-1; ++y) {
        int i=y*w+1, end=(y+1)*w-1;
#ifdef __wasm_simd128__
        // Widen 8 luminance samples to 16-bit lanes before subtracting.
        for (; i+8<=end; i+=8) {
            auto diff=[&](int x,int y) {
                return wasm_i16x8_sub(wasm_u16x8_load8x8(a+i+x),wasm_u16x8_load8x8(a+i+y));
            };
            auto add=wasm_i16x8_add;
            auto diag=diff(w+1,-w-1), anti=diff(1-w,w-1);
            auto dx=diff(1,-1), dy=diff(w,-w);
            auto gx=add(add(dx,dx),add(diag,anti));
            auto gy=add(add(dy,dy),wasm_i16x8_sub(diag,anti));
            auto v=add(wasm_i16x8_abs(gx),wasm_i16x8_abs(gy));
            wasm_v128_store64_lane(out+i,wasm_u8x16_narrow_i16x8(v,v),0);
        }
#endif
        for (; i<end; ++i) {
            const int16_t gx = a[i-w+1]-a[i-w-1] + 2*(a[i+1]-a[i-1]) + a[i+w+1]-a[i+w-1];
            const int16_t gy = a[i+w-1]-a[i-w-1] + 2*(a[i+w]-a[i-w]) + a[i+w+1]-a[i-w+1];
            const int16_t v = magnitude(gx)+magnitude(gy);
            out[i] = v > 255 ? 255 : v;
        }
    }
}

// All stencils use the same four orthogonal neighbours. Arithmetic fits i16.
enum Mode { Sharpen, Blur, Emboss };
template<Mode mode>
static void stencil(const Byte *a, Byte *__restrict out, int w, int h) {
    for (int y=1;y<h-1;y++) {
        int i=y*w+1, end=(y+1)*w-1;
#ifdef __wasm_simd128__
        for (; i+8<=end; i+=8) {
            auto load=[&](int d){return wasm_u16x8_load8x8(a+i+d);};
            auto add=wasm_i16x8_add, sub=wasm_i16x8_sub;
            auto l=load(-1), r=load(1), t=load(-w), b=load(w), c=load(0);
            auto sum=add(add(l,r),add(t,b));
            v128_t v;
            if constexpr (mode==Sharpen)
                v=sub(add(wasm_i16x8_shl(c,2),c),sum);
            if constexpr (mode==Blur)
                v=wasm_u16x8_shr(add(wasm_i16x8_shl(c,2),sum),3);
            if constexpr (mode==Emboss)
                v=add(wasm_i16x8_splat(128),sub(add(r,b),add(l,t)));
            wasm_v128_store64_lane(out+i,wasm_u8x16_narrow_i16x8(v,v),0);
        }
#endif
        for (;i<end;i++) {
            int l=a[i-1],r=a[i+1],t=a[i-w],b=a[i+w],c=a[i],v;
            if constexpr (mode==Sharpen) v=5*c-l-r-t-b;
            if constexpr (mode==Blur) v=(4*c+l+r+t+b)>>3;
            if constexpr (mode==Emboss) v=128+r+b-l-t;
            out[i]=v<0?0:v>255?255:v;
        }
    }
}
extern "C" {
void sharpen(const Byte*a,const Byte*,Byte*o,int w,int h){stencil<Sharpen>(a,o,w,h);}
void blur(const Byte*a,const Byte*,Byte*o,int w,int h){stencil<Blur>(a,o,w,h);}
void emboss(const Byte*a,const Byte*,Byte*o,int w,int h){stencil<Emboss>(a,o,w,h);}
alignas(16) static Byte frames[3*3840*2160];
Byte* buffers() { return frames; }
}
