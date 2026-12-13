---
title: "The C ABI"
description: "Use FerroUI from C and any language with a C foreign function interface: ferroui-capi, handles, IDs, values, events, frames, and signals."
---

`ferroui-capi` is one stable C ABI over FerroUI that every language with a foreign function interface can call. It exports `extern "C"` functions over integer handles, and the generated header `ferroui.h` is the contract every binding is written against.

:::note[New since 0.6.0 · published from 0.7]
From 0.7, `ferroui-capi` is published on crates.io (with `include/ferroui.h` packaged inside) and shipped as prebuilt per-target archives on each GitHub release (`ferroui-capi-<version>-<target>.tar.gz` / `.zip`) containing the dynamic library (`libferroui.1.dylib`, `libferroui.so.1`, `ferroui_capi.dll`), full and by-use static libraries, C++ and Osprey bindings, CMake config (`FerroUIConfig.cmake`), and pkg-config files (`ferroui.pc`, `ferroui-static.pc`). Release CI verifies ABI backwards compatibility against `include/ferroui.h`.
:::

## Build or consume the library

From a prebuilt release archive with CMake:

```cmake
find_package(FerroUI 0.7 CONFIG REQUIRED) # pass CMAKE_PREFIX_PATH=<archive folder>
target_link_libraries(app PRIVATE FerroUI::ferroui)        # dynamic (all classes)
target_link_libraries(app PRIVATE FerroUI::ferroui_static) # static (all classes)
target_link_libraries(app PRIVATE FerroUI::ferroui_by_use) # static (by use)
```

Or with pkg-config (`PKG_CONFIG_PATH=<archive folder>/lib/pkgconfig`):

```sh
cc app.c $(pkg-config --cflags --libs ferroui)        # dynamic
cc app.c $(pkg-config --cflags --libs ferroui-static) # static
```

Or build directly from Rust / the repository:

```sh
cargo build -p ferroui-capi                                          # desktop platform (Skia, Fluent theme, type tables)
cargo build -p ferroui-capi --no-default-features --features desktop # by use: only the classes a program registers
cargo build -p ferroui-capi --features markup                        # adds ferro_markup_load / ferro_markup_find
```

The crate builds a dynamic library (`libferroui_capi.dylib`, `.so`, `ferroui_capi.dll`), a static library, and a Rust library. The header is `src/FerroUI.CApi/include/ferroui.h`, generated from the crate's sources by cbindgen and checked in CI. On Android, enable the `android` feature for hosted embedding.

## Hello, World! in C

```c
static int64_t content;
static int64_t clicks;

static int64_t on_click(int64_t token, FerroHandle sender, int64_t arg) {
    char text[64];
    clicks += 1;
    snprintf(text, sizeof text, "Clicked %lld times", (long long)clicks);
    ferro_set_str(sender, content, text, -1);
    return 0;
}

static int64_t on_start(int64_t token) {
    content = ferro_property_id("Content", -1);
    FerroHandle window = ferro_create(ferro_type_id("Window", -1));
    ferro_set_str(window, ferro_property_id("Title", -1), "Hello, World!", -1);
    FerroHandle panel = ferro_create(ferro_type_id("StackPanel", -1));
    FerroHandle button = ferro_create(ferro_type_id("Button", -1));
    ferro_set_str(button, content, "Click me", -1);
    ferro_subscribe(button, ferro_event_id("Click", -1), on_click, 0);
    ferro_add_child(panel, button);
    ferro_add_child(window, panel);
    ferro_show(window);
    ferro_release(button);
    ferro_release(panel);
    ferro_release(window);
    return 0;
}

int main(void) {
    return ferro_app_run(NULL, on_start, 0) == FERRO_OK ? 0 : 1;
}
```

Run it with `make -C samples/CApi run`.

## The rules

**Handles.** An object is a `FerroHandle`, a `uint64_t` with a slot index and a generation. A released or unknown handle is a checked error (`FERRO_BAD_HANDLE`), never a dangling pointer. Handles count references: `ferro_create` returns one reference, `ferro_retain` adds one, and `ferro_release` gives one back. The framework owns its tree, so a binding releases its handles once the tree is built.

**IDs.** `ferro_type_id`, `ferro_property_id`, and `ferro_event_id` look a class, a property name, or an event name up once. A property ID serves every class with a property of that name. Strings are UTF-8 with a length in bytes; a negative length means a NUL-terminated string. Generated bindings use the stable IDs of the API model instead of looking names up.

**Values.** One setter and one getter per kind of scalar cover every property: `ferro_set_str`, `ferro_set_f64`, `ferro_set_i64`, `ferro_set_bool`, `ferro_set_handle`, their getters, and `ferro_clear`. A value of the property's own type goes straight to its typed setter; other types take the conversions of markup (`"4,2"` for a thickness). Every write is checked: the thread, the handle, the property, read-only, the type, and validation. `ferro_add_child` places a child where its parent holds children.

**Errors.** Every function returns a `FerroStatus` (`FERRO_OK` is `0`, errors are negative), a positive ID or token, or a handle (`0` on failure). `ferro_last_error()` and `ferro_last_error_code()` report the last failure on the calling thread, and nothing unwinds across the boundary — even in builds configured with `panic = "abort"`, every write is validated up front.

**Threads and timers.** Objects belong to the UI thread — the thread that called `ferro_init` or `ferro_app_run`. Calls from another thread return `FERRO_WRONG_THREAD`; use `ferro_post` or `ferro_post_data` to queue work onto the UI thread, and `ferro_run_jobs` when driving the UI thread yourself. `ferro_timer_start(interval_ms, fn, token)` schedules a repeating UI-thread timer on `DispatcherTimer` (stopped by returning non-zero or calling `ferro_timer_stop`).

**Callbacks and event data.** Event handlers take either a plain integer token (`ferro_subscribe`) or a `void *` with a release callback (`ferro_subscribe_data`), so languages without C closures can dispatch through one function. Inside an event handler, read pointer and keyboard payloads with `ferro_event_x(relative_to)`, `ferro_event_y(relative_to)`, `ferro_event_button()`, and `ferro_event_key()`. Call `ferro_focus(handle)` to move keyboard focus to an input element.

## Frames for declarative bindings

For bindings written in an Elm-like or React-like style, the ABI has frames: the interface is described again on every update and the library reconciles it into the retained tree. `ferro_frame_begin`, `ferro_frame_open` and `ferro_frame_close`, the value writers (`ferro_frame_str`, `ferro_frame_str16`, `_f64`, `_i64`, `_bool`), and `ferro_frame_on` (an event bound to a message tag dispatched through `ferro_frame_dispatcher`) build a frame; `ferro_frame_commit` reconciles it. A commit writes only what changed. A language that writes memory fills a buffer in the model's byte layout and commits it with one call (`ferro_frame_commit_bytes`); `ferro_frame_memo` and `ferro_frame_reuse` skip subtrees whose version did not change.

## Signals shared through memory

Values that change often, such as a counter, slider value, or progress indicator, go through the shared-memory signal table (`ferro_signal_table`): allocate typed slots (`ferro_signal_new`), bind a slot to a property (`ferro_signal_bind`) or watch a property into a slot (`ferro_signal_watch`), update slots directly in memory, and flush dirty slots with `ferro_signals_apply`. Worker threads can write numeric signal slots without calling into the UI thread.

## Cost

Measured on Apple silicon (`cargo bench -p ferroui-capi --no-default-features --bench call_overhead` and `make -C samples/CApi bench-csharp`):

- **C / Rust:** A property write costs **34.8 ns** through the ABI against **28.5 ns** in Rust; reconciling a frame of 100 text blocks where one changes takes **3.18 µs**; reading a watched signal takes **0.6 ns** against **7.3 ns** through a getter call.
- **C# (.NET 8, macOS arm64):** Reading a watched shared-memory signal (`FerroSignalTable`) takes **8.3 ns** against **36.3 ns** for a direct property getter (**4.4× faster**); committing a 100-element frame in one `FerroFrameBuffer` byte buffer drops update time from **23.6 µs** (scalar writer) to **11.3 µs** (**2.09× faster**), and **6.3 µs** with memoized subtree reuse (**3.75× faster**). See [Using FerroUI from other languages]({{BASE}}/interop/languages/#c-and-net-deployment-guide-coreclr-readytorun-and-nativeaot) for `.NET 10` CoreCLR Composite ReadyToRun vs NativeAOT startup and memory measurements.

## Public APIs

- [`ferroui-capi`]({{BASE}}/api/ferroui-capi/) — extracted API reference of the C ABI crate.
- [Using FerroUI from other languages]({{BASE}}/interop/languages/) — generated bindings for eight languages and calling conventions.
- [C ABI custom controls, Osprey, and shipping]({{BASE}}/interop/custom-controls/) — writing custom controls in C, Osprey bindings, and minimal static or single-app libraries.
- [Host-driven loop, embedding, and markup]({{BASE}}/interop/embedding/) — embedding FerroUI inside host windows, Flutter, or another event loop, and loading XAML at run time.
- [.NET 11 Avalonia & SkiaSharp shims]({{BASE}}/dotnet/overview/) — 100% API- and binary-compatible NuGet drop-ins (`FerroUI.Avalonia.*` and `FerroUI.SkiaSharp` v3/v4 + Skia Graphite) over FerroUI's shared-memory C ABI.
- The [C ABI reference](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/c-abi.md) of the FerroUI repository: every function, the statuses, callbacks, frames, signals, controls written in other languages, and performance.
