# HA Van Bubble Level Card

A simple Home Assistant Lovelace card that combines the van's pitch and roll into one top-down circular bubble-level display.

![HA Van Bubble Level preview](images/bubble-level-preview.png)

## Features

- One circular, top-down display for pitch and roll together.
- The bubble moves towards the high side using the existing levelling-card sign convention: positive pitch moves it towards the front (top), and positive roll moves it towards the left.
- Centre represents 0° tilt.
- Concentric rings show tilt offset in degrees from the centre.
- The outside dial has 360° direction ticks.
- A tolerance boundary shows the configured pitch and roll limits. It appears as a circle when the two tolerances match and an ellipse when they differ, because the app exposes independent pitch and roll tolerances.
- Bubble is green when Home Assistant reports `Van Level Status` as `Level`, red when it reports `Not level`, and amber when readings are unstable or calibration is unavailable.
- Optional display of the numerical pitch and roll values.
- Updates the bubble position and values in place without rebuilding the card, avoiding image/indicator flicker.

## Default entities

| Purpose | Default entity ID |
|---|---|
| Pitch | `sensor.ha_van_level_and_motion_van_pitch` |
| Roll | `sensor.ha_van_level_and_motion_van_roll` |
| Level status | `sensor.ha_van_level_and_motion_van_level_status` |
| Pitch tolerance | `number.ha_van_level_and_motion_pitch_level_tolerance` |
| Roll tolerance | `number.ha_van_level_and_motion_roll_level_tolerance` |

The card uses the app's `Van Level Status` entity for bubble colour. If that entity is unavailable, it falls back to comparing pitch and roll against the two tolerance values.

## Install with HACS

1. In HACS, open the menu and choose **Custom repositories**.
2. Add this repository URL and select **Dashboard** as the category.
3. Download **HA Van Bubble Level**.
4. HACS should register the dashboard resource. If your dashboard uses YAML-managed resources, add `/hacsfiles/ha-van-bubble-level-card/ha-van-bubble-level-card.js` as a JavaScript module.
5. Add a Manual card using the example below.

## Example configuration

```yaml
type: custom:ha-van-bubble-level-card
title: Van Bubble Level
pitch_entity: sensor.ha_van_level_and_motion_van_pitch
roll_entity: sensor.ha_van_level_and_motion_van_roll
level_status_entity: sensor.ha_van_level_and_motion_van_level_status
pitch_tolerance_entity: number.ha_van_level_and_motion_pitch_level_tolerance
roll_tolerance_entity: number.ha_van_level_and_motion_roll_level_tolerance
scale_degrees: 5
show_values: true
show_status: true
invert_pitch: false
invert_roll: false
```

## Configuration options

| Option | Default | Description |
|---|---|---|
| `title` | `Van Bubble Level` | Card title |
| `pitch_entity` | Van Pitch entity above | Pitch sensor entity |
| `roll_entity` | Van Roll entity above | Roll sensor entity |
| `level_status_entity` | Van Level Status entity above | App-calculated `Level`, `Not level` or `Unstable` status |
| `pitch_tolerance_entity` | Pitch tolerance entity above | Pitch tolerance number entity |
| `roll_tolerance_entity` | Roll tolerance entity above | Roll tolerance number entity |
| `scale_degrees` | `5` | Radial scale from centre zero to edge; valid range 1–20 degrees |
| `show_values` | `true` | Show/hide numerical pitch and roll values |
| `show_status` | `true` | Show/hide the status label |
| `invert_pitch` | `false` | Reverse vertical bubble direction if the installed sensor convention requires it |
| `invert_roll` | `false` | Reverse horizontal bubble direction if the installed sensor convention requires it |
| `pitch_tolerance_default` | `1.0` | Fallback pitch tolerance if the configured entity is unavailable |
| `roll_tolerance_default` | `1.0` | Fallback roll tolerance if the configured entity is unavailable |

## How to read the display

- The centre is zero tilt.
- Bubble displacement direction shows the combined pitch/roll direction. With the app/card sign convention, positive pitch means front higher (bubble moves up) and positive roll means left side higher (bubble moves left). Use the inversion options only if your installed mounting orientation requires it.
- The concentric rings indicate degrees of tilt magnitude from the centre.
- The outer tick marks complete the 360° direction dial.
- The dashed tolerance boundary represents the separate pitch and roll limits. If both sliders have the same value, the boundary is a circle. If their values differ, it is an ellipse so that the displayed tolerance remains faithful to both settings.
- Green means the app reports level; red means not level; amber indicates unstable or not-yet-valid measurements.

The illustration is a visual aid, not a replacement for confirming that the vehicle is safely supported and stable before use.

## Related projects

- [HA Van Level and Motion app](https://github.com/RaoulSargent/ha-van-level-and-motion)
- [HA Van Security Card](https://github.com/RaoulSargent/ha-van-security-card)
- [HA Van Level & Ramp Helper](https://github.com/RaoulSargent/ha-van-level-card)
- [HA Van Tilt Card](https://github.com/RaoulSargent/ha-van-tilt-card)

## Development and issues

Please use the GitHub Issues tab to report bugs or request improvements. Include your Home Assistant version, card version, relevant entity IDs (without secrets), and browser console errors where possible.

## Licence

This project is licensed under the [MIT License](LICENSE).
