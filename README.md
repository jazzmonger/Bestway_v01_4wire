# Bestway V01 4-wire

![V01 egg-shaped Bestway controller](images/v01-egg-shaped-controller.png)

*V01 egg-shaped Bestway controller*

![V01 egg-shaped Bestway controller panel](images/v01-egg-shaped-controller-panel.png)

*V01 egg-shaped Bestway controller panel*

![Original ESP32 Wi-Fi board](images/original-wifi-board.jpg)

*Original ESP32 Wi-Fi board this firmware replaces*

Finally. An ESPHome-based implementation of the V01 V02 Bestway Costco spa replacing The insanely frustrating existing ESP inside the controller. It constantly disconnects and talks to the Chinese cloud Intermittently, if youre lucky. This is now completely local. Yes, it took me an entire day right after Christmas to do this, but it was worth it. All the other integrations were for older controllers with more wires, and/or not this one. The hardest part was the initialization sequence getting the controller to talk to the WiFi on boot up. A UART sniffer that I've used several times in the past proved its worth.  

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
