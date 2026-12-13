---
title: "Architecture & shared-memory C ABI"
description: "How FerroUI.Avalonia and FerroUI.SkiaSharp achieve 100% binary compatibility and shared-memory interop performance over FerroUI without modifying ferroui-capi."
---

The `.NET 11` shims combine **NuGet bait-and-switch assembly packaging**, **versioned function-pointer C ABI tables**, **lock-free shared-memory command rings**, and a **single unified in-process Skia runtime** so managed UI and graphics calls run directly on FerroUI's Rust engine with minimal boundary overhead.

## Layered system architecture

| Layer | Location in `wieslawsoltes/FerroUI` | Responsibility |
| --- | --- | --- |
| **Managed bait-and-switch assemblies** | `bindings/avalonia/src/`, `bindings/skia/src/` | Strong-named `Avalonia.*` (`12.2.1.0`) and `SkiaSharp` (`3.119.0.0` / `4.159.0.0`) assemblies plus MSBuild `buildTransitive` conflict-resolution targets and source generators. |
| **Managed shared-memory interop** | `FerroUI.Avalonia.Interop`, `FerroUI.SkiaSharp.Interop` | `delegate* unmanaged[Cdecl, SuppressGCTransition]` function-pointer dispatch, pinned thread-local shared-memory rings (`FerroSkiaRing v2`), signal/property caches, and zero-copy framebuffer views. |
| **Avalonia native C ABI bridge** | `bindings/avalonia/native/` (`ferroui-avalonia-native`) | Exports `ferro_avalonia_api_table` (ABI v4), routes all 12 windowing & 13 rendering backends, hosts `FerroManagedCustomDrawOp` -> live `*mut skia_safe::Canvas`, exposes all 184 crates, and embeds `ferroui-skia-capi` (`rlib`). |
| **Skia native C ABI bridge** | `bindings/skia/native/` (`ferroui-skia-capi`) | Exports `ferro_skia_api_table` (ABI v3), replays `FerroSkiaRing v2` batches with zero-FFI `SkPaint` mutation, and wraps FerroUI's own `skia-safe = "=0.153.3"` (Ganesh + Graphite). |
| **Universal C ABI & FerroUI core** | `src/FerroUI.CApi/`, `src/*` | Untouched (`0 B` diff in `src/FerroUI.CApi/`); all shim-specific extensions live strictly under `bindings/*/native`. |

## Bait-and-switch binary compatibility

Every shim assembly preserves the exact runtime identity expected by precompiled `.NET` binaries and NuGet packages:

- **Assembly names & versions:**
  - `Avalonia`, `Avalonia.Base`, `Avalonia.Controls`, `Avalonia.Desktop`, `Avalonia.Skia`, and 24 companion assemblies emit `AssemblyVersion = 12.2.1.0` (`Avalonia.DesignerSupport` emits `0.7.0.0` matching upstream).
  - `SkiaSharp` emits `AssemblyVersion = 3.119.0.0` on the v3 track (`-p:FerroSkiaApiMajor=3`) and `4.159.0.0` on the v4 track (`-p:FerroSkiaApiMajor=4`, defining `FERRO_SKIA_V4`).
- **OSS public signing:** Assemblies are built with `<SignAssembly>true</SignAssembly>` and `<PublicSign>true</PublicSign>` against the upstream public keys (`AvaloniaPublicKey.snk`, PKT `c8d484a7012f9a8b`; `SkiaSharpPublicKey.snk`, PKT `0738eb9f132ed756`), so runtime strong-name assembly binding resolves third-party binaries directly to FerroUI's shim DLLs.
- **Ref / Lib / RID bait-and-switch layout:** Every managed `.nupkg` ships reference assemblies under `ref/net11.0/`, portable runtime assemblies under `lib/net11.0/`, and RID-specific runtime assemblies under `runtimes/<rid>/lib/net11.0/`.
- **Automatic upstream conflict resolution:** `buildTransitive/FerroUI.Avalonia.targets` and `buildTransitive/FerroUI.SkiaSharp.targets` automatically strip transitive upstream `Avalonia.*`, `SkiaSharp`, and `SkiaSharp.NativeAssets.*` assets (including `libSkiaSharp.*`) from compile, runtime, and publish graphs whenever a third-party NuGet transitively pulls them in.

## Single unified Skia runtime in-process

When an application uses both `FerroUI.Avalonia.Desktop` and `FerroUI.SkiaSharp`, having two separate Skia C++ binaries in one process would duplicate font caches, GPU contexts, and ~15 MB of binary size — and would make zero-copy `ISkiaSharpApiLeaseFeature` custom drawing impossible.

FerroUI solves this with a single unified Skia binary:

1. `ferroui-avalonia-native` (`libferroui_avalonia.{so,dylib,dll}`) links `ferroui-skia-capi` statically as an `rlib` against the exact same `skia-safe` build used by `ferroui-skia`.
2. `FerroAvaloniaApiTable` (ABI v4) exposes a `skia_api_table` pointer returning the live `FerroSkiaApiTable` (ABI v3) inside `libferroui_avalonia`.
3. `Avalonia.Skia`'s `[ModuleInitializer]` calls `FerroSkiaNative.BindApiTable(tablePtr)` on startup.
4. All `SkiaSharp` calls — both standalone `SKSurface`/`SKCanvas` and borrowed canvases leased inside `DrawingContext.Custom(ICustomDrawOperation)` — dispatch into that single Skia instance.
5. Consumers can optionally set `<FerroUIPruneStandaloneSkiaNative>true</FerroUIPruneStandaloneSkiaNative>` to omit standalone `libferroui_skia_capi` completely from build and publish outputs.

## Versioned function-pointer tables & zero-overhead FFI

Rather than issuing per-function `DllImport` / `LibraryImport` symbol resolutions across hundreds of exports, both native bridges export a single entry point:

- `ferro_avalonia_api_table()` returns a static `FerroAvaloniaApiTable` (ABI v4, size-prefixed, append-only).
- `ferro_skia_api_table()` returns a static `FerroSkiaApiTable` (ABI v3, size-prefixed, append-only).

On the `.NET 11` side:

- Leaf operations are stored as unmanaged `delegate* unmanaged[Cdecl, SuppressGCTransition]<...>` function pointers, eliminating marshaling stubs and GC-transition frames (~2 ns per leaf call).
- Any operation that can re-enter managed code (such as custom draw callbacks, event dispatch, or object release hooks) omits `SuppressGCTransition` so CoreCLR cooperative GC transitions remain 100% sound.
- Native library resolution (`FerroNative` and `FerroSkiaNative`) probes `NativeLibrary.GetMainProgramHandle()` (`__Internal`) first for NativeAOT static linking, iOS, and Browser WASM, then falls back to `runtimes/<rid>/native/` and standard platform load paths.

## Shared-memory rings & hot-path design

### Avalonia runtime bridge (`ferroui_avalonia` ABI v4)

- **Shared-memory command ring & property batching:** High-frequency property updates, layout passes, and visual mutations flush in batches across pinned shared memory instead of one FFI call per property.
- **Zero-copy headless framebuffer:** `FerroUI.Avalonia.Headless` exposes the native RGBA framebuffer pointer directly to managed code for instant inspection and PNG capture without per-frame managed copies.
- **Custom draw callback trampoline:** `AvaloniaCustomControl` and `FerroManagedCustomDrawOp` invoke a single `[UnmanagedCallersOnly]` trampoline passing the live `*mut skia_safe::Canvas` and current opacity directly into a pooled `ISkiaSharpApiLeaseFeature` (0 managed allocations per frame).

### Skia command ring (`FerroSkiaRing v2`, `'SKIB'`)

`FerroSkiaRing v2` batches Skia `SKCanvas` draw, transform, clip, and paint mutations into a pinned **1 MB thread-local shared-memory buffer** flushed in a single FFI call:

| Mechanism | Design | Impact |
| --- | --- | --- |
| **Compact 4-byte headers** | `[u8 op, u8 flags, u16 size_words]` with an 8-byte extended escape for payloads >256 KB; 45 opcodes. | **-45.2% fewer FFI flushes** (`540` vs `985` across 5.15M ops -> ~9,546 ops/flush). |
| **Zero-FFI direct `SkPaint` mutation** | Startup self-verification (`verify_direct_paint_layout()`) validates `RawSkPaintLayout` against `skia_safe::Paint` getters; `COLOR_ONLY` (`0x20`, 4 B) writes `fColor4f` via a compile-time `U8_TO_F32[256]` LUT directly in Rust memory, and 16 B POD writes color, width, miter, and bitfields directly without C++ setter calls. | Eliminates 100% of C++ `SkPaint::set*` FFI overhead in tight draw loops. |
| **Single-branch C# encoders** | Constant-folded headers + 64/32-bit integer POD comparison emit 0 B (`REUSE_LAST_PAINT`), 4 B (`COLOR_ONLY`), or 16 B inline paint in one branch. | ~6 ns C# ring encode latency; batched `DrawRect_10k` beats direct zero-wrapper C ABI. |
| **Hot/cold L1i replay split** | 15 hottest draw/transform opcodes stay in a tight <1 KB hot loop; 30 cold opcodes outline into `#[inline(never)] replay_cold_op`. | Keeps hot loop register-resident across 20k+ ops/flush. |
| **Peephole transform fusion** | Consecutive `Save+Translate`, `Save+Translate+Rotate` (single `canvas.concat(&T*R)`), and `Save+Translate+Scale` fuse in the ring buffer. | Up to **1.92×** faster transform-heavy recording. |
| **Inline geometry & pooled paths** | `SKOP_DRAW_POLYLINE` (`Path::polygon`) and `SKOP_DRAW_RAW_PATH` (`Path::raw`) stream geometry inline without allocating native `SkPath`; `SKPathBuilder` rents verb/point/conic buffers from `ArrayPool` with capacity hints. | Up to **2.44×** faster curved path recording. |

## Related guides

- [Avalonia 12.2.1 shim, backends & crates]({{BASE}}/dotnet/avalonia-shim/)
- [SkiaSharp v3/v4 & Skia Graphite shim]({{BASE}}/dotnet/skiasharp-shim/)
- [NuGet packages & multi-platform native packaging]({{BASE}}/dotnet/packages-and-native/)
- Repository architecture references: [`docs/avalonia-shim-architecture.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/avalonia-shim-architecture.md) and [`docs/skiasharp-shim-architecture.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/skiasharp-shim-architecture.md).
