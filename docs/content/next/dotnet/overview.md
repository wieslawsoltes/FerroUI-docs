---
title: ".NET 11 Avalonia & SkiaSharp shims"
description: "100% API- and binary-compatible .NET 11 drop-in NuGet shims for Avalonia 12.2.1 and SkiaSharp v3/v4 + Skia Graphite powered by FerroUI's shared-memory Rust C ABI."
---

:::note[New on main · ships via NuGet for .NET 11]
`FerroUI.Avalonia.*` and `FerroUI.SkiaSharp` bring FerroUI's native Rust windowing, rendering backends, themes, and unified Skia runtime directly to `.NET 11` applications as **100% API- and binary-compatible bait-and-switch NuGet packages**. Existing Avalonia `12.2.1` and SkiaSharp `3.119.4` / `4.159.0` applications — including precompiled third-party libraries — run on FerroUI without rewriting application code and without installing a Rust toolchain.
:::

## What the shim provides

| Capability | Details |
| --- | --- |
| **100% Avalonia 12.2.1 binary & API parity** | Strong-named `Avalonia.*` assemblies (`29` assemblies, `AssemblyVersion 12.2.1.0`, matching official OSS public key token `c8d484a7012f9a8b`) verified at **0 `ApiCompat` issues** across `lib/` and `ref/`. |
| **100% Dual-track SkiaSharp v3 & v4 + Graphite** | `FerroUI.SkiaSharp` ships both **`3.119.4-ferroui.*`** (`SkiaSharp v3.119.0.0`, `205/205` types, `3,149/3,149` members) and **`4.159.0-ferroui.*`** (`SkiaSharp v4.159.0.0`, `253/253` types, `3,657/3,657` members, full 20-type `SKGraphite*` API) with official public key token `0738eb9f132ed756`, **0 `ApiCompat` issues**, and **zero upstream `libSkiaSharp`**. |
| **All FerroUI backends & all 184 crates** | Direct `AppBuilder` access to all **12 windowing backends** and **13 rendering backends** (Skia, Vello, ProGPU, Quartz, Direct2D) via `FerroUI.Avalonia.Backends`, plus full access to all **184 FerroUI Rust crates** via `FerroUI.Avalonia.Crates`. |
| **Zero-build multi-platform NuGet dependencies** | Prebuilt native binaries for all **11 supported RIDs** (Linux, Windows, macOS x64/arm64, Android arm64/x64, iOS device/simulator, Browser WASM) plus **5 slim zero-Skia native flavors** (`Vello`, `Headless`, `Direct2D`, `Quartz`, `ProGpu`). |
| **Shared-memory C ABI performance** | Lock-free shared-memory command rings (`FerroSkiaRing v2`, 4-byte headers, zero-FFI `SkPaint` mutation, peephole transform fusion) beat official `SkiaSharp` on **19/19 benchmarks** (**1.37×** faster on Cranpose Skia Gauntlet & Patchwork, up to **2.50×** on draw/record workloads) and cut headless startup and layout overhead across Avalonia. |

## Quickstart: desktop Avalonia application (zero Rust required)

Replace upstream `Avalonia.*` references in a `.NET 11` project with `FerroUI.Avalonia.*`:

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net11.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="FerroUI.Avalonia.Desktop" Version="12.2.1-ferroui.1" />
    <PackageReference Include="FerroUI.Avalonia.Themes.Fluent" Version="12.2.1-ferroui.1" />
    <PackageReference Include="FerroUI.Avalonia.Fonts.Inter" Version="12.2.1-ferroui.1" />
  </ItemGroup>
</Project>
```

Standard Avalonia code compiles and runs unchanged:

```csharp
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Themes.Fluent;

public sealed class App : Application
{
    public override void Initialize() => Styles.Add(new FluentTheme());

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            desktop.MainWindow = new Window
            {
                Title = "Hello from FerroUI.Avalonia",
                Width = 640,
                Height = 400,
                Content = new TextBlock { Text = "Running on FerroUI's shared-memory Rust C ABI" }
            };
        }
        base.OnFrameworkInitializationCompleted();
    }
}

public static class Program
{
    public static void Main(string[] args) =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .WithInterFont()
            .StartWithClassicDesktopLifetime(args);
}
```

Restore and run with standard `.NET 11` tooling — no Rust compiler, Cargo, or C++ toolchain is needed:

```sh
dotnet run -c Release
dotnet publish -c Release -r linux-x64 --no-self-contained
```

## Quickstart: standalone SkiaSharp v3 or v4 + Graphite

Use `FerroUI.SkiaSharp` without Avalonia to run existing SkiaSharp `3.119.x` or `4.159.x` workloads on FerroUI's shared-memory Skia C ABI v3:

```xml
<ItemGroup>
  <!-- SkiaSharp v3 (3.119.0.0) with additive v4/Graphite APIs -->
  <PackageReference Include="FerroUI.SkiaSharp" Version="3.119.4-ferroui.1" />

  <!-- Or SkiaSharp v4 (4.159.0.0) with full Skia Graphite GPU API -->
  <!-- <PackageReference Include="FerroUI.SkiaSharp" Version="4.159.0-ferroui.1" /> -->
</ItemGroup>
```

```csharp
using SkiaSharp;

using var builder = new SKPathBuilder();
builder.MoveTo(16, 16).CubicTo(96, 16, 144, 240, 240, 240);
using var path = builder.Detach();

using var surface = SKSurface.Create(new SKImageInfo(256, 256));
surface.Canvas.Clear(SKColors.MidnightBlue);
using var paint = new SKPaint
{
    Color = SKColors.DeepSkyBlue,
    Style = SKPaintStyle.Stroke,
    StrokeWidth = 4,
    IsAntialias = true,
};
surface.Canvas.DrawPath(path, paint);

using var snapshot = surface.Snapshot();
using var webp = SKWebpEncoder.Encode(
    snapshot.PeekPixels(),
    new SKWebpEncoderOptions(SKWebpEncoderCompression.Lossless, 100));
```

## Choosing between generated C# bindings and the Avalonia shim

FerroUI offers two distinct `.NET` integration models:

| Need | Recommended integration |
| --- | --- |
| Migrate or accelerate an existing Avalonia / SkiaSharp codebase, reuse Avalonia control libraries, XAML, or `ICustomDrawOperation` | **`.NET 11` Avalonia & SkiaSharp shims** (`FerroUI.Avalonia.*`, `FerroUI.SkiaSharp`) — documented in this section. |
| Build a greenfield `.NET` / NativeAOT app or host view directly over `ferroui-capi` with minimal footprint (`1.37 MB` managed + native lib) | **[Generated C# C ABI bindings]({{BASE}}/interop/languages/#c-and-net-deployment-guide-coreclr-readytorun-and-nativeaot)** (`bindings/csharp/`, `FerroHost`, `FerroView`). |

## Guide map

- [Architecture & shared-memory C ABI]({{BASE}}/dotnet/architecture/) — bait-and-switch strong naming, `ferroui_avalonia` ABI v4, `ferroui_skia_capi` ABI v3, unified in-process Skia runtime, and `FerroSkiaRing v2`.
- [Avalonia 12.2.1 shim, backends & crates]({{BASE}}/dotnet/avalonia-shim/) — 29 compatible assemblies, `FerroUI.Avalonia.Backends`, `FerroUI.Avalonia.Crates`, themes, headless capture, and custom drawing.
- [SkiaSharp v3/v4 & Skia Graphite shim]({{BASE}}/dotnet/skiasharp-shim/) — dual-track v3/v4 support, all 20 `SKGraphite*` types, `SKPathBuilder`, `SKMesh*`, SkSL, WebP/PDF/SVG, and zero-copy Avalonia lease integration.
- [NuGet packages & multi-platform native packaging]({{BASE}}/dotnet/packages-and-native/) — complete package catalog, 11-RID matrix, `runtime.json` resolution, slim zero-Skia flavors, MSBuild pruning properties, NativeAOT, and release automation.
- [Benchmarks, compatibility & verification]({{BASE}}/dotnet/benchmarks-and-verification/) — Cranpose & Skia benchmark results, 100% `ApiCompat`, unmodified binary drop-in proofs, and upstream test suites.
