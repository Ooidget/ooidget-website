# adwaita tokens: values not taken directly from a source

Source sheet: themes/gnome.json, which was verified against the libadwaita 1.6.0 stylesheet. Colours that the sheet gives as currentColor alpha are written as fg + alpha (#000000xx light, #ffffffxx dark).

- font.family / font.size: Cantarell 11pt (14.67px). This comes from GNOME's font setting; libadwaita's CSS does not set it.
- All light-mode colours of the form "currentColor N%" (button, input, tabs, slider track, scrollbar, titlebar controls, textSecondary/placeholder) are #000000 at N x 0.8. The light fg is rgba(0,0,0,.8), so color-mix gives that alpha. Confirmed by screenshot: the button fill in libadwaita docs buttons-raised.png is alpha 20/255 = 8%, not 10%. The alert-dialog.png Cancel button and the tab-bar.png selected tab confirm the same 8%.
- color.textSecondary: fg at the .dim-label opacity (55%), so #00000070 light (55% x 0.8) and #ffffff8c dark.
- focus.color: accent_color at 50%. libadwaita 1.6 computes accent_color with oklab (light: min(l,.5); dark: max(l,.85) on #3584e4). #0461be / #81d0ff are my approximate conversions.
- button.accent.fillHover: #3584e4 with a white 10% overlay = #4990e7 (computed).
- button.accent.fillPressed: #3584e4 with a black 20% overlay = #2a6ab6 (computed).
- slider.trackHeight 4: the trough thickness is not set in the fetched _scale.scss lines; 4 is the usual rendered value.
- slider.fillHover: the highlight hover overlay is currentColor 10%. currentColor there is accent_fg white, so the result is #4990e7.
- slider.thumbFill dark: white 80% mixed over view_bg #1e1e1e = #d2d2d2 (computed).
- slider.thumbShadow: one layer, 0 2px 4px at 20%. The 1px ring at 10% is mapped to thumbBorder.
- textarea.height 120: chosen. GtkTextView has no fixed size.
- tabs.style "pill": an AdwTabBar tab is a filled rounded rectangle with no underline. padX 4 is the tab's 4px padding.
- tabs.gap 0: not in the CSS; AdwTabBar lays tabs out in code.
- tabs.trackPad 6: the tab box's vertical padding.
- tabs.border: the strip's inset bottom line, which uses the header bar shade colour.
- scrollbar.size 14 and scrollbar.inset 3: derived from the 7px trough margin and the -6px slider margin, approximate. libadwaita scrollbars are overlay scrollbars and take no layout space.
- scrollbar.trackHover: transparent. The hovered trough colour was not sourced.
- dialog.width 372: AdwAlertDialog's width is set in code, not CSS. Measured 372 in libadwaita docs alert-dialog.png (1x).
- dialog.pad 24: the side padding.
- dialog.padTop 32: .message-area padding-top (_message-dialog.scss).
- dialog.messageGap 21: .message-area padding-bottom 9 + .response-area padding-top 12 (_message-dialog.scss).
- dialog.messageColor = fg: in alert-dialog.png the body is full-strength text, not dimmed.
- dialog.buttonWeight / button.accent.fontWeight 700: every libadwaita button is bold (_buttons.scss font-weight: bold).
- input.textSize / tabs.fontSize 14.67: the body font size. input.underlineInset is unused (no underline).
- dialog.buttonHeight 44 / dialog.buttonRadius 12: _message-dialog.scss gives min-height 24 + padding 10px 20px and radius 12; alert-dialog.png measures 154x44.
- dialog.textInset 24: the .heading-bin/.body side padding (_message-dialog.scss).
- tabs.separator: measured in tab-bar.png at #e0e0e1 on white (about 12% black, = headerbar shade) and #4d4d51 on #2e2e32 dark (about 15% white).
- tabs.separatorInset 3: measured in tab-bar.png, where the separator runs y70-97 in a 34px tab at y67-100.
- scrollbar.thumbBorder none: libadwaita defines scrollbar_outline_color, but its use on the thumb was not verified.
- slider.ticks 0: libadwaita scales have no ticks by default.
- titlebar.controlsInset 12: unused; there are no traffic lights.
- dialog.border: light uses the shadow stack's 1px ring at 5%; dark uses the window outline rgba(255,255,255,.07).
- dialog.shadow: the stack is reduced to one layer, the 0 3px 20px layer at 5%.
- dialog.titleSize 20 / titleWeight 800: the .title-2 class; _typography.scss was not fetched. The ink height in alert-dialog.png (19px, ascender to descender) is consistent with 20px (measured).
- titlebar.*: height 0 (alert dialogs have no title bar). The other titlebar values are GNOME's window header bar and controls. Window controls have no distinct close-hover colour, so closeHover is the normal hover. traffic1-3 do not apply and are set to #00000000.
