---
title: "Coming from .NET"
description: "IDisposable, finalizers, and the garbage collector compared with Rust ownership and Drop in FerroUI: what translates, what does not, and where explicit release still matters."
---

FerroUI keeps the names of the .NET XAML family (`Bitmap`, `Image.Source`, `IDisposable`, `Dispose`), but memory is managed by Rust's ownership rules instead of a garbage collector. Much of what makes resource handling difficult in .NET XAML frameworks does not exist here; a few habits need to change.

## The two models side by side

| .NET | FerroUI |
| --- | --- |
| Objects are freed by the garbage collector at an unspecified time after they become unreachable | A value is freed when its last owner drops it, at that moment, on that thread |
| `IDisposable.Dispose` releases native resources early, before collection | `Drop` releases them when the last owner goes; most types need no call |
| A finalizer releases native resources if `Dispose` was never called, later and on the finalizer thread | There are no finalizers; there is no "later" |
| Reference cycles are collected | Reference cycles are never freed; one side of a back-pointer must be weak |
| A forgotten event handler on a long-lived publisher keeps the subscriber alive | The same: a stored closure owns what it captures |
| `WeakReference<T>` and weak event managers are opt-in | `Weak`, `WeakRef`, and weak events are used throughout the framework, and are cheap |
| `using` disposes at the end of a scope | Every value is dropped at the end of its scope; a guard such as `Subscription` is the `using` |

## Image disposal, specifically

In .NET XAML frameworks, a bitmap holds unmanaged pixels behind a small managed object. The collector sees the small object, not the pixels, so it does not hurry; applications call `Dispose` on bitmaps, worry about whether a control still uses the bitmap they are disposing, and see memory spikes when many pages with images are opened and closed.

In FerroUI:

- A `Bitmap` is owned through `Rc`; the `Image` control is one of its owners. When the last owner drops it, the platform bitmap is released immediately, and its GPU copy follows the backend's bounded cache policy.
- The renderer holds its own counted reference while a recorded frame draws the bitmap, so dropping your reference while the image is on screen is always safe. There is no "disposed while in use" failure.
- You do not call `Dispose` on bitmaps. `Bitmap::dispose` exists for the rare case where a value must stay in scope without its pixels.
- What you control is ownership: a bitmap stored in a long-lived view model, a static cache, or a navigation parameter lives as long as that owner. Store identifiers there and let the view own the bitmap.

See [images and bitmaps]({{BASE}}/memory/images/).

## Patterns that translate

- **`using` blocks** become scopes: a file stream (`Box<dyn Read>`), a drawing context of a `RenderTargetBitmap`, or a `Subscription` is released at the end of the scope.
- **`CompositeDisposable` and `SerialDisposable`** exist with the same roles in `ferroui-reactive`, and ReactiveUI's `when_activated` registers the disposables of a view's activation; see [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/).
- **Unsubscribing in `Unloaded`** is still the right place for subscriptions to long-lived publishers.
- **`CancellationToken`** stops background work, as in .NET.
- **Weak events**: the framework observes view models and commands weakly, as weak event managers do.

## Patterns that do not translate

- **Relying on the collector to break cycles.** A page whose button handler captures the page strongly is never freed. Capture `WeakRef`s in closures stored by the object's own tree; see [cycles]({{BASE}}/memory/ownership/#cycles-and-how-to-avoid-them).
- **Dropping a disposable handle to unsubscribe.** An `Rc<dyn IDisposable>` keeps its subscription active when it is dropped, as an `IDisposable` that is never disposed does in .NET. Call `dispose()`, or use the APIs that return a `Subscription` guard, which unsubscribes on drop.
- **Discarding a guard.** `let _ = button.add_disposable_handler(...)` drops the guard at once and removes the handler. Keep guards in a field of their owner; the compiler warns about a discarded `Subscription`.
- **`GC.Collect` to make a measurement settle.** There is nothing to collect. Memory that does not go down is owned; find the owner with a weak-reference probe ([Diagnose leaks and growth]({{BASE}}/memory/diagnostics/)).
- **Finalizers as a safety net.** A native resource whose owner is leaked stays allocated until the process exits.
- **Sharing objects across threads.** Controls, bitmaps, and view models are `Rc`-based and stay on the UI thread. Send plain data between threads; see [threads and the dispatcher]({{BASE}}/concepts/threading/).

## Where explicit release still matters

Dropping is enough for almost everything. Call a release method in these cases:

- `Rc<dyn IDisposable>` handles: reactive subscriptions, `FerroObject::property_changed`, `DispatcherTimer::tick`, platform requests such as `TopLevel::request_platform_inhibition`, and the clipboard's data transfer.
- Timers started with `DispatcherTimer::start`: call `stop`.
- Tasks that should not finish: abort their `JoinHandle` or `AbortHandle`.
- `WriteableBitmap::lock`: dispose the framebuffer to commit the pixels.
- Caches you own: clear or bound them.
- Media and camera sessions you created: `MediaPlayer::stop` or `clear_source`, `CameraSession::stop`, when they should stop before their owner is dropped.

If you are migrating an existing `.NET` application and want to stay in C# on `.NET 11` while running on FerroUI's native engine, see [.NET 11 Avalonia & SkiaSharp shims]({{BASE}}/dotnet/overview/).
