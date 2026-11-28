# Breeze tokens: values not taken directly from a source

Sources: invent.kde.org/plasma/breeze master: kstyle/breezemetrics.h, kstyle/breezehelper.cpp, colors/BreezeLight.colors, colors/BreezeDark.colors, kdecoration/breezedecoration.cpp, kdecoration/breezebutton.cpp, kdecoration/breeze.h. Mixes are plain RGB with frameIntensityBias 0.2, which is the source's fallback (breezehelper.cpp l.107).

- font.family / font.size: Noto Sans 10pt (13.33px) is the Plasma default from kdeglobals, not from the breeze repo. font.weightStrong 400: Breeze doesn't use bold for titles or default buttons.
- focus.width 1 / offset -1: Breeze has no separate focus ring. The control's own 1px outline turns Highlight (breezehelper.cpp l.709-711).
- button.height 34: derived as an 18px text line + 2x Button_MarginWidth (6) + 2x Frame_FrameWidth (2). Measured.
- button.fillHover = fill: hover changes only the pen (breezehelper.cpp l.709).
- button.fillPressed, button.border, button.accent.*: computed from the mix formulas (breezehelper.cpp l.693-702).
- button.shadow*, slider.thumbShadow*: Breeze draws a 1px shadow (renderButtonFrame / renderEllipseShadow). The shadow colour is not traced; blur 2, y 1, #00000033 are measured.
- slider.track: overlay(bg, fg@0.7) (breezehelper.cpp l.1094), assuming fg = WindowText and bg = Window. The real arguments are not traced, so this value is uncertain.
- slider.thumbWidth/Height 18: Slider_ControlThickness 20 inset by 1 on each side (breezehelper.cpp l.1177).
- input.height 30: derived as 18 + 2x LineEdit_FrameWidth (6). input.placeholder = ForegroundInactive (assumed). input.focusRing 0: the frame outline turns Highlight.
- textarea.height 96: chosen, because Breeze has no standard height.
- tabs.gap 0: tabs overlap by TabBar_TabOverlap 1. tabs.fillSelected = view background (assumed). tabs.fillHover = hover at alpha 0.2 (breezehelper.cpp l.1389). tabs.border = frame outline mix.
- tabs.style raised + indicator: Breeze joins the selected tab to the page frame and marks it with TabBar_ActiveEffectSize 3 in the accent colour.
- scrollbar.trackHover: a groove tint, chosen as text at alpha 0.06. Not traced.
- scrollbar.inset 6.5: the 8px thumb centred in ScrollBar_Extend 21 (derived).
- tooltip.border: derived as mix(bg, fg, 0.2). tooltip.shadow*: drawn by KWin/Plasma, not this repo; measured.
- dialog.width 420: measured, typical KMessageBox. dialog.border: the frame outline mix stands in for KWin's window outline colour (derived).
- dialog.shadow*: ShadowLarge main layer (breezedecoration.cpp l.89): offset 12, radius 48, opacity 0.8. The second layer is dropped.
- dialog.pad / footerPad 10, buttonGap 6: Layout_TopLevelMarginWidth / Layout_DefaultSpacing (breezemetrics.h l.45-47).
- dialog.defaultLast 0: QDialogButtonBox KdeLayout puts the affirmative button (the default) before Cancel. dialog.titleAlign start: KMessageBox text is left-aligned beside the icon.
- titlebar.height 26: derived as max(font height, button size 18) + smallSpacing 2 x (TopMargin 2 + BottomMargin 2). It depends on the font.
- titlebar.controlSize 18: buttonSize = 2 x gridUnit (font-dependent); the circle is drawn at 18x18 (breezebutton.cpp l.161). controlGap 4 = smallSpacing 2 x TitleBar_ButtonSpacing 2.
- titlebar.closeHover #e66670: ForegroundNegative #da4453 .lighter() at 150%, approximated. titlebar.closeHoverGlyph = title bar colour (breezebutton.cpp l.305-330).
- titlebar.controlFillHover = text colour: a solid circle in fontColor, with the glyph switching to the title bar colour (breezebutton.cpp l.376-381). Note that the contract keeps controlGlyph fixed.
- titlebar.traffic1-3: not applicable (round controls), so transparent.
- titlebar.border: none. Breeze title bars have no separator line.

## Changed from screenshots (Plasma 6 images from the KDE developer docs, 1x; see refs.json)
- button.height 30, was 34: border rows 233-262 in controls-button.webp, and 345-374 in promptdialogtextfield.webp.
- button.shadowBlur 0, shadowY 1, shadowColor #00000020: one shadow row under the border (#d0d0d0 on #eef0f2, #e0e0e0 on white) is about 12% black.
- input.border (light) #d4d4d4, was #c6c8c9: promptdialogtextfield.webp rows 306 and 335. input.height 30 confirmed.
- slider.track (light) #dcdedf, was #a7a8a9: controls-slider.webp groove. Dark #36393c is the same mix ratio (~0.1 text over window), derived.
- slider.fill / fillHover (light) #77c5ed, was #3daee9: sampled; it is accent at 0.7 over the window. Dark #3484af is that formula, derived.
- slider.thumbBorder (light) #d0d0d0: sampled. The 18px circle is confirmed.
- scrollbar.thumbColor #2326292b / #fcfcfc2b, was alpha 0x80: the thumb at rest in scrollabledialog.webp is #d9d9d9 on white, about 17% text. The 8px width is confirmed. scrollbar.inset 6.
- titlebar.fill #dee0e2 light / #292c30 dark, was the [WM] colour: Plasma 6 paints the title bar in the Header colour (sampled #dee0e2). Dark uses [Colors:Header] BackgroundNormal.
- titlebar.height 27, was 26: fill rows 1-27 under the 1px window outline.
- titlebar.controlGap 6, was 4: glyph centres 24-25px apart with 18px circles.
- scrollbar.thumbBorder #23262942 / #fcfcfc42: the thumb outline in scrollabledialog.webp is #c5c5c5 on white, about 26% text. Dark uses the same alpha.
- titlebar.controlGlyphHover = titlebar.fill: Breeze's hovered button is a solid text-coloured circle with the glyph in the title bar colour (breezebutton.cpp l.305-330).
- dialog.messageColor = text (#232629 / #fcfcfc), was ForegroundInactive: KMessageBox body text uses the normal window text colour.
- dialog.messageGap 10: Layout_TopLevelMarginWidth (breezemetrics.h l.45). In promptdialogtextfield.webp the field-to-button gap is ~9px.
- Round-3 tokens kept: input.textSize and tabs.fontSize 13.33 (Noto Sans 10pt); button.accent.fontWeight and dialog.buttonWeight 400 (Breeze never bolds the default button); dialog.footerBorder none; input.underlineInset has no effect while input.underline is 0.
- titlebar.controlsInset 4: smallSpacing 2 x TitleBar_SideMargin 2 (kdecoration/breeze.h l.34). This matches the ~5px from the close circle to the window edge, including the 1px outline.
