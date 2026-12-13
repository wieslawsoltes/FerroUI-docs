---
title: "SkiaSharp v3/v4 & Skia Graphite shim"
description: "100% API- and binary-compatible dual-track FerroUI.SkiaSharp (v3 3.119.4 and v4 4.159.0) with full Skia Graphite GPU, SKPathBuilder, SKMesh, SkSL, and FerroSkiaRing v2 shared-memory batching."
---

`FerroUI.SkiaSharp` is a **100.00% API- and binary-compatible** drop-in replacement for both **SkiaSharp v3 (`3.119.4`)** and **SkiaSharp v4 (`4.159.0` + Skia Graphite GPU)** on `.NET 11`, built directly on FerroUI's own Skia runtime (`skia-safe = "=0.153.3"` + patched `external/rust-skia-bindings`) with **zero upstream `libSkiaSharp` dependency**.

## Dual-track v3 & v4 binary compatibility

Both NuGet tracks are compiled from one codebase (`-p:FerroSkiaApiMajor=3` and `-p:FerroSkiaApiMajor=4`, defining `FERRO_SKIA_V4`), signed with official `PublicKeyToken = 0738eb9f132ed756`, and backed by the same unified native runtime (`FerroUI.SkiaSharp.Native.*`, C ABI v3):

| Track | NuGet version | `SkiaSharp.dll` `AssemblyVersion` | `lib/` parity | `ref/` parity | `ApiCompat` issues |
| --- | --- | --- | --- | --- | ---: |
| **SkiaSharp v3** | `3.119.4-ferroui.1` | `3.119.0.0` | `205/205` types, `3,149/3,149` members (**100.00%**) | `205/205` types, `3,141/3,141` members (**100.00%**) | **0** |
| **SkiaSharp v4 (+ Graphite)** | `4.159.0-ferroui.1` | `4.159.0.0` | `253/253` types, `3,657/3,657` members (**100.00%**) | `251/251` types, `3,502/3,502` members (**100.00%**) | **0** |

The v3 track also includes additive v4 and Graphite APIs so applications can adopt `SKPathBuilder`, `SKGraphiteContext`, `SKMesh*`, or `SKWebpEncoder` without waiting to migrate all third-party dependencies from v3 to v4.

## Full Skia Graphite GPU API (all 20 `SKGraphite*` types)

`FerroUI.SkiaSharp` implements the full SkiaSharp v4 Skia Graphite surface, wired to real `skia_safe::gpu::graphite` on Apple Metal (`osx-arm64`, `osx-x64`, `ios-arm64`, `iossimulator-arm64`) and `graphite-vulkan` builds, with safe runtime capability probing on every other target:

- **Context & recording pipeline:** `SKGraphiteContext` (`IsBackendAvailable`, `CreateVulkan`, `CreateMetal`, `CreateDawn`, `CreateRecorder`, `InsertRecording`, `Submit`, `PerformDeferredCleanup`, `CheckAsyncWorkCompletion`, `RequestReadPixels`), `SKGraphiteRecorder`, `SKGraphiteRecording`, `SKGraphiteInsertRecordingInfo`, `SKGraphiteSubmitInfo`, `SKGraphiteBackend`, `SKGraphiteInsertStatus`.
- **Textures, caches & backend configuration:** `SKGraphiteBackendTexture`, `SKGraphiteTextureInfo`, `SKGraphiteImageCache`, `SKGraphiteContextOptions`, `SKGraphiteVkBackendContext`, `SKGraphiteVkTextureInfo`, `SKGraphiteMtlBackendContext`, `SKGraphiteMtlBackendContextInit`, `SKGraphiteDawnBackendContext`, `SKGraphiteDawnBackendContextInit`.
- **Interop delegates & surface/image bridges:** `SKGraphiteVkGetProcedureAddressDelegate`, `SKGraphiteFindOrCreateImageDelegate`, `SKGraphiteRecordingFinishedDelegate`, `SKSurface.Create(SKGraphiteRecorder, ...)`, and `SKImage.ToTextureImage(SKGraphiteRecorder, ...)`.

```csharp
using SkiaSharp;

if (SKGraphiteContext.IsBackendAvailable(SKGraphiteBackend.Metal))
{
    var mtl = new SKGraphiteMtlBackendContext(deviceHandle, queueHandle);
    using var ctx = SKGraphiteContext.CreateMetal(mtl);
    using var recorder = ctx.CreateRecorder();
    using var surface = SKSurface.Create(recorder, new SKImageInfo(800, 600));
    surface.Canvas.Clear(SKColors.SlateBlue);
    using var recording = recorder.Snap();
    ctx.InsertRecording(new SKGraphiteInsertRecordingInfo(recording));
    ctx.Submit(SKGraphiteSubmitInfo.Default);
}
```

## Complete 2D, GPU, SkSL, Codec & Document API coverage

| Area | Implemented types & capabilities |
| --- | --- |
| **Ganesh GPU (`GR*`)** | `GRContext`, `GRRecordingContext`, `GRGlInterface`, `GRBackendTexture`, `GRBackendRenderTarget`, `GRGlTextureInfo`, `GRGlFramebufferInfo`, `GRVkImageInfo` (dual v3 `GrVkYcbcrConversionInfo` & v4 `GRVkYcbcrConversionInfo`), `GRVkBackendContext`, `GRMtlBackendContext`, `GRD3DBackendContext`, `GRContextOptions`, `GRBackend`, `GRSurfaceOrigin`. |
| **Paths (`SKPathBuilder`, `SKPath`, `SKPathMeasure`)** | Full 52-member v4 `SKPathBuilder` (`MoveTo`, `LineTo`, `QuadTo`, `ConicTo`, `CubicTo`, `ArcTo`, `AddRect`, `AddOval`, `AddCircle`, `AddRoundRect`, `AddPoly`, `AddPath`, `Transform`, `Offset`, `Snapshot`, `Detach`, `Reset`) with `ArrayPool` capacity-hinted zero-allocation transfer into `SKPath`; `SKPathMeasure` (`Length`, `IsClosed`, `GetPositionAndTangent`, `GetMatrix`, `GetSegment`, `NextContour`); `SKPath.Simplify`, `ToWinding`, `IsConvex`, `IsRect`, `IsOval`; `SKPaint.GetFillPath(SKPathBuilder)` and `GetFastBounds`. |
| **SkSL, Blenders, Vertices & Meshes (`SKMesh*`)** | Real SkSL compilation and execution via `SKRuntimeEffect.CreateShader` / `CreateColorFilter` / `CreateBlender` + `SKRuntimeShaderBuilder` / `SKRuntimeColorFilterBuilder` / `SKRuntimeBlenderBuilder` / `SKRuntimeEffectUniforms` / `SKRuntimeEffectChildren`; `SKBlender.CreateBlendMode` / `CreateArithmetic`; `SKVertices.CreateCopy` + `DrawVertices`; complete 12-type `SKMesh*` pipeline (`SKMeshSpecification`, `SKMeshSpecificationBuilder`, `SKMeshVertexBuffer`, `SKMeshIndexBuffer`, `SKMeshBuilder`, `SKIndexedMeshBuilder`, `SKMesh`, and `SKCanvas.DrawMesh` honoring `SKBlender` blend modes). |
| **Filters, Shaders, ColorSpace & Variable Fonts** | Full v3/v4 `SKColorFilter`, `SKImageFilter` (`CreateCrop`, `CreateDilate`, `CreateErode`, `CreateMatrixConvolution`, `CreateDisplacementMapEffect`, `CreateBlendMode`, `CreateArithmetic`, `CreateMerge`, `CreateTile`, `CreateShader`, `CreateImage`, `CreatePicture`), `SKMaskFilter`, `SKPathEffect` (`CreateTrim`, `Create1DPath`, `Create2DLine`, `Create2DPath`), `SKShader` (`CreatePerlinNoise*`, `CreateBlend(SKBlender)`, `WithColorFilter`, `CreatePicture`), `SKColorSpace` (`CreateCicp`, `ToLinearGamma`, `ToSrgbGamma`, `GetNumericalTransferFunction`, `ToProfile`), v4 `SKColorType` values `25..28`, Variable Fonts (`SKFontArguments`, `SKFourByteTag`, `SKFontVariationAxis`, `SKFontVariationPositionCoordinate`, `SKFontPaletteOverride`, `SKTypeface.Empty`, `Clone(SKFontArguments)`), `SKFont.GetGlyphPath`, and `SKTextBlobBuilder`. |
| **Codecs, WebP, PDF/SVG, Streams & Canvas Fan-Out** | Native `SKCodec` decode/scale/info, header-only `SKBitmap.DecodeBounds`, `SKWebpEncoder` & `SKWebpEncoderFrame` (pure-Rust VP8L lossless & animated RIFF/WEBP + optional `libwebp`), native `SKDocument.CreatePdf` (`%PDF-`), `SKSvgCanvas`, full `SKStream` / `SKWStream` hierarchy with zero-copy `SKData.AsStream()`, `SKPicture` serialize/deserialize/shader, `RequestReadPixels`, `SKDrawable`, real `SKPictureRecorder`-backed `SKNWayCanvas` fan-out (0 ns overhead when unused), `SKOverdrawCanvas`, `SKGraphics`, and `SKColor.Parse/TryParse(ReadOnlySpan<char>)`. |

## How `FerroSkiaRing v2` beats official `SkiaSharp`

Every draw call on an `SKCanvas` encodes into a thread-local pinned 1 MB shared-memory ring (`FerroSkiaRing v2`, magic `'SKIB'`) instead of crossing P/Invoke per call:

- **Inline paint diffing:** If the `SKPaint` has no heap shader/filter, the ring compares its non-color POD fields in 64+32-bit integers and emits **0 bytes** (`REUSE_LAST_PAINT`), **4 bytes** (`COLOR_ONLY`), or **16 bytes** inline — and in Rust mutates `SkPaint` directly in memory after startup layout self-verification (`verify_direct_paint_layout()`), avoiding 100% of C++ `SkPaint::set*` FFI calls.
- **Inline paint on `SaveLayer` / `DrawImage` / `DrawBitmap` / `DrawSurface` / `DrawPicture`:** Avoids native `SkPaint` heap allocation when drawing images or translucent layers (**2.50×** faster `DrawImage_InlinePaint_5k`, **1.76×** faster `SaveLayer_InlinePaint_1k`).
- **Peephole transform fusion:** Fuses consecutive `Save + Translate`, `Save + Translate + Rotate` (single `canvas.concat(&T*R)`), and `Save + Translate + Scale` (**1.92×** faster `Record_TransformStack_10k`).
- **Inline polylines & curved paths:** Streams `SKPath` / `SKPathBuilder` geometry directly via `SKOP_DRAW_POLYLINE` (`SkPath::polygon`) and `SKOP_DRAW_RAW_PATH` (`SkPath::raw`) without allocating native path objects (**2.44×** faster `Record_CurvedPaths_Cubic_1k`, **2.00×** faster `Record_SparklineWall_60x120`).
- **Single-pass ASCII text encoding:** Writes ASCII strings straight into the ring without a UTF-8 byte-counting pass (**2.09×** faster `Record_TextDraw_Ascii_5k`).

## Related guides

- [Architecture & shared-memory C ABI]({{BASE}}/dotnet/architecture/)
- [Avalonia 12.2.1 shim, backends & crates]({{BASE}}/dotnet/avalonia-shim/)
- [NuGet packages & multi-platform native packaging]({{BASE}}/dotnet/packages-and-native/)
- [Benchmarks, compatibility & verification]({{BASE}}/dotnet/benchmarks-and-verification/)
- Repository deep dive: [`docs/skiasharp-shim-architecture.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/skiasharp-shim-architecture.md).
