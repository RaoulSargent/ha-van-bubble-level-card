# Changelog

## 1.0.0

- Initial release of the HA Van Bubble Level Lovelace card.
- Combines pitch and roll into a single top-down circular bubble indicator.
- Displays a radial degree scale centred on zero.
- Displays the configured pitch/roll tolerance region (circle when tolerances match; ellipse when they differ).
- Bubble colour follows the app's Van Level Status entity, with a tolerance-based fallback.
- Optional pitch and roll numeric values.
- Updates the existing display in place to avoid flicker on entity updates.
- Uses the same positive pitch/roll directions as the Van Level & Ramp Helper card.
