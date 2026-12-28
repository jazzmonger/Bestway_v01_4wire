# Bestway V01 4-wire

Yep, it was AI assist coded with the hand set off the hook so I could have a conversation with it literally all day long and direct it where it was going in all the wrong places.  But at least, unlike some other vibe coding "experts", I know what the heck I'm doing. Just look at my other repositories and you'll understand. Thank God though for Cursor AI, or now As it's called - Grok Build. 

![V01 egg-shaped Bestway controller](images/v01-egg-shaped-controller.png)

*V01 egg-shaped Bestway controller*

![V01 egg-shaped Bestway controller panel](images/v01-egg-shaped-controller-panel.png)

*V01 egg-shaped Bestway controller panel*

![Original ESP32 Wi-Fi board](images/original-wifi-board.jpg)

*Original ESP32 Wi-Fi board this firmware replaces Yeah, it's kind of mangled, but that's what happens when you figure this shit out. *

Finally. An ESPHome-based implementation of the V01 V02 Bestway Costco spa replacing the insanely frustrating existing ESP inside the controller. I added a high‑gain antenna and still it disconnected constantly from my Wi‑Fi network. As a bonus, it only talks to the Chinese cloud Intermittently, if youre lucky, and stays on for days on end because it disconnects so often even when the AP is right next to it. 
<img width="327" height="353" alt="image" src="https://github.com/user-attachments/assets/6ecb5ba9-5e45-4709-8fb5-1f7caad8f00f" />


That all ends w/ this project.  Its ESPHome and completely local. Yes, it took me the better part of a day right after Christmas to do this, but it was worth it. All the other integrations were for older controllers with more wires, and/or not this one. The hardest part was figuring out the initialization sequence getting the ESP32 to complete the handshake to the main controller on boot up. A dual line UART sniffer that I've used several times in the past proved its worth, once again.  See my other repository for that jewel. 

ESPHome firmware and Home Assistant Lovelace card for a Bestway Airjet V01 hot tub. A Seeed XIAO ESP32-C3 (But any ESP, even an ESP8266 should work) replaces the tub Wi-Fi module and talks Gizwits serial on RX/TX at 9600 8N1 over a 4-wire controller link.

<img width="439" height="579" alt="image" src="https://github.com/user-attachments/assets/43b4e4a1-7cdd-491b-8c73-1e10cb0c3746" />


## Layout

- `bestway-hot-tub.yaml` — ESPHome firmware
- `tub_edge_sniffer.h` — Gizwits UART decoder included by the YAML
- `www/bestway-hot-tub-card.js` — custom Lovelace card
- `www/bestway-hot-tub-card.yaml` — example card config with entity IDs
- `.cursor/rules/xiao-pin-mapping.mdc` — XIAO ESP32-C3 pad mapping
- `secrets.yaml.example` — placeholder secrets; copy to `secrets.yaml` and fill in local values

## Wiring

Controller wires - Be careful. Wiring here is important:

- Black: +5 V
- Yellow: ground
- White: D3/GPIO5, receive from the controller
- Red: D2/GPIO4, transmit to the controller

XIAO GPIOs are 3.3 V. Use a level shifter if either panel line is 5 V. Disconnect the original tub ESP32 before this firmware transmits.

## Home Assistant card

Copy `www/bestway-hot-tub-card.js` to Home Assistant `www/`, register `/local/bestway-hot-tub-card.js` as a Lovelace module, and add the card from `www/bestway-hot-tub-card.yaml`.
