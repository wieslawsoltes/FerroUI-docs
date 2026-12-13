---
title: "NuGet packages & multi-platform native packaging"
description: "Complete guide to the 91 FerroUI.Avalonia.* and FerroUI.SkiaSharp.* NuGet packages, 11-RID native matrix, runtime.json selection, slim zero-Skia flavors, NativeAOT, and release automation."
---

`FerroUI.Avalonia.*` and `FerroUI.SkiaSharp.*` ship prebuilt native C ABI libraries as **granular NuGet dependency packages** across all **11 supported platforms** plus **5 slim zero-Skia native flavors**, so `.NET 11` applications never require Rust, Cargo, C++, or platform SDKs to build, run, or publish.

The single source of truth for versions, platform RIDs, Rust targets, Cargo feature profiles, and binary architecture checks is [`bindings/native-platforms.json`](https://github.com/wieslawsoltes/FerroUI/blob/main/bindings/native-platforms.json).

## 11-platform native matrix

| RID | OS Group | NuGet TFM | Rust target | Native artifact & MSBuild wiring | Available slim flavors (`FerroUI.Avalonia.Native.*`) |
| --- | --- | --- | --- | --- | --- |
| `linux-x64` | Linux | `net11.0` | `x86_64-unknown-linux-gnu` | `runtimes/linux-x64/native/libferroui_*.so` | `vello`, `headless`, `progpu` |
| `linux-arm64` | Linux | `net11.0` | `aarch64-unknown-linux-gnu` | `runtimes/linux-arm64/native/libferroui_*.so` | `vello`, `headless`, `progpu` |
| `win-x64` | Windows | `net11.0-windows7.0` | `x86_64-pc-windows-msvc` | `runtimes/win-x64/native/ferroui_*.dll` | `direct2d`, `vello`, `headless`, `progpu` |
| `win-arm64` | Windows | `net11.0-windows7.0` | `aarch64-pc-windows-msvc` | `runtimes/win-arm64/native/ferroui_*.dll` | `direct2d`, `vello`, `headless`, `progpu` |
| `osx-arm64` | macOS | `net11.0-macos12.0` | `aarch64-apple-darwin` | `runtimes/osx-arm64/native/libferroui_*.dylib` | `quartz`, `vello`, `headless`, `progpu` |
| `osx-x64` | macOS | `net11.0-macos12.0` | `x86_64-apple-darwin` | `runtimes/osx-x64/native/libferroui_*.dylib` | `quartz`, `vello`, `headless`, `progpu` |
| `android-arm64` | Android | `net11.0-android26.0` | `aarch64-linux-android` | `libferroui_*.so` + `<AndroidNativeLibrary>` (`arm64-v8a`) | `vello`, `progpu` |
| `android-x64` | Android | `net11.0-android26.0` | `x86_64-linux-android` | `libferroui_*.so` + `<AndroidNativeLibrary>` (`x86_64`) | `vello`, `progpu` |
| `ios-arm64` | iOS | `net11.0-ios15.0` | `aarch64-apple-ios` | `libferroui_*.a` + `<NativeReference>` (Apple frameworks) | `quartz`, `progpu` |
| `iossimulator-arm64` | iOS | `net11.0-ios15.0` | `aarch64-apple-ios-sim` | `libferroui_*.a` + `<NativeReference>` (Apple frameworks) | `quartz`, `progpu` |
| `browser-wasm` | Browser | `net11.0-browser1.0` | `wasm32-unknown-emscripten` | `libferroui_*.a` + `<NativeFileReference>` | `vello` |

## Package tiers (91 packages total)

| Tier | Packages | Role |
| --- | --- | --- |
| **Managed Avalonia shims (14)** | `FerroUI.Avalonia` (zero native deps), `.Desktop`, `.Headless`, `.Themes.{Fluent,Simple,Extras}`, `.Fonts.Inter`, `.Controls.ColorPicker`, `.Backends`, `.Crates`, `.LinuxFramebuffer`, `.Android`, `.iOS`, `.Browser` | Strong-named bait-and-switch `.NET 11` assemblies (`12.2.1-ferroui.*`). |
| **Managed SkiaSharp shims (1, dual-track)** | `FerroUI.SkiaSharp` (`3.119.4-ferroui.*` and `4.159.0-ferroui.*`) | Dual v3 & v4 + Graphite strong-named drop-in (`SkiaSharp.dll`), sharing `FerroUI.SkiaSharp.Native.*` C ABI v3. |
| **Native umbrellas & OS groups (18)** | `FerroUI.{Avalonia,SkiaSharp}.Native`, `.Native.Desktop`, `.Native.Runtime` (`runtime.json`), `.Native.{Linux,Windows,macOS,Android,iOS,Browser}` | TFM-aware umbrellas, desktop-only bundles, OS-family bundles, and RID-graph selectors. |
| **Granular per-RID leaves (22)** | `FerroUI.Avalonia.Native.<rid>` (11), `FerroUI.SkiaSharp.Native.<rid>` (11) | Single-platform native binary packages for minimal download footprint. |
| **Slim zero-Skia flavors (36)** | `FerroUI.Avalonia.Native.{Vello,Headless,Direct2D,Quartz,ProGpu}` + per-RID leaf packages | Smaller zero-Skia runtimes (up to **-39%** `.nupkg` size for `Headless` and **-29%** for `Vello`). |

## Consumer installation patterns

### 1. Zero-config desktop app (default)

```xml
<ItemGroup>
  <PackageReference Include="FerroUI.Avalonia.Desktop" Version="12.2.1-ferroui.1" />
  <PackageReference Include="FerroUI.Avalonia.Themes.Fluent" Version="12.2.1-ferroui.1" />
</ItemGroup>
```

### 2. Granular single-RID dependency (minimal download)

`FerroUI.Avalonia` has zero native dependencies, so you can target one exact RID:

```xml
<ItemGroup>
  <PackageReference Include="FerroUI.Avalonia" Version="12.2.1-ferroui.1" />
  <PackageReference Include="FerroUI.Avalonia.Native.linux-x64" Version="12.2.1-ferroui.1" />
</ItemGroup>
```

### 3. Pure NuGet `runtime.json` RID-scoped restore & publish

Downloads only the native `.nupkg` matching `-r <rid>` at restore/publish time:

```xml
<ItemGroup>
  <PackageReference Include="FerroUI.Avalonia" Version="12.2.1-ferroui.1" />
  <PackageReference Include="FerroUI.Avalonia.Native.Runtime" Version="12.2.1-ferroui.1" />
</ItemGroup>
```

### 4. Slim zero-Skia flavors (Vello, Headless CI, Direct2D, Quartz, ProGPU)

Run headless tests or Vello desktop apps without linking Skia:

```xml
<!-- Zero-Skia Headless CI (-39% package size, pure-Rust Vello CPU) -->
<ItemGroup>
  <PackageReference Include="FerroUI.Avalonia.Headless" Version="12.2.1-ferroui.1" />
  <PackageReference Include="FerroUI.Avalonia.Native" Version="12.2.1-ferroui.1" ExcludeAssets="all" />
  <PackageReference Include="FerroUI.Avalonia.Native.Headless.linux-x64" Version="12.2.1-ferroui.1" />
</ItemGroup>
```

### 5. Mobile & Browser workloads

- **Android (`net11.0-android26.0`):** `<PackageReference Include="FerroUI.Avalonia.Android" Version="12.2.1-ferroui.1" />`
- **iOS (`net11.0-ios15.0`):** `<PackageReference Include="FerroUI.Avalonia.iOS" Version="12.2.1-ferroui.1" />`
- **Browser (`net11.0-browser1.0`):** `<PackageReference Include="FerroUI.Avalonia.Browser" Version="12.2.1-ferroui.1" />`
- **Linux Framebuffer (`net11.0`):** `<PackageReference Include="FerroUI.Avalonia.LinuxFramebuffer" Version="12.2.1-ferroui.1" />`

## MSBuild deployment controls & NativeAOT

| MSBuild property | Behavior |
| --- | --- |
| `<FerroUINativeRids>linux-x64;osx-arm64</FerroUINativeRids>` | Prunes non-matching portable RID native binaries from build/publish outputs. |
| `<FerroUIPruneStandaloneSkiaNative>true</FerroUIPruneStandaloneSkiaNative>` | Removes standalone `libferroui_skia_capi` from outputs when `libferroui_avalonia` is present so both Avalonia and `SkiaSharp` share one native binary. |
| `<PublishAot>true</PublishAot>` | When a static `.a`/`.lib` archive is present, `buildTransitive/*.targets` automatically wires `<DirectPInvoke>` + `<NativeLibrary>`, and both loaders probe `NativeLibrary.GetMainProgramHandle()` (`__Internal`) first. |

## Measured native payload sizes (`linux-x64`, `release-unwind`)

| Package | Flavor | Stripped `.so` | Compressed `.nupkg` | Delta vs `full` |
| --- | --- | ---: | ---: | --- |
| `FerroUI.Avalonia.Native.linux-x64` | `full` (`all-linux`, Skia + Vello + 5 themes + unified Skia C ABI) | `92.66 MB` | **`31 MB`** | Baseline |
| `FerroUI.Avalonia.Native.Vello.linux-x64` | `vello` (zero Skia, X11/Wayland/LinuxFB + Vello) | `64.05 MB` | **`22 MB`** | **-29% `.nupkg`** |
| `FerroUI.Avalonia.Native.Headless.linux-x64` | `headless` (zero Skia, Vello CPU + PNG) | `55.56 MB` | **`19 MB`** | **-39% `.nupkg`** |
| `FerroUI.SkiaSharp.Native.linux-x64` | `full` (`ferroui-skia-capi` standalone) | `3.97 MB` | **`1.8 MB`** | vs ~11 MB upstream `libSkiaSharp.so` |

## Building locally & releasing to NuGet.org

### Local build, verify, and dry-run pack

```sh
# 1. Build and verify host native binaries (including prebuilt skia-bindings feature checks)
python3 scripts/native_build.py build \
  --rid linux-x64 --crate both --flavor full,vello,headless \
  --profile release-unwind --check-skia-features --out ./stage
python3 scripts/native_build.py verify --stage ./stage --require-rids linux-x64

# 2. Assemble granular native, meta, runtime.json, and managed bait-and-switch NuGets (v3 & v4)
python3 scripts/pack_nuget_suite.py \
  --native-stage ./stage --out ./nupkgs --config Release --require-rids linux-x64

# 3. Verify SHA-256 checksums and bottom-up (id, version) topological push order
python3 scripts/push_nuget_suite.py --dir ./nupkgs --dry-run
```

### Automated multi-platform release workflow

`.github/workflows/avalonia-nuget.yml` handles end-to-end releases across all 11 platforms with zero pull-request CI cost:

1. **Bump & verify versions:** `scripts/release/set-nuget-version.sh --suffix ferroui.2` updates `bindings/native-platforms.json`, `bindings/avalonia/Directory.Build.props`, and `bindings/skia/Directory.Build.props`, then `python3 scripts/release/nuget_packages.py check` and `scripts/release/readme-nuget-table.sh --check` confirm alignment.
2. **Trigger release:** Push tag `avalonia-v<avalonia_package_version>` (or manually dispatch `.github/workflows/avalonia-nuget.yml`).
3. **Preflight -> 11-RID matrix -> Pack & Test -> Zero-Rust Smoke -> Publish:**
   - `verify` checks tag alignment, metadata, README table, and `scripts/test_native_packaging.py`.
   - `native-desktop` (6 runners) and `native-mobile-browser` (5 targets) build and verify every RID and slim flavor.
   - `pack-nuget` assembles the full NuGet suite (including dual `FerroUI.SkiaSharp` v3 & v4), runs `FerroUI.SkiaSharp.Tests` and `FerroUI.Avalonia.Tests`, verifies `0` upstream `libSkiaSharp` leakage, and bundles `ferroui-avalonia-nuget-<version>.tar.gz` + `.sha256`.
   - `smoke-test-nuget` restores, runs, and publishes both Avalonia + SkiaSharp v3 and standalone SkiaSharp v4 + Graphite apps on clean runners (`linux-x64`, `linux-arm64`, `win-x64`, `osx-arm64`) with **no Rust toolchain installed**.
   - `publish-nuget` (gated by the `nuget` GitHub environment + `NUGET_API_KEY`) pushes all packages in strict bottom-up `(id, version)` DAG order with `--skip-duplicate` and retry handling, then creates or updates GitHub Release `avalonia-v<version>` with the release archive, checksums, and manifest.

## Related guides

- [Overview & quickstart]({{BASE}}/dotnet/overview/)
- [Benchmarks, compatibility & verification]({{BASE}}/dotnet/benchmarks-and-verification/)
- Repository guides: [`docs/avalonia-native-packaging.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/avalonia-native-packaging.md) and [`docs/release.md`](https://github.com/wieslawsoltes/FerroUI/blob/main/docs/release.md).
