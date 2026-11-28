# WISE² Defense Armor Guard
Prototype architecture, not operational safety equipment.

CYD standard ESP32 has no LoRa radio. Use a separate supported Meshtastic node via BLE or verified serial interface; select US 915 MHz region for US operation. Do not assign UART pins until board schematic and existing peripherals are verified. Wi-Fi HTTPS is primary when available; optional cellular gateway and mesh are alternate transports. Mesh coverage is not guaranteed.

## Event contract
Each event has random event ID, device pseudonym, sequence, event type, timestamp, optional location with accuracy and age. Never broadcast child identity or location on public channels. Use private channel plus application-level authenticated encryption, per-family keys, replay protection and guardian authorization. No continuous audio capture. Distinguish queued, transmitted, delivered and guardian acknowledged. Deduplicate across transports. Explicit offline and stale-location indicators. No fabricated GPS coordinates.

## Acceptance gates
Verify chip and pinout; backup flash; compile; test touchscreen; pair approved radio; verify regional settings; test loss of Wi-Fi, mesh coverage, battery, duplicate messages, replay, unauthorized recipients, delayed delivery, guardian acknowledgement and escalation. Verify independent physical SOS and optional voice module before enabling. Keep simulated alerts isolated. Never rely on prototype for emergencies.
