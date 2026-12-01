---
title: Application host interface
description: What a platform runtime gives an application - windows, the app loop, state and commands, input, the clipboard, files, timers, text measuring, images, modules, selection, snapshots and the environment.
section: Runtimes
order: 40.5
---

# Application host interface

An **application** shows components in windows and holds the logic behind them. A **platform runtime** runs it: a
native one on a desktop, or a web one in a page. This section defines the **application host interface**, the one
interface that every platform runtime gives an application, so that an application written to it runs on each. It is
the layer above the [host interface](/spec/host), which is what a runtime's core asks of whatever embeds it.

**This section is a draft.** No [conformance profile](/spec/conformance#profiles) includes it, and its requirements
bind no runtime of this version.

This section names operations and their behaviour. It defines no programming interface: a binding for a language gives
each operation a name and types of its own. State, patches, commands, environments and selections are JSON values.

## Status

*This table and the notes marked "Today" are informative.* They describe two implementations on 30 November 2026:
**native**, the C interface `ooidget_app` over ooidget-native (Windows, macOS, and Linux on Wayland); and **web**,
`@ooidget/web/app`, its application host in a page and, headless, without one. Both run the shared cases of the spec's
[repository](https://github.com/Ooidget/ooidget-spec) (`conformance/app`) through headless windows, native on Linux;
the web host was also tested in windows shown by a headless Chrome, with the browser's file pickers stood in for. Native's
windows on screen, Windows, macOS, other browsers and a person's input method were not part of that run: what is said of
them is read from the sources. **Yes** means the operation works as this section says unless a
note says otherwise; **part** means some of it does; **no** means it is specified here and not implemented.

| Operation | Native | Web |
|---|---|---|
| [App loop](#the-app-loop) and posting to the UI thread | yes | part: no application name; a face is added under a given family |
| [Windows](#windows): create, title, size, minimum size, close, headless | yes | part: no minimise or maximise |
| [Root component](#the-root-component): choose, switch, themes | yes | yes |
| [State](#state): set, get, change reporting | part | yes |
| Calling a component's [method](/spec/interface#methods) | no | yes |
| [Commands](#commands) | part | yes |
| [Resize reporting](#resizing) | yes | yes |
| [Pointer, wheel, keys, typed text](#input) | part | part |
| Input method composition (IME) | part | yes |
| [Field menu and host menus](#menus) | no | part |
| [Clipboard](#clipboard) | yes | yes |
| [File dialogs](#file-dialogs) | no | part |
| [File drop](#file-drop) | no | yes |
| [Timers](#timers) | no | yes |
| [Text measuring](#text-measuring) | yes | part: paragraph height needs a page |
| [Images and the image root](#images) | part | yes: no image root |
| [Module calls](#module-calls) | yes | part: on the page's thread |
| [Selection and copy](#selection) | yes | yes |
| [Offscreen snapshots](#snapshots) | yes | part: needs a page; the PNG's bytes |
| [Environment](#environment) | part | yes |

*Today.* ooidget-native has file dialogs (the system's panels, through its Win32 layer: the desktop portal's
`org.freedesktop.portal.FileChooser` on Linux, `NSOpenPanel` and `NSSavePanel` on macOS) and a file-drop helper.
`ooidget_app` exposes neither.

## General rules

- **The UI thread** is the thread that created the application. Every operation is called on it, except
  [posting](#the-app-loop) and [module calls](#module-calls), which any thread may call. Every callback the host makes
  runs on it.
- **Errors.** An operation that fails does nothing, answers that it failed, and gives the reason. No operation throws
  across the interface.
- **Units.** Sizes and positions are in design units; one design unit is a device-independent pixel at a window's zoom
  of 1.
- **Reentrancy.** A callback may call operations, closing its window or [switching its root](#the-root-component)
  among them. What would replace what the runtime is working on takes effect after the runtime returns.

*Today*, native hosts defer a root switch and a change of themes until the runtime returns. The web host defers a root
switch asked for from a callback.

## The app loop

| Operation | Meaning |
|---|---|
| create (name, interface face?) | The application, one to a process. The interface face is a font file used as the default family; without one, the platform's. |
| add font (file, family?) | Another face components may name, by the family the file carries or by the one given. Added before the windows that use it open. |
| run | Handles input, frames and posted work until the last window closes, or until quit. |
| quit | Ends the loop. |
| post (work) | Runs `work` once on the UI thread, soon. Callable from any thread. It answers false, and never runs the work, when the host cannot run it (there is no window). Work it accepts runs exactly once: by the loop, or, if the last window closed first, when the application is freed. |

An application frees its host after the loop ends. A web host's loop is the page's: **run** returns at once, and
**quit** closes the application's windows.

*Today*, the web host posts from the page's own thread alone (a worker has no way to post to it). It has one
application to each instance of the core, and refuses another until that one is freed.

## Windows

A **window** shows one root component of a [bundle](/spec/document#bundles) and its descendants, filling its area as an
application root [adapts to its container](/spec/layout#adapting-to-the-container).

| Operation | Meaning |
|---|---|
| open (title, width, height, bundle, root) | A shown window of the root, its area `width` × `height`. Fails when the bundle cannot be read or has no component `root`. |
| open headless (width, height, bundle, root) | A window that is never shown, with its state, commands, measuring and lifetime: for tests and hosts without a screen. |
| set title (text) | The window's title. |
| size | Its area's size now. |
| close | Closes it. However the window is closed - by this operation, **quit**, its close button or the command `window.close` - its root is [left](#leaving-a-root) first. Then the close callback is called once, and no callback of the window is called after it; the window is not used again. Asked from inside the runtime's handling of input or a frame while an edit is under way, the window closes after that returns. |
| on close | The window is going away. |

*Today*, native hosts, asked to close from inside their handling of input with no edit under way, close at once: what
that input wrote and had not yet reported is not. Native **quit** ends the loop and closes no window, so an edit under
way then is not committed.

**Minimum size.** A host MUST NOT let the user resize a window below its root's
[`minSize`](/spec/document#the-widget-object), when it has one. *Today*, on Wayland and macOS the minimum is read once,
from the root the window opened with, and a later [root](#the-root-component) does not change it; Windows reads the
current root's.

**Frame.** A window's **frame** is its title bar, buttons, edges, corners and shadow. By default it is the **system**'s,
drawn by the platform as the user set it. An application MAY ask, before it opens a window, for windows **of its own
frame**: without the system's title bar, their roots filling them and drawing the title bar in a band at their top, whose
height the application gives.

| Operation | Meaning |
|---|---|
| use own frame (title bar height) | The windows opened after have the application's frame. Fails when a window is open, or the height is not above 0. |

The host gives each window who draws its frame as [`env.windowFrame`](/spec/expressions#the-environment):

- `"system"`: the platform draws it. A root draws no window buttons.
- `"app"`: the root draws the window's buttons (where `env.windowButtons` says), and the window's edges resize it.
- `"overlay"`: the root draws no buttons, but the platform draws its own over the title bar band, where
  `env.windowButtons` says; the root keeps them room.

A window of its own frame has `"app"` or `"overlay"`, as the platform lets it, and `"system"` where the platform insists
on drawing the frame. A window without that asking has `"system"`, or `"app"` where the platform draws it no frame. The
host SHOULD keep the platform's shadow and corners on a window of its own frame, drawn by the platform; it SHOULD NOT
draw a shadow into the window. It also gives such a window `env.windowActive` and `env.windowMaximised`.

With any of these, a press on a [region](/spec/input#regions) named `"drag"` moves the window, and the
[commands](/spec/interaction#commands) `window.minimise`, `window.maximise` and `window.close` do what they name; the host
performs them and does not pass them to the application. A region named `"maximise"` marks a maximise button the root
draws, for a platform that treats that button specially. A host MAY define further `window.` commands.

*Today*, native windows of their own frame are:

- On Linux (Wayland): `"app"`, asked of the compositor through `xdg-decoration` (`"system"` where it draws one anyway).
  Their corners are rounded; a double click on a `"drag"` region maximises and a right click asks for the compositor's
  window menu; the outer 5 units resize them, and so does a 16 × 16 square at their bottom right. On a compositor with KWin's `org_kde_kwin_shadow`, it is given a shadow to
  draw, made from the desktop's decoration settings (KDE: Breeze's); other compositors (GNOME's) draw none. Corners are
  square and the shadow gone while a window is maximised, full screen or tiled.
- On macOS: `"overlay"`, the system's traffic lights over the top left, its corners and shadow.
- On Windows: `"app"`, with the system's shadow, corners and resizing borders; a `"maximise"` region gives the system's
  snap layouts.

Native hosts on macOS and Windows were not run. Without asking, native windows have the system's frame, and `"app"` only
on a Wayland compositor that draws none (it lacks `xdg-decoration`), which is known once the window is shown. Native hosts
also perform `window.tile` (the system's tiling menu) and, on Wayland, `window.maximise` with `{ "fullScreen": true }` as
full screen. A web window is an element of the page: the web host holds it to the minimum size and performs
`window.close`; `window.minimise` and `window.maximise` do nothing, a `"drag"` region moves nothing, and it has no
operation for a frame of its own.

## The root component

| Operation | Meaning |
|---|---|
| set root (root, state?) | Shows another component of the window's bundle in place of the root, with `state` as its whole state, or its initial state when none is given. The old root is [left](#leaving-a-root) first; then its layouts, focus, the press under way, the selection and open menus are let go of. Nothing of the new state is [reported](#state) back. Giving back what **state** answered when a root was last shown returns to it as it was left. |
| on root (root) | A root asked for by **set root** is shown. Every **on command** and **on change** before it was the old root's; those after it are the new one's. |
| set themes (names) | The bundle's [themes](/spec/styles-tokens#themes) that apply. |

A root switched from inside a callback made while the window handles input or draws a frame takes effect when that
returns; any other, before **set root** returns.

### Leaving a root

A switch, or a [close](#windows), MUST NOT lose what the person typed. Before the old root is replaced or its window
goes, the host:

1. ends an edit under way with a [commit](/spec/layers#text-input), as the window's loss of keyboard focus does, giving
   the application its commands ([Commands](#commands));
2. [reports](#state) every member the old root wrote and the application has not yet been told of, those written in the
   input that asked for the switch among them.

From the call of **set root** on, in these callbacks too, **set state** and **state** act on the waiting root: what is
told here comes from the commands' params and the change's patch. A root asked for in them is shown in place of the one
waiting.

## State

| Operation | Meaning |
|---|---|
| set state (patch) | Each member of the patch replaces the root's member of that name; the window is drawn again. The host checks the patch against the root's [props](/spec/interface#props), as that section says, and applies none of one that does not fit; a member whose name begins with `#`, which **state** gave, is not checked. The member `#boxes` is no member of the state: it is merged into the window's [boxes](/spec/layers#boxes), which a change of root keeps and **state** does not give. |
| state | The root's state now, its initial members among them from the moment it is shown. |
| call (method, arguments?) | Calls a [method](/spec/interface#methods) the root declares. |
| on change (patch) | The root's state members that the interface itself wrote - typing, a drag, a toggle, a runtime's own writes such as a multi-line input's [scroll](/spec/layers#multi-line-input) -, as one patch of the members that differ from what the application last saw. Reported after the input or frame that wrote them. A change the application set is never reported. |

Only the root's own members are state to the application; a child's own state is not reported, though **state** MAY
include it in a member whose name begins with `#`, which an application keeps and gives back unread.

*Today*, native hosts report no member that was removed, and report what a frame wrote with the next input or timed
frame; a headless native window draws no frame of its own. They have no **call**. The web host reports a member the
interface removed as `null`, and its headless windows draw a frame as they open and before an input that needs one.

## Commands

**on command (method, params, from)** gives the application each [command](/spec/interaction#commands) the root or a
descendant sends, after the host has performed those that are its own ([Windows](#windows), [Menus](#menus)). Besides
a component's commands, the host sends:

| Method | Params | Meaning |
|---|---|---|
| `clipboardFailed` | `{}` | The runtime's own copy (a selection's) did not reach the clipboard. Given from the loop, never from inside the input that copied. |

*Today*, native hosts pass the method and the params, and not `from`. The web host gives `from` as an empty string
for `clipboardFailed`.

## Resizing

**on resize (width, height)** reports a window's area when it changes: at most once a frame, with the latest size, just
before the frame that shows it, so that a state the application sets in answer is drawn in that frame. While the
user resizes, the host SHOULD set `env.resizing`.

*Today*, neither host sets `env.resizing`.

## Input

The host maps the platform's input to the [input model](/spec/input#input-model) and gives it to the runtime. A host
MUST give it:

- the pointer's moves, presses and releases, with the button, the modifiers held and the pointer's leaving;
- a secondary press ([Context menu](/spec/layers#context-menu), `context`);
- the wheel;
- keys down and up with their modifiers;
- typed text, apart from keys, as the characters the platform's text input produces;
- the loss of the window's keyboard focus, which ends an edit.

The runtime returns whether anything changed; the host then draws a frame, and draws further frames while the frame
says something is [animating](/spec/draw-list#the-draw-list-object), and at the caret's blink while a field is edited.
It SHOULD show the runtime's [cursor](/spec/host#cursor).

*Today*, native hosts give the left button's presses, the right button's release as the secondary press, vertical wheel
notches, keys and characters, and Shift, Ctrl (on macOS, Command too) and Alt as held with the pointer, the wheel and
keys - a wheel notch's for that notch alone -, none once the window is no longer the active one. They give no middle button, horizontal wheel or touch; they
expose no accessibility tree, and pass no focus out of a window's root. They show a part's
[tooltip](/spec/document#the-widget-object) once the pointer has rested on it for half a second, below the part or above
it, never over the pointer, until the pointer leaves the part, a button or a key is pressed or the wheel turns; it takes
the context menu's look (`menu.background`, `menu.text`, `menu.separator`).
The loss of the window's keyboard focus on Linux is the compositor's keyboard leave; on macOS, the window no longer
the key one (not checked on a Mac). The web host
takes a page's input as the web runtime's mounting does: pointers, touch among them, the wheel's vertical notches, keys,
typed characters and the loss of focus; no horizontal wheel.

### Input method composition

Text composed by an input method MUST reach an edited field as typed characters when it is committed. A host SHOULD
show the composition at the caret while it is under way. This version specifies no operation by which the runtime draws
a composition or tells the host where the caret is.

*Today*, the core has no composition operation. On Wayland, native hosts type what `text-input-v3` commits and show no
preedit. On Windows they take the system's character messages, which its input methods commit through; this has not
been checked with an input method. On macOS they type a key's characters and do not use the system's text input
protocol, so input methods do not compose. While a field is edited, the web runtime gives the page's focus to a hidden
text input of its own at the caret: the browser composes into it, it shows the composition there, and what is committed
is typed into the field. Assistive technology is then given that input rather than the field's part of the drawing.

## Menus

- **The text menu** over selected text is the runtime's ([Context menu](/spec/layers#context-menu)).
- **A part's menu** ([`$menu`](/spec/interaction#part-menus)) is drawn by the runtime, or the host shows it and answers
  with the item chosen. Native runtimes draw it. A host that shows it receives the command `$menu`.
- **A field's menu.** A secondary press on a field, when the [host interface](/spec/host#commands) says, gives the
  command `input.menu`. The host shows its own menu from it and gives the user's choice back to the runtime as an
  editing command: cut, copy, paste, delete, select all, undo or redo.

*Today*, native hosts draw part menus; they pass `input.menu` to the application and have no operation to give an editing
command back, and so does the web host. The web runtime's mounting of one component passes `input.menu` to its page,
which can answer it, and shows a part's menu with a menu component of the bundle or the page's own menu; its menu component reads an item's `disabled`, not
[`enabled`](/spec/interaction#part-menus), so an item with `"enabled": false` can be chosen there.

## Clipboard

The host connects the runtime's [clipboard](/spec/host#clipboard) to the system's, as text, for copying and pasting.
**copy text (text)** puts a text there for the application (a command's "Copy" button), and answers whether the
clipboard took it. A copy the runtime itself made and the clipboard refused is told as the command
[`clipboardFailed`](#commands).

*Today*, native Linux uses Wayland's clipboard only. The web host's clipboard answers later: its **copy text** answers
a promise of whether the clipboard took the text. Without a page (node), the application gives the host a clipboard.

## File dialogs

| Operation | Meaning |
|---|---|
| open files (window?, title?, filters?, many?, folders?) | The platform's dialog to choose files, or folders. |
| save file (window?, title?, filters?, suggested name) | The platform's dialog to choose where to save. |

A filter is a label and a list of file name extensions. The answer comes later, on the UI thread: the chosen files, or
none when the user cancelled. A chosen file has a **name** and gives its bytes to read, and, for a save, takes bytes to
write. A chosen folder has a name and gives the files in it, those of its folders among them, each named by its path
within the folder, with `/` between. A native host also gives a path. A web host has no paths: an application that is to
run on both uses the name and the bytes. A dialog belongs to its window and is placed over it.

*Today*, no native application host has them. The web host's dialogs are the browser's: they must be asked for from a
person's input, take no title and are not placed over a window; one folder is chosen at a time. With the File System
Access API its pickers are used. Without it, a file input chooses: a cancel is known only where the browser says so
(elsewhere no answer comes until another dialog is asked for), the filters' extensions are one list without their
labels, and an empty folder answers none. A save is then a download: the file is given at once, whether or not the
person wants it, and whether it was saved, and where, cannot be told.

## File drop

**on file hover (window, over)** says that files dragged from outside the application are over a window, or have left it.
**on file drop (window, files)** gives the files dropped there, each as [File dialogs](#file-dialogs) gives a chosen
file, a dropped folder as a chosen one.

*Today*, no native application host has them. The web host says a window has been left before it gives a drop, and takes
a drop only in a window whose application hears drops.

## Timers

| Operation | Meaning |
|---|---|
| after (milliseconds, work) | Runs `work` once on the UI thread, no sooner than that. |
| every (milliseconds, work) | Runs it repeatedly; runs that would pile up while the thread is busy are joined into one. |
| cancel (timer) | The timer runs no more. |

Timers end with the application. Components have no timers of their own ([Globals](/spec/expressions#globals)).

*Today*, native hosts have no timers: an application uses its own threads and [post](#the-app-loop). The web host
refuses a delay below 0, above 2147483647 milliseconds (about 24 days, the longest a page's timer holds) or not finite.

## Text measuring

| Operation | Meaning |
|---|---|
| text width (text, size, family?, weight?) | The width a component's [`measure`](/spec/expressions#globals) gives for the same arguments, with the application's faces. Available without a window, and from a window. |
| paragraph height (window, text, size, width, family?) | The height the platform's text takes, wrapped at `width`. |

An application that breaks text into lines itself uses **text width**, so that its lines are those the component draws
([Given breaks](/spec/layers#given-breaks)).

*Today*, **paragraph height** is the platform's own wrapping - a native canvas's, a web host's the browser's -, which
need not be the runtime's [paragraph layout](/spec/layers#paragraph-layout); the web host has it only in a page. In a
page the web host measures with the browser's text; without one it estimates each unit as half the size, except in faces
the application added.

## Images

The runtime asks the host for each [asset](/spec/host#assets) by name. **set image root (directory)** lets windows and
snapshots made afterwards show images from files: a name that is an absolute path is served when it resolves, links
included, to a regular file under the root; any other is not, and its layer keeps its box and draws nothing.
**image in root (path)** answers whether a path would be served, without opening the file.

A web host has no image root: it resolves a name against the bundle's [assets](/spec/document#bundles), and any other
against a base address the application gives.

*Today*, native hosts serve no other asset name, bundle's assets included, and refuse a file over 64 MiB. The web host
puts the base address before the name; without one, a name is an address relative to the page.

## Module calls

| Operation | Meaning |
|---|---|
| add modules (bundle) | The bundle's [code modules](/spec/document#code-modules), in place of any added before. |
| call (module, function, argument) | The module's exported function called with the argument, a JSON value; its result as JSON. |

Calls may come from any thread. The calls of one module run one at a time; those of different modules MAY run at the
same time, so an application MUST NOT count on state that one called module shares with another through a module both
import. The modules run apart from the components', with no access to
the host, its files or its network, and without the components' text functions and `token`. A call that does not
exist, or fails, answers why. A host SHOULD allow a call far more time and memory than a component's expression, since
an application calls with whole documents.

*Today*, calls have 512 MB of memory and 30 seconds, and the language's standard built-ins, `Date.now` and
`Math.random` among them, in the same code on native hosts and the web. A web call runs on the page's thread, which
waits for it, and may come from no other.

## Selection

| Operation | Meaning |
|---|---|
| selection (window) | The root's [text selection](/spec/layers#text-selection), `{ anchor, focus, text }`, each end `{ path, layer, offset }`, `text` what a copy would give; `null` while nothing is selected. |
| select (window, selection or `null`) | Sets it, `text` ignored, or clears it; the text menu closes when it is cleared. The next frame drops a selection with an end where no selectable text is. |

An application clears the selection when it replaces what is shown under the same instances, such as a reader turning
a page.

## Snapshots

**snapshot (bundle, root, state?, themes, width, height, scale, steps, file)** draws a root offscreen, without a window,
into a PNG `width × scale` by `height × scale` pixels: what a window would show, with the application's faces, image
root and environment, `state` its whole state. A first frame lays it out and a second draws what settled; then each
**step** is given to the root and followed by a frame:

- a key by name - `"Tab"`, `"Enter"`, `"Escape"`, `"Home"`, `"End"`, `"Left"`, `"Right"`, `"Up"`, `"Down"`, `"F2"`,
  `"Menu"` (the context menu key) -, with `"Shift+"` or `"Ctrl+"` before it or not;
- `{ "click": [x, y] }`, `{ "move": [x, y] }`, `{ "menu": [x, y] }` (a secondary press);
- `{ "type": text }`;
- `{ "select": selection }`, or `{ "select": null }`.

An unknown step fails the snapshot, with the reason. The caret is shown for the first blink period after an edit begins
or its caret moves. A host without paths gives the PNG's bytes in place of writing `file`.

*Today*, the web host draws a snapshot in a page, and without one answers why it cannot. It draws the runtime's SVG with
the browser, with the application's and the bundle's faces - a family the application or a window has already is drawn
with theirs -; an image the page may not read, and a procedural field not yet made, are left out. Nothing a step copies
reaches a clipboard.

## Environment

The host gives each window the members of [`env`](/spec/expressions#the-environment) that only it knows: `platform`,
`desktop`, `windowFrame`, `windowButtons`, `windowActive`, `windowMaximised`, `dark`, `hover`, `rotary`, `shape` and the
user's reduced-motion setting.

| Operation | Meaning |
|---|---|
| environment | The members the host gives. `windowFrame` is `"system"` here, or the own frame's once [asked for](#windows); a window's own may differ. |
| override environment (members) | Members that replace the host's for every window and snapshot after, such as another `platform` to preview its conventions. |
| on environment (environment) | The system's settings changed while the application runs. Every window already has the change and is drawn again. |

*Today*, native hosts give `platform`, `desktop`, `windowFrame`, `windowButtons` and the themes that apply; `dark`
and changes while running only on Linux, from the settings portal; and not reduced motion. The web host gives
`platform` (`"web"`), `desktop` (empty), `windowFrame` (`"system"`), `dark`, `hover` and reduced motion, and the themes
that apply; a page has no `windowButtons`.
