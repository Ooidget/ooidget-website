# The controls' token contract

The controls in this folder (button, slider, text input, tabs, scrollbars, text area, tooltip, message dialog with its
title bar) draw everything from these tokens. A theme defines all of them, in the W3C Design Tokens format, one token
set per appearance (`<theme>-light`, `<theme>-dark`), and two themes in `$themes` select them: `Style/<theme>` and
`Mode/light` / `Mode/dark` (see tokens.json). Sizes are numbers in design units (CSS px at 1x). Colours are
`#rrggbb` or `#rrggbbaa`. Use `0` or `"#00000000"` for "none". Keywords are listed per token.

The values are the platform's own, measured from its published style source (cite each in the theme's notes file).

## system
| token | type | meaning |
|---|---|---|
| font.family | string | CSS font-family list: the platform font first, then web fallbacks |
| font.size | number | body text size |
| font.weight | number | body weight |
| font.weightStrong | number | weight of titles and default buttons |
| color.window | colour | the page (window) background behind the dialog |
| color.text | colour | primary text |
| color.textSecondary | colour | secondary text |
| color.accent | colour | accent |
| color.onAccent | colour | text on the accent |
| focus.color | colour | keyboard focus ring |
| focus.width | number | ring width |
| focus.offset | number | gap between the control's edge and the ring (negative: inside) |

## motion (how the platform eases its controls' changes)
| token | type | meaning |
|---|---|---|
| motion.hover, motion.press | number | ms: a fill's change into and out of hover, and press (0: at once) |
| motion.expand | number | ms: a part growing on hover - a scrollbar's thumb, its arrows fading in |
| motion.easing | string | the CSS easing function of all three |

## button (default kind, and button.accent.* for the accent / suggested / default-action kind)
| token | type | meaning |
|---|---|---|
| button.height, button.padX, button.radius, button.borderWidth | number | geometry |
| button.fontWeight | number | label weight |
| button.accent.fontWeight | number | the accent kind's label weight |
| button.fill, button.fillHover, button.fillPressed | colour | background per state |
| button.border | colour | border (top and sides) |
| button.borderBottom | colour | bottom edge colour (same as border when there is no distinct bottom edge) |
| button.text, button.textPressed | colour | label |
| button.shadowBlur, button.shadowY | number | drop shadow under the button (0: none) |
| button.shadowColor | colour | |
| button.accent.fill, .fillHover, .fillPressed, .border, .borderBottom, .text | colour | the accent kind |

## slider
| token | type | meaning |
|---|---|---|
| slider.trackHeight, slider.trackRadius | number | |
| slider.track, slider.fill, slider.fillHover | colour | unfilled track, filled part (rest, hover) |
| slider.thumbShape | "circle" \| "bar" | bar: a vertical pill (Material 3) |
| slider.thumbWidth, slider.thumbHeight | number | thumb size; its corners are round to the shorter side, so a wider than tall thumb is a horizontal capsule |
| slider.thumbFill, slider.thumbFillHover, slider.thumbBorder | colour | |
| slider.thumbBorderWidth | number | |
| slider.thumbShadowBlur, slider.thumbShadowY | number | |
| slider.thumbShadowColor | colour | |
| slider.dot, slider.dotHover, slider.dotPressed | number | diameter of an inner accent dot per state (0: none) |
| slider.dotColor | colour | |
| slider.gap | number | gap between the thumb and the track on both sides (Material 3; 0: none) |
| slider.ticks | number | how many tick dots along the travel (0: none) |
| slider.tickSize, slider.tickGap | number | a dot's diameter; its distance under the track |
| slider.tickColor | colour | |

## input (single line; the text area uses the same tokens)
| token | type | meaning |
|---|---|---|
| input.height, input.padX, input.radius, input.borderWidth | number | |
| input.fill, input.fillHover, input.fillFocus | colour | |
| input.border, input.borderFocus | colour | |
| input.underline, input.underlineFocus | number | bottom line thickness at rest / focused (0: none) |
| input.underlineColor, input.underlineColorFocus | colour | |
| input.underlineInset | number | the underline's inset from the field's sides (0: full width) |
| input.textSize | number | the field's text size |
| input.text, input.placeholder, input.caret | colour | |
| input.focusRing | number | 1: draw the focus ring around the field when focused, 0: the field's own border/underline shows focus |
| textarea.height | number | the text area's height |

## tabs
| token | type | meaning |
|---|---|---|
| tabs.style | "underline" \| "pill" \| "segmented" \| "raised" | how the selected tab is marked |
| tabs.height, tabs.padX, tabs.radius, tabs.gap | number | a tab's height, side padding, corner radius, space between tabs |
| tabs.trackFill | colour | the strip's / segmented control's background ("#00000000": none) |
| tabs.trackRadius, tabs.trackPad | number | the strip's corner radius and inner padding (segmented) |
| tabs.fill, tabs.fillHover, tabs.fillSelected | colour | tab background per state |
| tabs.text, tabs.textSelected | colour | |
| tabs.fontWeight, tabs.fontWeightSelected | number | |
| tabs.fontSize | number | the labels' size (the labels themselves are the `labels` state) |
| tabs.indicator | colour | the underline (underline style) |
| tabs.indicatorHeight, tabs.indicatorWidth | number | its thickness and width (0 width: the label's width) |
| tabs.border | colour | border of the selected tab (raised) or the strip's bottom divider |
| tabs.shadowBlur, tabs.shadowY | number | shadow of the selected segment/tab |
| tabs.shadowColor | colour | |
| tabs.separator | colour | a 1px line between tabs that are not selected ("#00000000": none) |
| tabs.separatorInset | number | its inset from the tab's top and bottom |

## scrollbar
| token | type | meaning |
|---|---|---|
| scrollbar.size | number | the bar's breadth (the space it takes) |
| scrollbar.thumb, scrollbar.thumbHover | number | the thumb's breadth at rest / hovered |
| scrollbar.thumbColor, scrollbar.thumbColorHover | colour | |
| scrollbar.track, scrollbar.trackHover | colour | the track's colour ("#00000000": overlay, none) |
| scrollbar.radius | number | the thumb's corner radius |
| scrollbar.inset | number | the thumb's distance from the bar's outer edge |
| scrollbar.arrows | number | 1: arrow buttons at the ends (shown on hover for Windows 11), 0: none |
| scrollbar.arrowColor | colour | |
| scrollbar.thumbBorder | colour | a 1px outline round the thumb ("#00000000": none) |

## tooltip
| token | type | meaning |
|---|---|---|
| tooltip.fill, tooltip.border, tooltip.text | colour | |
| tooltip.radius, tooltip.padX, tooltip.padY, tooltip.fontSize, tooltip.borderWidth | number | |
| tooltip.shadowBlur, tooltip.shadowY | number | |
| tooltip.shadowColor | colour | |

## menu (the context menu: a text field's Cut / Copy / Paste, and any behaviour's)
| token | type | meaning |
|---|---|---|
| menu.fill, menu.border | colour | its surface |
| menu.radius, menu.pad | number | its corners; the space above the first row and below the last |
| menu.shadowBlur, menu.shadowY | number | |
| menu.shadowColor | colour | |
| menu.row, menu.separatorHeight | number | a row's height; a separator's |
| menu.separatorInset | number | a separator's inset from the sides |
| menu.separatorColor | colour | |
| menu.itemInset, menu.itemGap, menu.itemRadius | number | the hover band: its inset from the sides, the gap between bands, its corners |
| menu.padX, menu.fontSize | number | a label's inset from the sides (the shortcut's from the right); their size |
| menu.hover | colour | the hover band |
| menu.text, menu.textHover, menu.textDisabled, menu.shortcut | colour | a label at rest, hovered, disabled; a shortcut |
| menu.openDuration, menu.closeDuration | number | ms: opening (eased in, by motion.easing), closing (faded out); 0: at once |
| menu.openOffset | number | how far above its place it slides in from while opening |

## dialog (a message dialog: title bar, icon, title, body, a row of buttons)
| token | type | meaning |
|---|---|---|
| dialog.width | number | |
| dialog.fill, dialog.border | colour | |
| dialog.radius, dialog.borderWidth, dialog.pad | number | |
| dialog.shadowBlur, dialog.shadowY | number | |
| dialog.shadowColor | colour | |
| dialog.titleSize, dialog.titleWeight | number | the message title |
| dialog.titleAlign | "start" \| "center" | |
| dialog.footerFill | colour | a band behind the buttons ("#00000000": none) |
| dialog.footerPad | number | |
| dialog.buttons | "end" \| "equal" \| "stack" | the button row: right-aligned at their own width, equal widths filling the row, or stacked full width (the default on top) |
| dialog.buttonGap | number | |
| dialog.buttonHeight, dialog.buttonRadius | number | the dialog's own buttons (an alert's are often taller and rounder than a button's) |
| dialog.textInset | number | the title's and message's inset from the dialog's sides (the buttons keep dialog.pad) |
| dialog.padTop | number | the space above the title |
| dialog.messageGap | number | the space between the message and the buttons |
| dialog.messageColor | colour | the message's text |
| dialog.buttonWeight | number | the default button's label weight |
| dialog.footerBorder | colour | a 1px line over the button band ("#00000000": none) |
| dialog.defaultLast | number | 1: the default button is the last (right) one, 0: the first (left) |
| titlebar.height | number | 0: the dialog has no title bar (an alert sheet) |
| titlebar.fill, titlebar.text | colour | |
| titlebar.titleAlign | "start" \| "center" | |
| titlebar.titleSize, titlebar.titleWeight | number | |
| titlebar.controls | "caption" \| "traffic" \| "round" \| "none" | Windows caption buttons (min, max, close at the right), macOS traffic lights (left), round buttons (KDE, GNOME), none |
| titlebar.controlSize, titlebar.controlGap | number | caption: a button's width (its height is the bar's); traffic/round: the diameter |
| titlebar.closeHover, titlebar.closeHoverGlyph | colour | the close button hovered |
| titlebar.controlFill, titlebar.controlFillHover, titlebar.controlGlyph | colour | the other buttons (round: their circle) |
| titlebar.controlGlyphHover | colour | their glyph while hovered |
| titlebar.controlsInset | number | traffic lights: the first one's distance from the left edge |
| titlebar.traffic1, titlebar.traffic2, titlebar.traffic3 | colour | traffic lights: close, minimise, zoom |
| titlebar.border | colour | the line under the title bar ("#00000000": none) |

## Rendering one control

`demo/themes-one.html?style=..&mode=..&c=ctl_dialog&state={"alert":true}` draws the message dialog as an alert alone
(title, message, buttons) at the theme's `dialog.width`; without `alert` it draws the window with every control.
Its `title`, `message`, `ok` and `cancel` state set the texts; an alert's message wraps, aligned as `dialog.titleAlign`.
