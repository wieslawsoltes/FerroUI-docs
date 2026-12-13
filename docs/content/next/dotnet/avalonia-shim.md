---
title: "Avalonia 12.2.1 shim, backends & crates"
description: "Complete guide to FerroUI.Avalonia: 29 compatible assemblies, all 12 windowing and 13 rendering backends, access to all 184 FerroUI crates, themes, headless testing, and custom drawing."
---

`FerroUI.Avalonia` implements **100.00% API and binary compatibility** with Avalonia `12.2.1` across **29 strong-named assemblies**, while exposing FerroUI's full set of windowing backends, rendering backends, native themes, and Rust workspace crates directly to `.NET 11` code.

## Covered Avalonia 12.2.1 assembly surface

All 29 assemblies are verified with `FerroUI.Avalonia.ApiCompat` against official Avalonia `12.2.1` packages at **0 missing types, 0 missing members, and 0 signature mismatches**:

| NuGet package | Included strong-named assemblies |
| --- | --- |
| `FerroUI.Avalonia` | `FerroUI.Avalonia.Interop`, `Avalonia`, `Avalonia.Base`, `Avalonia.Controls`, `Avalonia.DesignerSupport`, `Avalonia.Dialogs`, `Avalonia.Markup`, `Avalonia.Markup.Xaml`, `Avalonia.Metal`, `Avalonia.MicroCom`, `Avalonia.OpenGL`, `Avalonia.Remote.Protocol`, `Avalonia.Vulkan` + Roslyn source generator `FerroUI.Avalonia.Generators` |
| `FerroUI.Avalonia.Desktop` | `Avalonia.Desktop`, `Avalonia.Skia`, `Avalonia.HarfBuzz`, `Avalonia.X11`, `Avalonia.Wayland`, `Avalonia.FreeDesktop`, `Avalonia.FreeDesktop.AtSpi`, `Avalonia.Win32`, `Avalonia.Win32.Automation`, `Avalonia.Native`, `Avalonia.LinuxFramebuffer`, `Avalonia.Browser` |
| `FerroUI.Avalonia.Headless` | `Avalonia.Headless` |
| `FerroUI.Avalonia.Themes.Fluent` | `Avalonia.Themes.Fluent` |
| `FerroUI.Avalonia.Themes.Simple` | `Avalonia.Themes.Simple` |
| `FerroUI.Avalonia.Themes.Extras` | `Avalonia.Themes.Extras` (WinUI 3, Material 3 Expressive, macOS 26 themes) |
| `FerroUI.Avalonia.Fonts.Inter` | `Avalonia.Fonts.Inter` |
| `FerroUI.Avalonia.Controls.ColorPicker` | `Avalonia.Controls.ColorPicker` |
| `FerroUI.Avalonia.Backends` | `Avalonia.Backends` (FerroUI backend selector extensions) |
| `FerroUI.Avalonia.Crates` | `Avalonia.Crates` (complete 184-crate FerroUI API bridge) |

## Selecting FerroUI windowing & rendering backends (`FerroUI.Avalonia.Backends`)

Reference `FerroUI.Avalonia.Backends` to select any of FerroUI's **12 windowing backends** and **13 rendering backends** directly on `AppBuilder` (or fall back to automatic detection via `UsePlatformDetect()`):

```csharp
using Avalonia;
using FerroUI.Avalonia.Backends;

AppBuilder.Configure<App>()
    .UseFerroWindowing(FerroWindowingBackend.Auto) // Auto, X11, Wayland, LinuxFramebuffer, Win32, MacOSNative, Android, iOS, Browser, Headless, HeadlessVnc, Hosted
    .UseFerroRendering(FerroRenderingBackend.SkiaGpu) // Auto, SkiaGpu, SkiaCpu, SkiaGraphiteMetal, SkiaGraphiteVulkan, VelloGpu, VelloHybrid, VelloCpu, ProGpu, ProGpuRust, Direct2D, Quartz, HeadlessNull
    .StartWithClassicDesktopLifetime(args);
```

### Supported backends

- **12 windowing backends:** `Auto`, `X11`, `Wayland`, `LinuxFramebuffer` (fbdev/DRM), `Win32`, `MacOSNative` (AppKit), `Android`, `iOS` (UIKit), `Browser` (WebAssembly/Emscripten), `Headless`, `HeadlessVnc`, and `Hosted` (embedded native host views).
- **13 rendering backends:** `Auto`, `SkiaGpu` (Ganesh GL/Vulkan/ANGLE/WebGL), `SkiaCpu`, `SkiaGraphiteMetal`, `SkiaGraphiteVulkan`, `VelloGpu`, `VelloHybrid`, `VelloCpu`, `ProGpu`, `ProGpuRust`, `Direct2D`, `Quartz`, and `HeadlessNull`.

You can also query the active native library's compiled capability bitmask at run time via `FerroNative.Capabilities` — useful when pairing with slim zero-Skia native packages (`Vello`, `Headless`, `Direct2D`, `Quartz`, `ProGpu`).

## Accessing all 184 FerroUI crates (`FerroUI.Avalonia.Crates`)

`FerroUI.Avalonia.Crates` exposes FerroUI's entire Rust crate ecosystem (**184 crates, 11,391 public types, 29,969 public functions**) directly from `.NET 11` through the shared-memory C ABI catalog — including controls and services beyond upstream Avalonia, such as:

- WinUI 3 controls (`NavigationView`, `NumberBox`, `InfoBar`, `TeachingTip`, `ItemsView`, `FlipView`, `InkCanvas`)
- `TreeDataGrid`, `ItemsRepeater`, `FerroRibbon`, `FerroBoard` on-screen keyboard, `FerroEdit` + TextMate code editor, `Dock`, `Charts`, `LiveCharts2`, `Markdown`, `PDF`, `WebView2`, `Viewport3D`, `DevTools` / CDP / MCP inspection
- Native themes (`WinUI 3`, `Material 3 Expressive`, `macOS 26`, `Fluent`, `Simple`) via `FerroUI.Avalonia.Themes.Extras`

## Headless testing & zero-copy framebuffer capture (`FerroUI.Avalonia.Headless`)

`FerroUI.Avalonia.Headless` drives windows without a display server using simulated pointer/keyboard input and zero-copy shared-memory RGBA framebuffer capture:

```csharp
using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;

AppBuilder.Configure<Application>()
    .UseHeadless(new AvaloniaHeadlessPlatformOptions { UseHeadlessDrawing = false })
    .SetupWithoutStarting();

var window = new Window
{
    Width = 400,
    Height = 240,
    Content = new Button { Content = "Run" }
};
window.Show();

using var frame = window.CaptureRenderedFrame();
```

For fast CI pipelines that do not need Skia, pair `FerroUI.Avalonia.Headless` with the slim zero-Skia `FerroUI.Avalonia.Native.Headless.<rid>` package (-39% package size; pure-Rust Vello CPU + PNG capture).

## High-performance custom drawing (`ICustomDrawOperation` + `ISkiaSharpApiLeaseFeature`)

Because `libferroui_avalonia` embeds `ferroui-skia-capi` against FerroUI's single Skia runtime, Avalonia `ICustomDrawOperation` custom controls lease the **live native `skia_safe::Canvas`** directly via `ISkiaSharpApiLeaseFeature` with **0 allocations per frame**:

```csharp
using Avalonia;
using Avalonia.Media;
using Avalonia.Platform;
using Avalonia.Rendering.SceneGraph;
using Avalonia.Skia;
using SkiaSharp;

public sealed class SparklineDrawOp(Rect bounds) : ICustomDrawOperation
{
    public Rect Bounds => bounds;
    public void Dispose() { }
    public bool Equals(ICustomDrawOperation? other) => ReferenceEquals(this, other);
    public bool HitTest(Point p) => bounds.Contains(p);

    public void Render(ImmediateDrawingContext context)
    {
        var leaseFeature = context.TryGetFeature<ISkiaSharpApiLeaseFeature>();
        if (leaseFeature is null) return;

        using var lease = leaseFeature.Lease();
        var canvas = lease.SkCanvas;
        using var paint = new SKPaint { Color = SKColors.DodgerBlue, StrokeWidth = 2, IsAntialias = true };
        canvas.DrawLine(0, (float)bounds.Height, (float)bounds.Width, 0, paint);
    }
}
```

All draw calls issued on `lease.SkCanvas` flow through `FerroSkiaRing v2` and flush directly into FerroUI's active frame without copying pixels between Skia instances.

## Validating with Avalonia ControlCatalog

The repository includes the full ControlCatalog validation harness (`bindings/avalonia/samples/ControlCatalog` and `bindings/avalonia/tests/FerroUI.Avalonia.Tests`), exercising XAML loading, layout, data binding, styling, resources, themes, controls, ColorPicker, custom drawing, and headless rendering across 23/23 catalog pages and 22/22 runtime tests.

## Related guides

- [SkiaSharp v3/v4 & Skia Graphite shim]({{BASE}}/dotnet/skiasharp-shim/)
- [NuGet packages & multi-platform native packaging]({{BASE}}/dotnet/packages-and-native/)
- [Benchmarks, compatibility & verification]({{BASE}}/dotnet/benchmarks-and-verification/)
