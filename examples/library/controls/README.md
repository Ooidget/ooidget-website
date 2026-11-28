# controls

A library of code modules for controls, under the `controls` namespace. Components use them by their namespaced
names:

- `controls/drag` (drag.behaviour.js): a value dragged straight, or turned around the widget's centre.
- `controls/wheel` (wheel.behaviour.js): a value moved by the wheel.
- `controls/snap` (snap.behaviour.js): snapping, composed with any of them - it moves nothing itself, it constrains
  what the others make of an event: pulled toward the marks while moving, settled on one when let go.
- `controls/detents` (detents.js): the marks a value rests on, and how they pull - snap's, and the wheel's step.

```json
"behaviour": [{ "use": "controls/drag", "axis": "auto", "value": "volume" }, { "use": "controls/wheel", "value": "volume" },
              { "use": "controls/snap", "value": "volume", "steps": 11 }]
```

A host registers each module under its name (`controls/drag.behaviour`, `controls/wheel.behaviour`,
`controls/detents`); the modules import one another by relative path.

The components (`menu`, `grip`) read design tokens a host gives: `tokens.json` lists them, with defaults.
