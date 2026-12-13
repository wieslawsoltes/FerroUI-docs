---
title: "Using FerroUI from other languages"
description: "Generated bindings for C++, Go, Dart (and Flutter), C#, Osprey, Python, Swift, and Zig, the fastest path for each kind of work, calling the C ABI, and controls written in your language."
---

Every language with a C foreign function interface can use FerroUI through the [C ABI]({{BASE}}/interop/c-abi/). Bindings are generated from one language-neutral API model, so each language is a backend of the same facts, and an application can generate a binding of only the classes it uses.

## Generated bindings

The repository has generated bindings under `bindings/`:

| Language | Binding | Sample |
| --- | --- | --- |
| C++ | A header-only library with RAII handles and typed accessors (`bindings/cpp`) | `samples/CApi/cpp` |
| Go | A cgo package with the UI thread locked (`bindings/go`) | `samples/CApi/go` |
| Dart & Flutter | Extension types over `dart:ffi`, plus `FerroHost` and `HostView` for Flutter (`bindings/dart`) | `samples/CApi/dart` and `samples/CApi/flutter` |
| C# | Zero-boxing `readonly struct` wrappers, `[AggressiveInlining]` fluent extensions, `FerroSignalTable`, `FerroFrameBuffer`, `FerroDispatcher`, `FerroHost`/`FerroView`, and MSBuild R2R/NativeAOT presets (`bindings/csharp`) | `samples/CApi/csharp` (`hello_world`, `hosted_sample`, `call_overhead`, `binding_test`) |
| Osprey | Pipe-chained objects and declarative view frames (`bindings/osprey`) | `samples/CApi/osprey-bindings` and `samples/CApi/osprey` |
| Python | `ctypes` bindings with `load_markup` and `find` (`bindings/python`, new since 0.6.0) | `samples/CApi/python` |
| Swift | Structs and protocols over `dlopen` with `loadMarkup` and `find` (`bindings/swift`, new since 0.6.0) | `samples/CApi/swift` |
| Zig | Compile-time checked class hierarchy, properties, events, and `loadMarkup` (`bindings/zig`, new since 0.6.0) | `samples/CApi/zig` |

The API model (`bindings/model/ferroui-api.json`) is built from the framework's metadata by `scripts/generate_api_model.py`, and each backend writes the full binding and the selection of each application from its manifest (`ferroui.json`: the classes it uses). CI checks that the bindings are generated again whenever a control, property, event, or the ABI changes. Start from a generated binding when your language has one; it passes constant IDs and takes the fastest path for each operation.

## The fastest path

Frames for structure, shared memory for values that change, direct calls for the rest:

| You want to | Use |
| --- | --- |
| Build a view or change its structure | A frame committed once per update (`ferro_frame_commit_bytes`, or the scalar frame writers) |
| Skip a subtree that did not change | A memo element with a version |
| Change a value of a view often | A signal slot bound to the property: a store and a dirty bit |
| Produce values on a worker thread | A store of a numeric signal slot from that thread |
| Read what the user changed | A watched signal slot, read when its version moved |
| Handle events | One dispatcher with tags (`ferro_subscribe_dispatch`), or one function with tokens |
| Set up, or write a value once | Direct calls and setters |

A signal read is always cheaper than a getter: a load against a call.

## Calling the ABI

Declare the functions with plain scalar signatures: `int64_t`, `uint64_t` handles, `double`, `bool`, and a pointer and length for text. Nothing crosses as a struct by value or as varargs.

| Language | How to call |
| --- | --- |
| C, C++, Zig | Include `ferroui.h` and link the library |
| C#, F# | `[LibraryImport]` with blittable signatures, zero-boxing `FerroObject` implicit conversions, callback-safe `[SuppressGCTransition]` on leaf reads, and UTF-16 via `ferro_set_str16` |
| Java, Kotlin | The foreign function API: downcall handles kept in `static final` fields |
| Swift | Import the header through a module map or a bridging header |
| Dart | `@Native` declarations, `isLeaf: true` on leaf calls |
| Go | cgo, with `runtime.LockOSThread()` in the package that runs the UI |
| Python | `cffi` in API mode for frequent calls; `ctypes` for setup |
| JavaScript in the browser | The WebAssembly exports of the library, text as UTF-16 |

Rules for every caller:

- Check `ferro_abi_version()` and `ferro_api_fingerprint()` once at start.
- Look each name up once and keep the integer, or use the model's constant IDs.
- Register the classes you use before `ferro_app_run`; a library built without the tables of types knows only those, and a static link keeps only them and the theme parts they need.
- Make UI calls on the thread that called `ferro_init` or `ferro_app_run` (the main thread on macOS); from other threads, post work with `ferro_post` or store numeric signal slots.
- Release what you created once the tree holds it; retain a handle you keep beyond a callback.
- Every call returns a status; read `ferro_last_error_code()` and `ferro_last_error()` after a failure.

## C# and .NET deployment guide (CoreCLR ReadyToRun and NativeAOT)

:::note[New since 0.6.0]
The generated C# bindings (`bindings/csharp/full/FerroUI.cs` and per-application selections) are engineered for both **Trimmed / Partial Composite ReadyToRun (CoreCLR)** and **NativeAOT**:

- **Zero boxing across tree and property calls:** every generated `readonly struct` wrapper implements `implicit operator FerroObject` and struct-level `As<T>()`, eliminating `IFerroObject` interface boxing (`480 KB -> 0 B` over 10k `AddChild`/`RemoveChild` ops).
- **Zero binding JIT fallbacks under Composite R2R:** `[AggressiveInlining]` fluent extension methods delegate to thin non-generic `Native` cores (with `[NoInlining]` on cold `Native.Fail` throw paths). Under standard per-assembly R2R, `48/49` (`98 %`) of `where T : struct, I...` extensions fell back to the JIT across assembly boundaries; Trimmed Composite R2R drops binding JIT compilations to **0**.
- **Callback-safe `[SuppressGCTransition]`:** applied only to provably callback-free leaf calls (`ferro_get_*_or`, `ferro_get_handle`, `ferro_retain`, `ferro_is_ui_thread`, metadata/error queries, and scalar signal/frame leaf writes — `2.5×` faster `retain+release`). Writes (`ferro_set_*`), `ferro_release` (which invokes `[UnmanagedCallersOnly] ReleaseHandler` when dropping the last handle of a subscribed control), `ferro_signals_apply`, and `ferro_frame_commit*` never suppress GC transitions because re-entering managed code without a transition aborts CoreCLR.
- **Direct C# fast paths:** `FerroSignalTable` reads/writes shared memory with `Volatile`/`Interlocked` (`8.3 ns` watched read vs `36.3 ns` getter; `22.5×–25.0×` faster than 100-element setter loops), `FerroFrameBuffer` encodes whole frames into a reusable managed byte buffer committed via one `ferro_frame_commit_bytes` call (`2.09×` faster than scalar writers; `3.75×` with memo reuse), and `FerroDispatcher` routes all events through a single `[UnmanagedCallersOnly]` trampoline with zero per-subscription `GCHandle`.
- **Manifest `abi` group gating:** `scripts/generate_csharp_bindings.py` emits `controls`, `signals`, and `frames` P/Invokes and managed helpers only when selected in `ferroui.json` (`scripts/capi/collect_manifest.py` detects C# usage automatically). A core-only manifest (`"abi": []`, as in `samples/CApi/csharp/hosted_sample`) omits all unused group symbols.

### Measured `.NET 10` deployment matrix (macOS arm64, headless `ferroui_capi`)

| Deployment mode | Build time | Publish size (`.tar.gz`) | Startup p50 / p90 | Peak RSS | Binding JITs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Self-contained CoreCLR JIT | 5.4 s | 83.2 MB (30.9 MB) | 127.2 / 345.6 ms | 43.0 MB | 107 |
| Per-assembly R2R (default) | 8.2 s | 83.4 MB (31.0 MB) | 58.0 / 72.6 ms | 44.6 MB | 48 (`98 %` generic fallbacks) |
| Untrimmed Composite R2R *(avoid)* | 33.0 s | 96.1 MB (`App.r2r.dll` 58.3 MB) | 47.4 / 52.8 ms | 102.7 MB | 0 |
| **Trimmed Composite R2R** (`FerroDeployMode=CoreClrCompositeR2R`) | **12.7 s** | **24.4 MB (9.4 MB)** | **41.2 / 47.7 ms** | **39.3 MB** | **0** |
| **NativeAOT (dynamic)** (`FerroDeployMode=NativeAot`) | **10.6 s** | **1.37 MB (0.64 MB)** + native lib | **15.1 / 17.8 ms** | **21.1 MB** | **0** |
| **NativeAOT (static `DirectPInvoke`)** | **12.9 s** | **23.7 MB (7.47 MB, single binary)** | **17.2 / 19.6 ms** | **24.1 MB** | **0** |

Choose **NativeAOT** for small, trim-clean, reflection-free apps (`15–18 ms` startup, `21–24 MB` RSS). Choose **Trimmed / Partial Composite R2R** for large dynamic, plugin, reflection, or Hot-Reload apps (`7.2×` faster p90 startup than JIT, `1.84×` faster publish than NativeAOT on 150+ control apps, full reflection compatibility, and `.NET 11` CoreCLR mobile hosting). Never enable `PublishReadyToRunComposite=true` without `PublishTrimmed=true`, and avoid blanket Crossgen2 `--optimize-space` (which regressed startup `2.2×` for `109 KB` saved).

### Opt-in MSBuild presets (`bindings/csharp/FerroUI.Bindings.targets`)

Import `bindings/csharp/FerroUI.Bindings.targets` in your `.csproj` (a no-op during normal `dotnet build`/`dotnet run`) and select the deployment mode at publish time:

```sh
# 1. Trimmed Composite ReadyToRun (CoreCLR, full reflection/dynamic compatibility)
dotnet publish -c Release -r osx-arm64 -p:FerroDeployMode=CoreClrCompositeR2R

# 2. Startup PGO (.mibc) and .NET 11+ Partial Composite ReadyToRun
scripts/capi/csharp_startup_mibc.sh \
  --app ./publish-jit/MyApp --ref-dir ./publish-jit --out ./startup.mibc
dotnet publish -c Release -r osx-arm64 \
  -p:FerroDeployMode=CoreClrCompositeR2R \
  -p:FerroStartupMibc=./startup.mibc \
  -p:FerroPartialReadyToRun=true \
  -p:FerroStripIlBodies=true

# 3. NativeAOT dynamic (loads libferroui_capi.{dylib,so,dll})
dotnet publish -c Release -r osx-arm64 -p:FerroDeployMode=NativeAot

# 4. NativeAOT single static executable (DirectPInvoke against libferroui_capi.a)
dotnet publish -c Release -r osx-arm64 \
  -p:FerroDeployMode=NativeAot \
  -p:FerroStaticNativeLibrary=/path/to/libferroui_capi.a
```

`FerroUI.Bindings.targets` automatically passes `-liconv` on macOS and `-ldl`, `-lpthread`, `-lm` on Linux when `FerroStaticNativeLibrary` is set; supply additional platform frameworks via `-p:FerroStaticLinkerArgs="..."`. For C# host-driven loops and `.NET` mobile CoreCLR hosting (`FerroHost` / `FerroView`), see [Host-driven loop, embedding, and markup]({{BASE}}/interop/embedding/#host-ferroui-in-c-and-net-coreclr-hosts). For drop-in binary-compatible Avalonia `12.2.1` and dual-track SkiaSharp v3/v4 + Graphite `.NET 11` NuGet shims (`FerroUI.Avalonia.*` and `FerroUI.SkiaSharp`), see [.NET 11 Avalonia & SkiaSharp shims]({{BASE}}/dotnet/overview/).
:::

## Controls written in your language

A control can be a class registered from your language on one of four bases: a control that draws and lays out itself, a panel, a decorator, or a content control. `ferro_class_register` returns its type ID; you set callbacks only for the members you override (create, measure, arrange, render, property changed, attached, detached, apply template, pointer, key), give each instance its data, and register its properties with `ferro_property_register`, with flags that make a change measure, arrange, or render again. The render callback draws with brushes, pens, rectangles, paths, and text into the retained GPU scene, and runs again only when the instance is invalidated. `samples/CApi/gauge.h` is a complete control in C.

## Ship a library for your application

A program can link the static library and keep only the classes it registers, ship a dynamic library built for one application that exports only what its manifest selects, or embed FerroUI views into an existing host window or Flutter app. See [C ABI custom controls, Osprey, and shipping]({{BASE}}/interop/custom-controls/) and [host-driven loop, embedding, and markup]({{BASE}}/interop/embedding/). The [languages guide](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi-languages.md) of the FerroUI repository has the details for each language, callbacks, the signal table, static linking, and a checklist, and the [bindings design](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/bindings-design.md) the rules generated bindings follow.
