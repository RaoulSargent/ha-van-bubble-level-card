# GitHub upload instructions — HA Van Bubble Level Card

Suggested repository name: `ha-van-bubble-level-card`

Suggested GitHub description: `A Home Assistant Lovelace bubble-level card combining van pitch and roll in a circular top-down display.`

Suggested GitHub topics (add these in the repository About settings):
- `home-assistant`
- `hacs`
- `lovelace`
- `bubble-level`
- `vehicle-leveling`
- `campervan`

## Upload

1. Create a **public, empty** GitHub repository named `ha-van-bubble-level-card`.
2. Extract this package and upload all its contents to the repository root (not the enclosing folder).
3. Commit and push to `main`.
4. Run the HACS validation workflow from Actions.
5. After validation passes, create a GitHub release tagged `v1.0.0`.

HACS category: **Dashboard**.

## Install in Home Assistant

In HACS → Custom repositories, add the GitHub repository URL and select Dashboard. Download the card. HACS normally registers the resource. If the dashboard is YAML-managed, use:

`/hacsfiles/ha-van-bubble-level-card/ha-van-bubble-level-card.js`

The example Lovelace card YAML is in `example-card.yaml`.
