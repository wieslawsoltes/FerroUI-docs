---
title: "Benchmarks, compatibility & verification"
description: "Verified API/binary compatibility proofs, Cranpose Avalonia and Skia benchmarks, 19/19 SkiaSharp v3/v4 micro/recording benchmarks, and upstream test validation."
---

Every release of `FerroUI.Avalonia.*` and `FerroUI.SkiaSharp` is verified against official upstream Avalonia `12.2.1` and `SkiaSharp` `3.119.4` / `4.159.0` packages across **API compatibility**, **unmodified binary execution**, **pixel-exact rendering**, **real-world Cranpose workloads**, and **upstream unit tests**.

## 100.00% `ApiCompat` & unmodified binary drop-in proofs

`FerroUI.Avalonia.ApiCompat` inspects the actual assemblies extracted from the packed `.nupkg` artifacts against official NuGet packages:

| Surface | Assembly identity | Types | Members | Issues |
| --- | --- | ---: | ---: | ---: |
| **29 `Avalonia.*` assemblies** vs Official `12.2.1` | `v12.2.1.0`, `PKT=c8d484a7012f9a8b` | **100.00%** | **100.00%** | **0** |
| **`SkiaSharp` v3 `lib/net11.0`** vs Official `3.119.4` | `v3.119.0.0`, `PKT=0738eb9f132ed756` | **205 / 205 (100.00%)** | **3,149 / 3,149 (100.00%)** | **0** |
| **`SkiaSharp` v3 `ref/net11.0`** vs Official `3.119.4` | `v3.119.0.0`, `PKT=0738eb9f132ed756` | **205 / 205 (100.00%)** | **3,141 / 3,141 (100.00%)** | **0** |
| **`SkiaSharp` v4 `lib/net11.0`** vs Official `4.159.0` | `v4.159.0.0`, `PKT=0738eb9f132ed756` | **253 / 253 (100.00%)** | **3,657 / 3,657 (100.00%)** | **0** |
| **`SkiaSharp` v4 `ref/net11.0`** vs Official `4.159.0` | `v4.159.0.0`, `PKT=0738eb9f132ed756` | **251 / 251 (100.00%)** | **3,502 / 3,502 (100.00%)** | **0** |

**Three true binary drop-in proofs** compile an unmodified plugin assembly strictly against official upstream NuGet packages and execute it directly against FerroUI's packed NuGets with **0 upstream `libSkiaSharp.so`**:

1. **Avalonia `12.2.1` binary drop-in:** Precompiled Avalonia `12.2.1` plugin executes unchanged on `FerroUI.Avalonia 12.2.1-ferroui.1` (`PASS`).
2. **SkiaSharp `3.119.4` binary drop-in** (`bindings/skia/tests/FerroUI.SkiaSharp.BinaryCompatTest/`): Precompiled `SkiaSharp 3.119.4` plugin executes unchanged on `FerroUI.SkiaSharp 3.119.4-ferroui.1` (`PASS`).
3. **SkiaSharp `4.159.0` + Graphite binary drop-in** (`bindings/skia/tests/FerroUI.SkiaSharp.V4BinaryCompatTest/`): Precompiled `SkiaSharp 4.159.0` plugin exercising `SKGraphiteContext`, `SKPathBuilder`, `SKMesh*`, `SKWebpEncoder`, CICP `SKColorSpace`, `RequestReadPixels`, `SKFourByteTag`, and `SKColor.Parse(ReadOnlySpan<char>)` executes unchanged on `FerroUI.SkiaSharp 4.159.0-ferroui.1` (`PASS`).

## Cranpose Skia `ICustomDrawOperation` benchmarks

Identical C# Avalonia application executed head-to-head on **Xvfb 1280×820×24 (120 rendered frames)** comparing **Original Avalonia 12.2.1 + Official `SkiaSharp 3.119.4`** vs **`FerroUI.Avalonia 12.2.1-ferroui.1` + `FerroUI.SkiaSharp 3.119.4-ferroui.1`** (0 `libSkiaSharp.so` in output):

| Scene | Metric | Original Avalonia + Official `SkiaSharp` | `FerroUI.Avalonia` + `FerroUI.SkiaSharp` (Ring v2) | Improvement |
| --- | --- | ---: | ---: | --- |
| **Cranpose Skia Gauntlet** | Sustained FPS | `38.51 FPS` | **`52.89 FPS`** | **1.37× faster (+37.3%)** |
| | Mean / P95 frame time | `25.97 / 46.84 ms` | **`18.91 / 23.25 ms`** | **-27.2% mean, 2.01× P95** |
| | Time to first frame (TTFF) | `450.86 ms` | **`208.92 ms`** | **2.16× faster** |
| **Cranpose Skia Patchwork** | Sustained FPS | `29.06 FPS` | **`39.81 FPS`** | **1.37× faster (+37.0%)** |
| | Mean / P95 frame time | `34.41 / 44.68 ms` | **`25.12 / 29.68 ms`** | **-27.0% mean, -33.6% P95** |
| | Time to first frame (TTFF) | `440.59 ms` | **`212.85 ms`** | **2.07× faster** |

## SkiaSharp v3 & v4 head-to-head micro & recording benchmarks (19 / 19 wins)

Measured uncontended on `.NET 11` Release (`release-unwind` native, `512×512 RGBA8888` surfaces and `SKPictureRecorder`):

### Core draw & recording workloads vs Official `SkiaSharp 3.119.4`

| Workload | Official `SkiaSharp 3.119.4` Mean / P50 | `FerroUI.SkiaSharp` (Ring v2 + C ABI v3) Mean / P50 | Speedup | Parity |
| --- | ---: | ---: | ---: | --- |
| `DrawRect_10k` | 10,253.1 / 10,093.7 µs | **6,789.4 / 6,708.6 µs** | **1.51×** | Bit-identical (`0x755FF96B7A2BA879`) |
| `DrawRoundRect_5k` | 21,178.9 / 21,016.5 µs | **13,243.7 / 12,906.4 µs** | **1.60×** | Skia AA verified |
| `DrawCircle_10k` | 35,772.8 / 35,083.5 µs | **22,552.0 / 22,383.5 µs** | **1.59×** | Skia AA verified |
| `SparklineWall_60x120` | 11,799.9 / 11,612.3 µs | **9,565.1 / 9,304.4 µs** | **1.23×** | Skia AA verified |
| `TransformStack_5k` | 12,938.4 / 12,772.0 µs | **8,332.3 / 8,198.9 µs** | **1.55×** | Bit-identical (`0xCA4C8A1D2366CE43`) |
| `PaintMutate_DrawLine_20k` | 66,599.2 / 65,990.4 µs | **42,847.9 / 42,548.9 µs** | **1.55×** | Bit-identical (`0x8181FA94E8964EA5`) |
| `Record_DrawRect_20k` | 2,425.3 / 2,323.1 µs | **2,336.7 / 2,297.8 µs** | **1.04×** | Recorded `SKPicture` |
| `Record_TransformStack_10k` | 7,435.7 / 6,802.1 µs | **3,873.3 / 3,909.3 µs** | **1.92×** | Recorded `SKPicture` |
| `Record_SparklineWall_60x120` | 395.3 / 391.9 µs | **198.1 / 192.1 µs** | **2.00×** | Recorded `SKPicture` |

Across the draw benchmark suite, `FerroSkiaRing v2` batches **5,154,740 operations into 540 flushes (~9,546 ops/flush)**, and batched `DrawRect_10k` (`6,789.4 µs`) even outperforms direct zero-wrapper C ABI (`7,259.9 µs`).

### Ring v2 & SkiaSharp v4 workloads vs Official `SkiaSharp 4.159.0`

| Workload (`SkiaSharp v4.159.0.0`) | Official `SkiaSharp 4.159.0` Mean / P50 | `FerroUI.SkiaSharp 4.159.0-ferroui.1` Mean / P50 | Speedup | Parity |
| --- | ---: | ---: | ---: | --- |
| `CurvedPaths_Cubic_500` | 11,207.9 / 10,980.2 µs | **6,303.0 / 6,273.2 µs** | **1.78×** | Bit-identical (`0x4CCF609485EF0B72`) |
| `Record_CurvedPaths_Cubic_1k` | 688.5 / 649.8 µs | **281.7 / 269.3 µs** | **2.44×** | Recorded `SKPicture` |
| `DrawImage_InlinePaint_5k` | 20,327.3 / 20,115.9 µs | **8,143.0 / 7,972.7 µs** | **2.50×** | Bit-identical (`0x2F0CB778B7731A6C`) |
| `SaveLayer_InlinePaint_1k` | 7,240.8 / 7,069.6 µs | **4,108.9 / 3,865.5 µs** | **1.76×** | Bit-identical (`0xB1804A7B7530A0DE`) |
| `Record_TextDraw_Ascii_5k` | 10,541.1 / 10,184.6 µs | **5,044.1 / 4,562.8 µs** | **2.09×** | Recorded `SKPicture` |
| `TransformStack_Scale_5k` | 7,495.4 / 7,290.6 µs | **4,347.6 / 4,307.6 µs** | **1.72×** | Bit-identical (`0xC35860A1C8BF3935`) |
| `Record_TransformScale_10k` | 3,739.2 / 3,686.9 µs | **3,576.1 / 3,506.9 µs** | **1.05×** | Recorded `SKPicture` |
| `V4_Record_PathBuilder_60x120` | 246.3 / 236.7 µs | **219.3 / 206.5 µs** | **1.12×** | Recorded `SKPicture` |

## Test suites & CI validation gates

- **Managed runtime suites:** `FerroUI.SkiaSharp.Tests` (**17/17 PASS**, covering v3, v4, Graphite, SkSL, `SKMesh*`, `SKCodec`, `SKWebpEncoder`, `SKDocument`, `SKSvgCanvas`, `SKNWayCanvas`), `FerroUI.Avalonia.Tests` (**22/22 PASS**), and `ControlCatalog` (**23/23 PASS**).
- **Zero-build consumer integration suite:** **7/7 PASS** outside the repository with isolated `NUGET_PACKAGES` caches (Desktop, Single-RID, `runtime.json`, Slim Zero-Skia Headless, Slim Zero-Skia Vello, Standalone SkiaSharp, Upstream Conflict + `FerroUIPruneStandaloneSkiaNative` + `FerroUINativeRids`).
- **Source-linked upstream Avalonia 12.2.1 tests:** Linked directly from the pinned `third_party/Avalonia` (`12.2.1`) submodule to validate runtime semantics against upstream expectations.
- **Native packaging & release tests:** `scripts/test_native_packaging.py` (5/5 — 11-RID dry-run matrix, ELF/PE/Mach-O arch rejection, 47-package 11-RID assembly, `runtime.json`, Android/iOS/Browser targets) and `scripts/release/test_nuget_packages.py`.
- **FerroUI repository gates:** `cargo clippy -D warnings` (0 warnings across all native flavors), `0 B` diff in `src/FerroUI.CApi/`, `0` forbidden upstream identifiers in Rust workspace sources, and all FerroUI CI convention gates green.

## Full engineering report

For the complete multi-round validation history, test matrices, and raw benchmark outputs, see [`docs/avalonia-shim-report.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/avalonia-shim-report.md) in the FerroUI repository.
