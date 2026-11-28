# cupertino (iOS 26, Liquid Glass): tokens not taken directly from a source

Target is iOS 26, matched to Apple HIG images (list: scratchpad themes/refs/cupertino/refs.json). The HIG images are
stylised mockups, not device screenshots. alert-ios and segmented-controls-calendar-new-event are drawn at ~1.364 px/pt
(a 393pt iPhone scaled to 536px). sliders-no-tick-marks is a 2x illustration. text-fields-clipped-text is a schematic
and was not used. Colours were sampled over each image's own background, which the glass blends with.

- color.accent, button.accent.fill, slider.fill, focus.color, input.caret: iOS 26 systemBlue #0088ff / #0091ff (HIG Color page). The alert's primary button samples #0081f9 / #099aff because of the glass tint.
- color.window: the dimmed page behind the alert in alert-ios (#cdcdd1 / #0a0a0a).
- focus.width 3, offset 2: measured halo from iOS 17; there is no iOS 26 image.
- button.radius 17: capsule (height/2), as the alert-ios buttons are.
- button.text: label colour, matching alert-ios "Secondary".
- button.fill: tertiarySystemFill. Over the alert's #ebebec it gives the sampled #dadadc.
- button.height 34, padX 12: iOS 17 measurement, not re-measured for iOS 26.
- button.*Hover, *Pressed: iOS has no hover. Pressing dims the label to 30%.
- slider.trackHeight 6, trackRadius 3: sliders-no-tick-marks (12px at 2x). Framework7's iOS theme (master) also uses 6.
- slider.track: #0000000f light (#e8e8e8 over #f7f7f7), #ffffff2e dark (white at 18% over the image's tinted background).
- slider.thumbWidth 25, thumbHeight 17: a horizontal capsule measured on sliders-no-tick-marks (49x34px at 2x). Framework7's iOS theme uses 38x24 instead.
- slider.thumbShadow* 6 / 1: tuned against the same image.
- dialog.buttonHeight 48, buttonRadius 24: alert-ios buttons, 65px at 1.364 px/pt, capsules.
- dialog.pad 14 (button row sides), textInset 22 (title and message), footerPad 12 (below the buttons): alert-ios.
- dialog.padTop 22, messageGap 4: alert-ios (title cap top at 26pt; message to buttons about 26pt, but the component already reserves a second message line).
- dialog.messageColor #3e3e3f / #c7c7c7: darkest/lightest message pixels in alert-ios / ~dark.
- dialog.buttonWeight 600, button.accent.fontWeight 600, button.fontWeight 600: the alert-ios button labels are semibold.
- tabs.fontSize 13: segmented labels in segmented-controls-calendar-new-event.
- dialog.border dark #5a5a5a at 1: softened to match the faint rim in alert-ios~dark.
- slider.thumbFill: #ffffff / #e5e7e9 sampled. It is glass in reality.
- slider.thumbShadow*: estimated from the soft edge in the image.
- input.*: no iOS 26 image exists. Values come from the iOS 17/18 sheet (radius 5, hairline border) and are unverified for iOS 26.
- input.focusRing 0: a focused field shows only the caret.
- textarea.height 120: chosen, because UITextView has no default height.
- tabs.height 24, trackPad 4, trackRadius 16, radius 12: the control is 32pt tall (44px in the image), the selected segment is inset about 3.7pt, and both are capsules.
- tabs.trackFill #e3e3e8 / #313136, fillSelected #ffffff / #6c6c71: sampled over #f2f2f7 / #1c1c1e.
- tabs.fontWeight 600 for both states: both labels look semibold in the image.
- tabs.border none: the image shows no separators.
- tabs.shadow*: faint #0000000f, estimated.
- scrollbar.*: no iOS 26 image. Flutter Cupertino values: 3pt thumb, inset 3, #00000059 / #ffffff80.
- scrollbar.size 9: a 3pt thumb plus a 3pt margin on each side. The bar is an overlay.
- tooltip.*: iOS has no tooltip. These are the edit-menu callout values measured for iOS 17; there is no usable iOS 26 image.
- dialog.width 296, radius 37, buttonGap 8: measured on alert-ios at 1.364 px/pt.
- dialog.fill #ebebec / #1a1a1a: the glass sampled over the dimmed page.
- dialog.border #ffffff at 1.5 light: the glass rim sampled at the top edge. The real rim is a gradient.
- dialog.shadow*: blur 40, y 16, estimated from the halo around the alert.
- dialog.titleAlign start, buttons equal, defaultLast 1: from alert-ios (left-aligned title, two equal capsules, Primary on the right).
- titlebar.height 0, controls none: an alert has no title bar. The other titlebar.* tokens mirror the alert title.
