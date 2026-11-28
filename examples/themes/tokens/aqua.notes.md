# aqua tokens (macOS 26 Tahoe): values not taken directly from a source

Refs: Apple HIG illustrations, listed in scratchpad themes/refs/aqua/refs.json. Abbreviations used below:
- ALERT = alert-macos@2x.png. Drawn at about 1.34 px/pt, from its 348px width taken as the 260pt NSAlert width; title and body text agree.
- TABS = tab-views-top@2x.png, at about 1.5 px/pt.
- SLIDER = sliders-labels@2x.png, 2x.
- TIP = offering-help-macos-tooltip-help-tag@2x.png. Exactly 2x: the traffic-light pitch is 40px.
- FIELD = text-fields-clipped-text@2x.png, about 2x.

The pixel scales are estimates: the HIG images are illustrations, not screenshots.

## Taken directly from a source
- Font sizes: HIG Typography.
- color.accent #0088ff (light) / #0091ff (dark): HIG Color (macOS 26 palette). SLIDER pixels show #0088ff. ALERT draws #007aff (older blue), which I did not use.
- button.height 28: WebKit ButtonMac.mm "large" cell; ALERT measures 27.
- scrollbar.*: Chromium native_theme_mac.mm. There is no Tahoe scroller image, so these are unchanged.

## Measured from the references
- color.window #ffffff / #252524: TABS window fill.
- button.radius 14: pill (height/2). See the report for radius-follows-height.
- button.padX 16, fontWeight 500: ALERT. The weight is judged by eye.
- button.fill #00000014 / #ffffff16: ALERT secondary #d6d6d6 on #e8e8e8, and #2e2e2f on #1a1a1b, converted to alpha.
- button.border none: ALERT buttons have no border.
- button.text #000000 / #ffffff: ALERT.
- button.fillPressed, button.accent.fillPressed: chosen. No reference shows a pressed state.
- slider.trackHeight 6, trackRadius 3: SLIDER, 12px track.
- slider.track #00000012 / #ffffff2c: SLIDER #e6e6e6 on #f7f7f7, and #594e49 on #362b26, converted to alpha.
- slider.thumb*: SLIDER. The real thumb is a 24x19 capsule; I set a 20 circle because the contract has no horizontal capsule.
- slider.thumbFill #ffffff / #e6e8e9: SLIDER.
- slider.thumbShadow: SLIDER soft halo, blur 8.
- input.height 21, borderWidth 0.5 (1px at 2x), radius 0: FIELD.
- input.border #00000048 / #ffffff21: FIELD #b1b1b1 on #f7f7f7, and #483e3d on #2c211f.
- input.fill #ffffff0d (dark): FIELD.
- input.padX 5: FIELD.
- tabs.*: TABS (strip 25pt converted with the TABS scale).
  - height 24, trackPad 5, padX 18, radius 12, trackRadius 17.
  - trackFill #f3f3f3 / #393938, fillSelected #dedede / #656565, text #000000 / #e8e8e8.
  - border: the glass rim, as alpha.
  - fillHover: chosen.
- tooltip.*: TIP.
  - fill #e2e4e6 / #262626, border #d7d7d7 / #464646.
  - radius 2, padX 7, padY 2.5 (19pt tall box).
  - shadow blur 3, y 1.
- dialog.*: ALERT, converted with the ALERT scale.
  - width 260, fill #e8e8e8 / #1a1a1b, radius 26 (estimated from the corner curve).
  - border: white glass rim, #ffffff / #ffffff40.
  - buttons stacked with the default on top (defaultLast 0), buttonGap 7, titleAlign start.
  - pad 16 is the button inset. The title inset is 22.
  - shadow: estimated.
- titlebar.traffic1-3 #fd5e56 #fcbb2e #28c63f: TIP. This is the real-coloured window; ALERT draws its lights grey (stylised: an inactive window) and TABS draws them pastel.
- titlebar.controlSize 12, controlGap 8: TIP (24px circles, 40px pitch).
- titlebar.controlFill: ALERT's grey inactive lights (#a7a7a7 on #c4c4c4) as alpha.
- titlebar.fill: TABS window.

- slider.thumbWidth 24, thumbHeight 19: SLIDER capsule thumb (48x38px).
- slider.ticks 9, tickSize 2, tickGap 4: SLIDER dots at a 99px pitch, 4px across, 8px under the track.
- slider.tickColor #00000042 / #ffffff51: SLIDER #b7b7b7 on #f7f7f7, and #766b66 on #362b26, as alpha.
- tabs.separator #0000000a / #0000001a, separatorInset 5: TABS #e9e9e9 on #f3f3f3, and #333333 on #393938; inset is 8px at 1.5 px/pt.
- dialog.buttonHeight 28, buttonRadius 14: ALERT capsules (36px at 1.34 px/pt = 27).
- dialog.textInset 22: ALERT title x 595 against dialog x 566 (29px).
- titlebar.controlsInset 17: TIP first light at 35px from the window edge.
- titlebar.controlGlyphHover: chosen.
- scrollbar.thumbBorder none: Chromium draws none on the overlay thumb.

- dialog.padTop 20: ALERT title top 31px below the dialog edge (about 23pt), less the line's ascent.
- dialog.messageGap 2: ALERT has about 18pt from the message to the buttons; the component already reserves a second message line (about 16pt).
- dialog.messageColor #000000d9 / #ffffffd9: ALERT message is near-black, not secondary grey.
- dialog.buttonWeight 500, button.accent.fontWeight 500: ALERT "Primary" is medium, judged by eye.
- dialog.footerBorder none: ALERT has no line.
- input.textSize 13, tabs.fontSize 13, input.underlineInset 0: macOS body size; no underline.

## Not measurable (kept or chosen)
- titlebar.height 32: chosen. The references only show toolbar windows: TIP light centre 23pt from the top, ALERT about 31pt.
- titlebar.titleSize, titleWeight: kept. No reference shows a window title.
- titlebar.closeHoverGlyph, controlGlyph: kept or chosen.
- focus.*: kept (3px accent at 50%). No reference shows focus.
- textarea.height 96: chosen.
- color.text, color.textSecondary: AppKit label colours, kept.
