---
title: Application host interface
description: Draft platform interface exposed by native and web runtimes to applications: windows, event loop, state, commands, input, clipboard, files, timers, text measurement, images, modules, selection, snapshots, and environment.
section: Runtimes
order: 40.5
---

# Application host interface

An **application** displays Ooidget components inside windows and runs application logic behind them on top of a
**platform runtime** (native desktop or browser). This chapter specifies the **application host interface**—the shared
set of capabilities platform runtimes provide so one application can run across platforms. It sits above the lower-level
[host interface](/spec/host) used by the core engine.

**Draft notice:** No [conformance profile](/spec/conformance#profiles) currently includes this chapter, and its
requirements are not yet binding for version 0.1.

This chapter defines operations and semantics rather than language-specific syntax; each language binding maps them to
idiomatic names and types. State, patches, commands, environments, and selections are exchanged as JSON values.

## Status

*Informative.* This table and the *Current status* notes below reflect two implementations as of 30 November 2026:
**native** (`ooidget_app` C API in `ooidget-native` for Windows, macOS, and Linux/Wayland) and **web**
(`@ooidget/web/app`, running in-browser or headless). Both pass the shared headless test suite in
[ooidget-spec](https://github.com/Ooidget/ooidget-spec) (`conformance/app`), run on Linux for native and in headless
Chrome (with mocked file pickers) for web. On-screen native windows, Windows, macOS, other browsers, and live IME input
were inspected from source rather than exercised in that run. **yes** = conforms as specified (barring noted caveats);
**part** = partial implementation; **no** = not yet implemented.

| Operation | Native | Web |
|---|---|---|
| [App loop](#the-app-loop) and UI-thread posting | yes | part (no app name; fonts require explicit family) |
| [Windows](#windows): create, title, size, min size, close, headless | yes | part (no minimize/maximize) |
| [Root component](#the-root-component): load, switch, themes | yes | yes |
| [State](#state): set, get, change notifications | part | yes |
| Calling component [methods](/spec/interface#methods) | no | yes |
| [Commands](#commands) | part | yes |
| [Resize reporting](#resizing) | yes | yes |
| [Pointer, wheel, keys, typed text](#input) | part | part |
| Input method composition (IME) | part | yes |
| [Field menu and host menus](#menus) | no | part |
| [Clipboard](#clipboard) | yes | yes |
| [File dialogs](#file-dialogs) | no | part |
| [File drop](#file-drop) | no | yes |
| [Timers](#timers) | no | yes |
| [Text measuring](#text-measuring) | yes | part (paragraph height requires a DOM page) |
| [Images and image root](#images) | part | yes (no image root) |
| [Module calls](#module-calls) | yes | part (runs on main page thread) |
| [Selection and copy](#selection) | yes | yes |
| [Offscreen snapshots](#snapshots) | yes | part (requires a page; returns PNG bytes) |
| [Environment](#environment) | part | yes |

*Current status:* `ooidget-native` internally includes OS file dialogs (Linux `org.freedesktop.portal.FileChooser`,
macOS `NSOpenPanel`/`NSSavePanel` via its Win32 layer) and a file-drop helper, but `ooidget_app` does not expose them
yet.

## General rules

- **UI thread:** The thread that creates the application is the UI thread. Every operation MUST be called on the UI
  thread except [posting](#the-app-loop) and [module calls](#module-calls), which are thread-safe. All host callbacks
  run on the UI thread.
- **Error handling:** Failed operations have no side effects, report failure, and supply an error message. Operations
  never throw across the interface boundary.
- **Units:** Coordinates and dimensions use design units (1 design unit = 1 device-independent pixel at zoom 1).
- **Reentrancy:** Callbacks may safely invoke host operations, including closing their window or
  [switching roots](#the-root-component). Operations that would replace state currently being processed take effect
  once the runtime returns from the active call.

*Current status:* Native hosts defer root switches and theme changes until the runtime returns; the web host defers
root switches requested inside callbacks.

## The app loop

| Operation | Behavior |
|---|---|
| `create(name, interfaceFace?)` | Initializes the singleton application for the process. Optional `interfaceFace` supplies a default font file; otherwise the platform default is used. |
| `add font(file, family?)` | Registers an additional font face under its embedded family name or explicit `family`. Must be called before opening windows that use it. |
| `run` | Processes input, renders frames, and drains posted tasks until all windows close or `quit` is called. |
| `quit` | Exits the event loop. |
| `post(work)` | Schedules `work` to run once on the UI thread (callable from any thread). Returns `false` without running if no window can receive work; accepted tasks run exactly once, either on the loop or during application teardown if the last window closes first. |

Applications free the host after `run` exits. On the web, the browser owns the event loop: `run` returns immediately,
and `quit` closes open application windows.

*Current status:* The web host only allows `post` from the main page thread (not Web Workers) and allows one active
application per core instance until freed.

## Windows

A **window** displays one root component from a [bundle](/spec/document#bundles), adapting to its viewport via
[Adapting to the container](/spec/layout#adapting-to-the-container).

| Operation | Behavior |
|---|---|
| `open(title, width, height, bundle, root)` | Opens a visible window of size `width × height` showing `root`. Fails if `bundle` is invalid or lacks `root`. |
| `open headless(width, height, bundle, root)` | Opens an offscreen headless window supporting state, commands, text measurement, and full lifecycle for tests and headless hosts. |
| `set title(text)` | Updates the window title. |
| `size` | Returns the current viewport dimensions. |
| `close` | Closes the window. Regardless of trigger (`close`, `quit`, OS close button, or `window.close`), the host [leaves the root](#leaving-a-root) first, invokes `on close` once, and emits no further callbacks for that window. If called during input/frame handling while a text edit is active, closing is deferred until the call returns. |
| `on close` | Callback invoked when the window closes. |

*Current status:* Native hosts close immediately if requested during input handling when no edit is active (dropping
unreported changes from that input), and native `quit` exits the loop without closing open windows or committing active
edits.

**Minimum size.** Hosts MUST prevent users from resizing a window below its root's
[`minSize`](/spec/document#the-widget-object). *Current status:* Wayland and macOS read `minSize` only from the initial
root; Windows updates it when switching roots.

**Custom window frames.** By default windows use the OS **system** frame (title bar, buttons, borders, and shadow).
Before opening any window, an application MAY request a **custom application frame** so the root component fills the
entire window and draws its own title bar band:

| Operation | Behavior |
|---|---|
| `use own frame(titleBarHeight)` | Enables custom framing for subsequent windows. Fails if any window is already open or if `titleBarHeight ≤ 0`. |

Each window receives its active frame mode via [`env.windowFrame`](/spec/expressions#the-environment):

- `"system"`: OS draws frame and buttons; root draws none.
- `"app"`: root draws window buttons per `env.windowButtons`, and window edges remain resizable.
- `"overlay"`: OS draws native buttons over the title bar band per `env.windowButtons`; root reserves space for them.

Custom-framed windows use `"app"` or `"overlay"` where supported by the platform (falling back to `"system"` if the OS
requires it); standard windows use `"system"` (or `"app"` if the platform provides no server-side decorations). Hosts
SHOULD preserve native shadows and rounded corners rather than drawing them inside the window, and populate
`env.windowActive` and `env.windowMaximised`.

Under all frame modes, dragging a [region](/spec/input#regions) named `"drag"` moves the window, and the host directly
handles `window.minimise`, `window.maximise`, and `window.close` without forwarding them to `on command`. A region
named `"maximise"` identifies a custom maximize button for platforms with special hover behaviors (such as Windows snap
layouts). Hosts MAY support additional `window.*` commands.

*Current status:* Native custom frames behave as follows:
- **Linux (Wayland):** `"app"` via `xdg-decoration` (falling back to `"system"` if forced), rounded corners, double-click
  `"drag"` to maximize, right-click for compositor menu, 5-unit resize borders plus a 16 × 16 bottom-right corner grip,
  and native shadows on KWin (`org_kde_kwin_shadow`), squared off with no shadow when maximized/fullscreen/tiled.
- **macOS:** `"overlay"` with native top-left traffic lights, corners, and shadow.
- **Windows:** `"app"` with native shadow, corners, resize borders, and snap layouts on `"maximise"` regions.

Native macOS and Windows code paths were verified by reading source rather than runtime execution. Native hosts also
handle `window.tile` and (on Wayland) `window.maximise` with `{ "fullScreen": true }`. Web windows are page elements
enforcing `minSize` and `window.close`, with no minimize/maximize, `"drag"` movement, or custom frame API.

## The root component

| Operation | Behavior |
|---|---|
| `set root(root, state?)` | Replaces the window's root component with `root` from the bundle using `state` (or its default state if omitted). First [leaves the old root](#leaving-a-root), then resets layout, focus, active presses, selection, and open menus without emitting `on change` for the initial state. Passing a snapshot previously read from `state` restores the component as left. |
| `on root(root)` | Fired once the requested root becomes active. All `on command` and `on change` callbacks before it belong to the old root; those after belong to the new root. |
| `set themes(names)` | Sets active [themes](/spec/styles-tokens#themes) for the window. |

Calling `set root` from inside an input or frame callback takes effect once that callback returns; calls from outside
take effect before `set root` returns.

### Leaving a root

Switching roots or closing a window MUST NOT lose unsaved typing. Before tearing down the old root, the host:

1. commits any active [text edit](/spec/layers#text-input) (matching focus loss) and delivers any resulting
   [commands](#commands);
2. emits [`on change`](#state) for any unreported state updates written by the old root, including changes from the
   triggering input event.

From the moment `set root` is called—including inside leave callbacks—`set state` and `state` operate on the pending
new root, while leave callbacks receive old-root data via their arguments. Calling `set root` again during a leave
callback supersedes the pending root.

## State

| Operation | Behavior |
|---|---|
| `set state(patch)` | Merges `patch` into root state and schedules a redraw. Validates against root [`interface.props`](/spec/interface#props) atomically (skipping `#`-prefixed opaque keys returned by `state`). `#boxes` updates the window's [boxes](/spec/layers#boxes) instead of state, persists across root switches, and is omitted from `state`. |
| `state` | Returns the root's full current state (including defaults) as soon as it is shown. |
| `call(method, arguments?)` | Invokes a declared root [method](/spec/interface#methods). |
| `on change(patch)` | Reports a diff patch of root state keys modified internally by the UI (typing, dragging, toggling, or runtime fields like multi-line `scroll`) after the input or frame that produced them. Application-supplied `set state` changes are never echoed back. |

Only root state keys belong to the application; child local state is opaque (though `state` MAY pack it under
`#`-prefixed keys for round-trip restoration).

*Current status:* Native hosts do not report deleted keys, defer frame-written state reports until the next input or
tick, do not auto-draw headless frames, and omit `call`. The web host reports deleted keys as `null` and auto-draws
headless frames on open and before input.

## Commands

`on command(method, params, from)` delivers component [commands](/spec/interaction#commands) after the host handles
built-in commands ([Windows](#windows), [Menus](#menus)). The host may also emit:

| Method | Params | Meaning |
|---|---|---|
| `clipboardFailed` | `{}` | A runtime-initiated clipboard copy failed; emitted asynchronously from the event loop rather than reentrantly during input. |

*Current status:* Native hosts omit `from`; the web host passes `""` as `from` for `clipboardFailed`.

## Resizing

`on resize(width, height)` notifies the application of viewport size changes at most once per frame, immediately before
rendering that frame so state updated in response renders without a one-frame lag. Hosts SHOULD set `env.resizing`
during interactive user resizes.

*Current status:* Neither host sets `env.resizing` yet.

## Input

Hosts translate OS events into the [input model](/spec/input#input-model) and deliver:

- pointer moves, presses, releases (with button and modifiers), and pointer leave;
- secondary clicks / long presses ([Context menu](/spec/layers#context-menu), `context`);
- scroll wheel events;
- key-down and key-up events with modifiers;
- committed character text separate from key events;
- window focus loss (committing active edits).

When the runtime signals a change, the host draws a frame and continues scheduling frames while
[`animating`](/spec/draw-list#the-draw-list-object) is `true` or an active caret is blinking. Hosts SHOULD display the
reported [cursor](/spec/host#cursor).

*Current status:* Native hosts support left press, right-release secondary click, vertical wheel, keys/text, and
Shift/Ctrl/Cmd/Alt modifiers while focused, plus 500 ms hover tooltips styled with `menu.*` tokens. They do not yet
support middle click, horizontal scroll, touch, accessibility trees, or focus handoff out of the root. The web host
supports mouse, touch, vertical wheel, keys, text, and blur (no horizontal wheel).

### Input method composition

Committed IME text MUST be delivered as typed characters to active inputs, and hosts SHOULD display in-progress
composition at the caret. This specification version does not yet define a runtime preedit drawing or caret-query API.

*Current status:* Wayland delivers `text-input-v3` commits without preedit; Windows handles system character messages
(untested with IME); macOS reads key characters without the system IME protocol; the web runtime focuses a hidden DOM
`<input>` positioned at the caret so browser IME composition renders inline (which directs assistive technology to that
hidden input).

## Menus

- **Text context menu:** rendered directly by the runtime ([Context menu](/spec/layers#context-menu)).
- **Part menus (`$menu`):** either rendered by the runtime (native) or forwarded to the host as `$menu`
  ([Part menus](/spec/interaction#part-menus)).
- **Input editing menus:** secondary clicks on editable inputs emit `input.menu` ([Host interface](/spec/host#commands));
  the host shows a native menu and sends the chosen action (`cut`, `copy`, `paste`, `delete`, `selectAll`, `undo`, or
  `redo`) back to the runtime.

*Current status:* Both `ooidget_app` and `@ooidget/web/app` forward `input.menu` to the application without a built-in
edit-command return call. Standalone `ooidget-web` mounts let the page answer `input.menu` and render part menus via a
bundle menu component (which currently reads `disabled` instead of `enabled`).

## Clipboard

The host bridges the runtime [clipboard](/spec/host#clipboard) to the OS plain-text clipboard. `copy text(text)` lets
applications write directly to the clipboard and reports whether the write succeeded; failed runtime copies emit
[`clipboardFailed`](#commands).

*Current status:* Native Linux uses the Wayland clipboard. Web `copy text` is asynchronous (returning a Promise), and
headless Node runs accept an injected mock clipboard.

## File dialogs

| Operation | Behavior |
|---|---|
| `open files(window?, title?, filters?, many?, folders?)` | Opens a native file or folder picker. |
| `save file(window?, title?, filters?, suggestedName)` | Opens a native save dialog. |

Filters pair a label with file extensions. Results resolve asynchronously on the UI thread (empty if canceled). Selected
files expose a `name` and byte read/write access (native hosts also provide filesystem paths; portable apps rely only on
names and bytes). Selected folders expose their name and recursive child files keyed by `/`-separated relative paths.
Dialogs attach modally to their parent window.

*Current status:* Not yet exposed in `ooidget_app`. Web dialogs require a user gesture, ignore titles/window parenting,
and support single folder selection; when the File System Access API is unavailable, HTML `<input type="file">` and
browser downloads are used with standard browser limitations.

## File drop

`on file hover(window, over)` tracks external file drags entering and leaving a window; `on file drop(window, files)`
delivers dropped files and folders using the same structure as [File dialogs](#file-dialogs).

*Current status:* Not yet exposed in `ooidget_app`. Web emits hover-leave before drop and accepts drops only when a drop
listener is registered.

## Timers

| Operation | Behavior |
|---|---|
| `after(ms, work)` | Runs `work` once on the UI thread after at least `ms` milliseconds. |
| `every(ms, work)` | Runs `work` repeatedly at `ms` intervals, coalescing missed ticks if the UI thread is busy. |
| `cancel(timer)` | Cancels a pending or repeating timer. |

All timers stop automatically when the application exits. Components themselves have no timers
([Globals](/spec/expressions#globals)).

*Current status:* Native apps use background threads with `post`; the web host rejects negative, non-finite, or
`> 2147483647` ms delays.

## Text measuring

| Operation | Behavior |
|---|---|
| `text width(text, size, family?, weight?)` | Matches component [`measure`](/spec/expressions#globals) using the application's registered fonts (usable with or without a window). |
| `paragraph height(window, text, size, width, family?)` | Returns wrapped height using the platform's text wrapper at `width`. |

Applications doing custom line breaking use `text width` so their breaks match component rendering
([Given breaks](/spec/layers#given-breaks)).

*Current status:* `paragraph height` delegates to platform wrapping (native canvas or browser DOM) and may differ from
[Paragraph layout](/spec/layers#paragraph-layout); on web it requires a DOM page. Headless web falls back to
`0.5 × size` per unit unless fonts were explicitly registered.

## Images

`set image root(directory)` restricts local file image loading for subsequent windows and snapshots: absolute paths
resolve (following symlinks) and serve only regular files inside that root; all other paths fail safely and draw
nothing. `image in root(path)` tests whether a path is allowed without opening it.

Web hosts have no filesystem image root, resolving names from bundle [assets](/spec/document#bundles) or against an
application-provided base URL.

*Current status:* Native hosts currently serve only paths under the image root (not bundle assets) and reject files
over 64 MiB. Web prepends the base URL or resolves relative to the page.

## Module calls

| Operation | Behavior |
|---|---|
| `add modules(bundle)` | Loads [code modules](/spec/document#code-modules) from `bundle`, replacing any previously loaded modules. |
| `call(module, function, argument)` | Calls an exported function with a JSON argument and returns its JSON result. |

Module calls are thread-safe. Calls targeting the same module serialize; calls to different modules MAY execute
concurrently, so callers MUST NOT rely on mutable state shared across modules. Module calls execute isolated from UI
component instances with no host I/O, `token()`, or text-measurement globals, and SHOULD receive generous CPU and
memory budgets for document-scale processing.

*Current status:* Both native and web enforce a 512 MB memory / 30 s budget with standard ECMAScript built-ins
(including `Date.now` and `Math.random`); web calls currently run synchronously on the main page thread.

## Selection

| Operation | Behavior |
|---|---|
| `selection(window)` | Returns `{ anchor, focus, text }` (`{ path, layer, offset }` endpoints plus formatted copy text), or `null` if nothing is selected ([Text selection](/spec/layers#text-selection)). |
| `select(window, selection \| null)` | Sets selection (ignoring `text`) or clears it (also closing any open context menu). Invalid endpoints are dropped on the next frame. |

Applications should clear selection whenever replacing document content inside reused instances (such as turning pages).

## Snapshots

`snapshot(bundle, root, state?, themes, width, height, scale, steps, file)` renders `root` offscreen to a PNG of
`(width × scale) × (height × scale)` pixels using the application's fonts, image root, and environment. It runs an
initial layout frame, a settled frame, and then executes each step followed by a frame:

- Key string: `"Tab"`, `"Enter"`, `"Escape"`, `"Home"`, `"End"`, `"Left"`, `"Right"`, `"Up"`, `"Down"`, `"F2"`, or
  `"Menu"`, optionally prefixed with `"Shift+"` and/or `"Ctrl+"`.
- `{ "click": [x, y] }`, `{ "move": [x, y] }`, `{ "menu": [x, y] }` (secondary press).
- `{ "type": text }`.
- `{ "select": selection }` or `{ "select": null }`.

Unrecognized steps fail the snapshot with an error. Active input carets stay visible during the first blink period
after starting an edit or moving the caret. Hosts without filesystem paths return PNG bytes directly instead of writing
`file`.

*Current status:* Web snapshots require a DOM page and rasterize SVG through the browser using registered and bundle
fonts (omitting cross-origin images and uninitialized procedural fields; clipboard writes from steps are ignored).

## Environment

The host supplies platform-level [`env`](/spec/expressions#the-environment) fields: `platform`, `desktop`,
`windowFrame`, `windowButtons`, `windowActive`, `windowMaximised`, `dark`, `hover`, `rotary`, `shape`, and
`reducedMotion`.

| Operation | Behavior |
|---|---|
| `environment` | Returns current host environment defaults (`windowFrame` reflects `"system"` or the requested custom frame; per-window values may differ). |
| `override environment(members)` | Overrides specific environment fields for subsequent windows and snapshots (useful for cross-platform previewing). |
| `on environment(environment)` | Notifies the application when system settings change at runtime, after updating and redrawing open windows. |

*Current status:* Native hosts provide `platform`, `desktop`, `windowFrame`, `windowButtons`, and active themes (plus
`dark` and live updates on Linux via the desktop portal, without `reducedMotion`). Web provides `platform: "web"`,
`desktop: ""`, `windowFrame: "system"`, `dark`, `hover`, `reducedMotion`, and active themes (no `windowButtons`).
