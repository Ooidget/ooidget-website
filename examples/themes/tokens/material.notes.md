# material: tokens not taken directly from a source

Sheet: scratchpad themes/material3.json (verified against Material Web tokens v0_192 and material-components-android tokens.xml).

- button.* (default kind): M3 text button, as used in the basic dialog's action row (md-comp-text-button). padX 12 comes from the M3 spec page and is not in the tokens.
- button.fillHover / fillPressed: primary at 8% / 10% as #rrggbbaa (Android m3_sys_state hover 0.08, pressed 0.10). Translucent because the container is transparent.
- button.accent.fillHover / fillPressed: on-primary at 8% / 10% blended over primary.
- button.shadow*: 0. A filled button rises to elevation level1 on hover, but the contract has no hover shadow.
- button.textPressed: same as button.text. M3 does not change the label colour on press.
- font.size 14 / weightStrong 500: body-medium / label-large, the weight of buttons and tabs.
- slider.*: current Android slider (m3_comp_slider_*): 16dp track, 4x44 bar handle, 6dp gap. trackRadius 8 = half the track height (full corners). The 2dp inside corners near the handle cannot be expressed.
- slider.fillHover / thumbFillHover: same as rest. M3 changes neither colour on hover.
- slider.dot*: 0. The stop indicator at the track end has no token in the contract.
- input.*: filled text field. radius 4 applies to the top corners only (corner-extra-small-top); the contract has one radius.
- input.fillHover: on-surface at 8% blended over surface-container-highest.
- input.fillFocus: same as input.fill. M3 has no focus state layer on the field.
- input.border / borderWidth: none. The filled field has no outline.
- input.focusRing: 0. Focus is shown by the 2dp primary active indicator.
- textarea.height 80: computed from Material Web textarea rows=2 (8 + 16 label + 2x24 + 8). Not a token.
- tabs.fillHover: on-surface at 8% as #rrggbbaa. In M3 the selected tab's hover layer is primary, which the contract cannot express.
- tabs.padX 16: from the spec page.
- tabs.border: outline-variant, the 1dp divider under the strip. From the spec page; not in md-comp-primary-navigation-tab.
- scrollbar.*: M3 has no scrollbar. Android framework overlay indicator: 4dp thumb, no track, no arrows. The thumb colour is an approximation (light #00000042, dark #ffffff4d).
- tooltip.padX / padY 8 / 4: from the spec page, unverified (not in md-comp-plain-tooltip).
- input.textSize 16: body-large (md-comp-filled-text-field input-text-size); textfield/usage.webp confirms the value at 16dp.
- input.underlineInset 0: full-width active indicator, as in textfield/usage.webp.
- dialog.messageGap 24: M3 spec supporting text to actions 24dp (Material Web: content then actions padding 16 24 24); unverified exactly.
- dialog.width 336: measured from material-web docs/components/images/dialog/hero.webp (box 883 px at 2.625x = 336dp). M3 allows 280 to 560 (Material Web _dialog.scss).
- dialog.shadow*: level3 ambient layer (0 4px 8px 3px #00000026). The key layer (0 1px 3px #0000004d) is dropped, and the CSS strings come from the M3 design kit.
- dialog.footerPad 24: the actions padding is 16 top, 24 sides, 24 bottom (Material Web _dialog.scss); the contract has one number.
- titlebar.*: basic dialog has no title bar, so height 0 and controls none. fill, text and title size/weight copy the dialog and the small top app bar (title-large 22/400) for completeness; titlebar colours not listed are #00000000.
