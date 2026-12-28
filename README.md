# Bestway V01 4-wire

ESPHome firmware and Home Assistant Lovelace card for a Bestway Airjet V01 hot tub. A Seeed XIAO ESP32-C3 replaces the tub Wi-Fi module and talks Gizwits serial at 9600 8N1 over a 4-wire controller link.

## Layout

- `bestway-hot-tub.yaml` — ESPHome firmware
- `tub_edge_sniffer.h` — Gizwits UART decoder included by the YAML
- `www/bestway-hot-tub-card.js` — custom Lovelace card
- `www/bestway-hot-tub-card.yaml` — example card config with entity IDs
- `.cursor/rules/xiao-pin-mapping.mdc` — XIAO ESP32-C3 pad mapping
- `secrets.yaml.example` — placeholder secrets; copy to `secrets.yaml` and fill in local values

## Wiring

Controller wires:

- Black: +5 V
- Yellow: ground
- White: D3/GPIO5, receive from the controller
- Red: D2/GPIO4, transmit to the controller

XIAO GPIOs are 3.3 V. Use a level shifter if either panel line is 5 V. Disconnect the original tub ESP32 before this firmware transmits.

## Home Assistant card

Copy `www/bestway-hot-tub-card.js` to Home Assistant `www/`, register `/local/bestway-hot-tub-card.js` as a Lovelace module, and add the card from `www/bestway-hot-tub-card.yaml`.
