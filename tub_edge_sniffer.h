#pragma once

// Gizwits serial decoder for the Bestway Airjet V01 UART link.
//
//   UART1 RX  GPIO5  D3   listen for controller/tub frames, receive only
//   UART0 TX  GPIO4  D2   command 01 handshake, command 06 ACKs, command 07 heartbeats
//
// Frame: FF FF | len(2 BE) | cmd | SN | flags(2) | payload | checksum
// Length counts bytes from cmd through checksum.
// Checksum is the 8-bit sum of length through payload.
//
// D0 64-byte captures are a 9-byte cmd 04 ACK glued to a 55-byte cmd 05
// status report. This decoder splits on the length field, so both parts
// are decoded even when the idle closer concatenates them.
// MCU status-read replies on this AirJet V01 are 55-byte cmd 04 action 03
// frames, not cmd 03 or cmd 05. Those cmd 04 frames use the same status
// decoder as cmd 03 and cmd 05.

#include "esphome.h"

#include <cstring>
#include <string>
#include <vector>

namespace tub {

static const uint8_t CMD_MCU_INFO = 0x01;
static const uint8_t CMD_MCU_INFO_ACK = 0x02;
static const uint8_t CMD_CTRL = 0x03;
static const uint8_t CMD_CTRL_ACK = 0x04;
static const uint8_t CMD_REPORT = 0x05;
static const uint8_t CMD_REPORT_ACK = 0x06;
static const uint8_t CMD_PING = 0x07;
static const uint8_t CMD_PING_ACK = 0x08;
static const uint8_t CMD_WIFI_STATUS = 0x0D;
static const uint8_t CMD_WIFI_STATUS_ACK = 0x0E;

static const uint8_t P0_WRITE = 0x01;
static const uint8_t P0_READ = 0x02;
static const uint8_t P0_READ_ACK = 0x03;
static const uint8_t P0_REPORT = 0x04;

inline std::string to_hex(const uint8_t *data, size_t len) {
  std::string out;
  out.reserve(len * 3);
  char buf[4];
  for (size_t i = 0; i < len; i++) {
    snprintf(buf, sizeof(buf), "%s%02X", (i == 0) ? "" : " ", data[i]);
    out += buf;
  }
  return out;
}

// ESPHome log lines truncate around 512 bytes. Dump long frames in 16-byte
// slices so a 188-byte command 02 reply is logged in full.
inline void dump_full_hex(const char *tag, const char *kind, const uint8_t *data,
                          size_t len) {
  ESP_LOGI("tub", "%s %s FULL t=%lu bytes=%u", tag, kind,
           static_cast<unsigned long>(millis()), static_cast<unsigned>(len));
  for (size_t off = 0; off < len; off += 16) {
    const size_t n = (len - off > 16) ? 16 : (len - off);
    ESP_LOGI("tub", "%s %s HEX off=%03u %s", tag, kind,
             static_cast<unsigned>(off), to_hex(data + off, n).c_str());
  }
}

inline uint8_t checksum(const uint8_t *frame, size_t len) {
  uint16_t sum = 0;
  for (size_t i = 2; i + 1 < len; i++) {
    sum = static_cast<uint16_t>(sum + frame[i]);
  }
  return static_cast<uint8_t>(sum & 0xFF);
}

inline bool checksum_ok(const uint8_t *frame, size_t len) {
  return len >= 9 && checksum(frame, len) == frame[len - 1];
}

inline bool is_nine_byte_cmd(const uint8_t *frame, size_t len) {
  return len == 9 && frame[0] == 0xFF && frame[1] == 0xFF && frame[2] == 0x00 &&
         frame[3] == 0x05 && frame[6] == 0x00 && frame[7] == 0x00 &&
         checksum_ok(frame, len);
}

inline const char *cmd_name(uint8_t cmd) {
  switch (cmd) {
    case CMD_MCU_INFO:
      return "MCU info";
    case CMD_MCU_INFO_ACK:
      return "MCU info ACK";
    case CMD_CTRL:
      return "control";
    case CMD_CTRL_ACK:
      return "control ACK";
    case CMD_REPORT:
      return "status report";
    case CMD_REPORT_ACK:
      return "report ACK";
    case CMD_PING:
      return "heartbeat";
    case CMD_PING_ACK:
      return "heartbeat ACK";
    case CMD_WIFI_STATUS:
      return "WiFi status";
    case CMD_WIFI_STATUS_ACK:
      return "WiFi status ACK";
    case 0x29:
      return "MCU restart GAgent";
    case 0x2A:
      return "restart ACK";
    default:
      return "unknown";
  }
}

struct StatusFields {
  bool valid{false};
  bool power{false};
  bool celsius{false};
  bool locked{false};
  uint8_t flags0{0};
  uint8_t tset{0};
  uint8_t heat{0};
  uint8_t filter{0};
  uint8_t wave{0};
  uint8_t tnow{0};
  uint16_t ver{0};
  uint32_t faults{0};
};

struct WriteFields {
  bool valid{false};
  uint8_t flags[4]{0, 0, 0, 0};
  uint8_t vals[38]{};
  bool flag_power{false};
  bool flag_tunit{false};
  bool flag_tset{false};
  bool flag_heat{false};
  bool flag_filter{false};
  bool flag_wave{false};
  uint8_t byte13{0};
  bool power{false};
  bool celsius{false};
  uint8_t tset{0};
  uint8_t heat{0};
  uint8_t filter{0};
  uint8_t wave{0};
};

inline bool datapoint_flagged(const uint8_t flags[4], uint8_t id) {
  const uint8_t byte_from_end = static_cast<uint8_t>(id / 8);
  const uint8_t bit = static_cast<uint8_t>(id % 8);
  if (byte_from_end > 3) {
    return false;
  }
  return (flags[3 - byte_from_end] & (1u << bit)) != 0;
}

inline StatusFields decode_status_bytes(const uint8_t *st, size_t len) {
  StatusFields s;
  if (len < 45) {
    return s;
  }
  s.valid = true;
  s.flags0 = st[0];
  s.power = (st[0] & 0x01) != 0;
  s.celsius = (st[0] & 0x02) != 0;
  s.locked = (st[0] & 0x04) != 0;
  s.tset = st[1];
  s.heat = st[2];
  s.filter = st[3];
  s.wave = st[4];
  s.tnow = st[38];
  s.ver = static_cast<uint16_t>((st[39] << 8) | st[40]);
  s.faults = (static_cast<uint32_t>(st[41])) |
             (static_cast<uint32_t>(st[42]) << 8) |
             (static_cast<uint32_t>(st[43]) << 16) |
             (static_cast<uint32_t>(st[44]) << 24);
  return s;
}

inline WriteFields decode_write_payload(const uint8_t *payload, size_t len) {
  WriteFields w;
  // action(1) + attr_flags(4) + attr_vals(38)
  if (len < 43 || payload[0] != P0_WRITE) {
    return w;
  }
  w.valid = true;
  for (int i = 0; i < 4; i++) {
    w.flags[i] = payload[1 + i];
  }
  for (int i = 0; i < 38; i++) {
    w.vals[i] = payload[5 + i];
  }
  w.byte13 = w.vals[0];
  w.power = (w.vals[0] & 0x01) != 0;
  w.celsius = (w.vals[0] & 0x02) != 0;
  w.tset = w.vals[1];
  w.heat = w.vals[2];
  w.filter = w.vals[3];
  w.wave = w.vals[4];
  w.flag_power = datapoint_flagged(w.flags, 0);
  w.flag_tunit = datapoint_flagged(w.flags, 1);
  w.flag_tset = datapoint_flagged(w.flags, 8);
  w.flag_heat = datapoint_flagged(w.flags, 9);
  w.flag_filter = datapoint_flagged(w.flags, 10);
  w.flag_wave = datapoint_flagged(w.flags, 11);
  return w;
}

struct BusState {
  std::vector<uint8_t> rx;
  std::vector<uint8_t> burst;
  uint32_t last_rx_ms{0};
  uint32_t byte_count{0};
  uint32_t frame_count{0};
  uint32_t nine_count{0};
  uint32_t split_count{0};
  std::string last_raw;
  std::string last_frame;
  std::string last_cmd_name{"none"};
  uint8_t last_cmd{0};
  uint8_t last_sn{0};
  uint16_t last_len{0};
  uint16_t last_raw_len{0};
  uint8_t burst_frames{0};
  bool last_checksum_ok{false};
  bool last_nine{false};
};

struct Decoder {
  BusState d0;
  BusState d1;
  StatusFields status;
  WriteFields write;
  bool have_status{false};
  bool have_write{false};
  uart::UARTComponent *tx{nullptr};
  uint8_t heartbeat_sn{1};
  uint8_t handshake_sn{7};
  uint8_t control_sn{1};
  uint8_t wifi_status_sn{9};
  uint32_t last_heartbeat_ms{0};
  uint32_t last_handshake_ms{0};
  uint32_t last_wifi_status_ms{0};
  uint32_t handshake_ok_ms{0};
  uint32_t ack_count{0};
  uint32_t heartbeat_count{0};
  uint32_t wifi_status_count{0};
  uint8_t handshake_tries{0};
  bool handshake_ok{false};
  bool wifi_status_acked{false};
  bool status_read_sent{false};
  bool control_write_sent{false};
  bool status_reread_sent{false};
  bool boot_fahrenheit_sent{false};
  uint32_t status_read_ms{0};
  bool ha_status_refresh_pending{false};
  uint32_t last_ha_write_ms{0};
  uint32_t last_status_poll_ms{0};
  uint8_t ha_status_refresh_tries{0};
};

static const uint8_t DP_POWER = 0;
static const uint8_t DP_TUNIT = 1;
static const uint8_t DP_LOCK = 2;
static const uint8_t DP_TSET = 8;
static const uint8_t DP_HEAT = 9;
static const uint8_t DP_FILTER = 10;
static const uint8_t DP_WAVE = 11;
static const uint32_t HA_STATUS_REFRESH_MS = 120;
static const uint32_t HA_STATUS_REFRESH_RETRY_MS = 350;
static const uint8_t HA_STATUS_REFRESH_MAX_TRIES = 4;
static const uint32_t STATUS_POLL_INTERVAL_MS = 2000;

// Observed D1 command 07 spacing was about 62-73 s. GAgent also heartbeats
// after about 55 s of idle MCU traffic, so 60 s sits inside both ranges.
static const uint32_t HEARTBEAT_INTERVAL_MS = 60000;
static const uint32_t HEARTBEAT_FIRST_MS = 5000;
// Original module Wi-Fi status sample: FF FF 00 07 0D 09 00 00 0F 3A 66
static const uint32_t WIFI_STATUS_INTERVAL_MS = 60000;
static const uint8_t WIFI_STATUS_SN_FIRST = 0x09;
static const uint8_t WIFI_STATUS_HI = 0x0F;
static const uint8_t WIFI_STATUS_LO = 0x3A;
// Original tub ESP boot retries counted SN 07, 08, 09 about once per second.
// Keep incrementing until the controller answers with command 02.
// USB Serial JTAG logging is not readable until a few seconds after reset.
// Hold command 01 until then so the 188-byte command 02 dump is captured.
static const uint32_t HANDSHAKE_FIRST_MS = 5000;
static const uint32_t HANDSHAKE_RETRY_MS = 1000;
static const uint8_t HANDSHAKE_SN_FIRST = 0x07;
// After command 02 and command 0D/0E, ask the MCU for status. If no 52-byte
// status arrives within 30 s, write the current set temperature and read again.
static const uint32_t STATUS_READ_DELAY_MS = 200;
static const uint32_t CONTROL_WRITE_DELAY_MS = 30000;
static const uint32_t STATUS_REREAD_DELAY_MS = 500;
static const uint8_t CURRENT_TSET_F = 104;
// USB Serial JTAG logging is not readable until a few seconds after reset.
// Hold the command 03 probes until then so the capture can see GPIO5 replies.
static const uint32_t PROBE_EARLIEST_MS = 7000;

inline void send_report_ack(uint8_t sn);
inline void maybe_send_handshake();

inline Decoder &decoder() {
  static Decoder d;
  return d;
}

inline void publish_if(sensor::Sensor *s, float value) {
  if (s != nullptr && (!s->has_state() || s->state != value)) {
    s->publish_state(value);
  }
}

inline void publish_if(binary_sensor::BinarySensor *s, bool value) {
  if (s != nullptr && (!s->has_state() || s->state != value)) {
    s->publish_state(value);
  }
}

inline void publish_if(text_sensor::TextSensor *s, const std::string &value) {
  if (s != nullptr && (!s->has_state() || s->state != value)) {
    s->publish_state(value);
  }
}

inline void publish_if(switch_::Switch *s, bool value) {
  if (s != nullptr && s->state != value) {
    s->publish_state(value);
  }
}

inline void publish_if(number::Number *s, float value) {
  if (s != nullptr && (!s->has_state() || s->state != value)) {
    s->publish_state(value);
  }
}

struct Publishers {
  text_sensor::TextSensor *tunit{nullptr};
  sensor::Sensor *water_temp{nullptr};
  sensor::Sensor *target_temp{nullptr};
  sensor::Sensor *wave_level{nullptr};
  select::Select *bubbles_select{nullptr};
  binary_sensor::BinarySensor *power{nullptr};
  binary_sensor::BinarySensor *heater{nullptr};
  binary_sensor::BinarySensor *filter{nullptr};
  binary_sensor::BinarySensor *locked{nullptr};
  switch_::Switch *power_switch{nullptr};
  switch_::Switch *heat_switch{nullptr};
  switch_::Switch *filter_switch{nullptr};
  switch_::Switch *lock_switch{nullptr};
  number::Number *tset_number{nullptr};
  select::Select *tunit_select{nullptr};
};

inline Publishers &pubs() {
  static Publishers p;
  return p;
}

inline void set_temp_units(bool celsius) {
  // Keep the HA/ESPHome native unit at Fahrenheit. Switching the advertised
  // unit to Celsius makes HA convert the raw number a second time.
  (void) celsius;
  const char *unit = "°F";
  auto &p = pubs();
  if (p.water_temp != nullptr) {
    p.water_temp->set_unit_of_measurement(unit);
  }
  if (p.target_temp != nullptr) {
    p.target_temp->set_unit_of_measurement(unit);
  }
}

// Bubbles/wave field: 0=off, 50=low, 100=high. The MCU has reported 52
// after a low write, so any non-zero value below 100 maps to low.
inline uint8_t bubbles_level(uint8_t raw) {
  if (raw == 0) {
    return 0;
  }
  if (raw >= 100) {
    return 100;
  }
  return 50;
}

inline const char *bubbles_name(uint8_t raw) {
  const uint8_t level = bubbles_level(raw);
  if (level == 100) {
    return "High";
  }
  if (level == 50) {
    return "Low";
  }
  return "Off";
}

// Tunit Fahrenheit: publish the raw MCU number as °F.
// Tunit Celsius: convert C to F so HA stays on one display unit.
inline float display_temp_f(uint8_t raw, bool celsius) {
  if (!celsius) {
    return static_cast<float>(raw);
  }
  return static_cast<float>(raw) * 9.0f / 5.0f + 32.0f;
}

inline void publish_status(const StatusFields &s) {
  if (!s.valid) {
    return;
  }
  auto &p = pubs();
  // Status Tunit is flags0 bit 1. On the live 55-byte cmd 04 frame that is
  // byte 9. Write frames carry the same bit in packed control byte 13.
  set_temp_units(s.celsius);
  publish_if(p.water_temp, display_temp_f(s.tnow, s.celsius));
  publish_if(p.target_temp, display_temp_f(s.tset, s.celsius));
  publish_if(p.tunit, std::string(s.celsius ? "Celsius" : "Fahrenheit"));
  publish_if(p.power, s.power);
  publish_if(p.heater, s.heat != 0);
  publish_if(p.filter, s.filter != 0);
  publish_if(p.wave_level, bubbles_level(s.wave));
  publish_if(p.locked, s.locked);
  publish_if(p.power_switch, s.power);
  publish_if(p.heat_switch, s.heat != 0);
  publish_if(p.filter_switch, s.filter != 0);
  publish_if(p.lock_switch, s.locked);
  publish_if(p.tset_number, display_temp_f(s.tset, s.celsius));
  if (p.tunit_select != nullptr) {
    p.tunit_select->publish_state(s.celsius ? "Celsius" : "Fahrenheit");
  }
  if (p.bubbles_select != nullptr) {
    p.bubbles_select->publish_state(bubbles_name(s.wave));
  }
}

inline void publish_write(const WriteFields &w) {
  if (!w.valid) {
    return;
  }
  auto &p = pubs();
  // Byte 13 is the packed control byte: bit1 / value 0x02 = Celsius, 0x00 = Fahrenheit.
  if (w.flag_tunit || w.byte13 == 0x00 || w.byte13 == 0x02) {
    set_temp_units(w.celsius);
    publish_if(p.tunit, std::string(w.celsius ? "Celsius" : "Fahrenheit"));
  }
  if (w.flag_tset) {
    publish_if(p.target_temp, display_temp_f(w.tset, w.celsius));
  }
  if (w.flag_heat) {
    publish_if(p.heater, w.heat != 0);
  }
  if (w.flag_wave || w.wave == 0 || w.wave == 50 || w.wave == 100) {
    publish_if(p.wave_level, bubbles_level(w.wave));
    if (p.bubbles_select != nullptr) {
      p.bubbles_select->publish_state(bubbles_name(w.wave));
    }
  }
  if (w.flag_filter) {
    publish_if(p.filter, w.filter != 0);
  }
  if (w.flag_power) {
    publish_if(p.power, w.power);
  }
}

inline void decode_frame(BusState &bus, const char *tag, const uint8_t *frame,
                         size_t len) {
  bus.frame_count++;
  bus.burst_frames++;
  bus.last_len = static_cast<uint16_t>(len);
  bus.last_frame = to_hex(frame, len);
  bus.last_checksum_ok = checksum_ok(frame, len);
  bus.last_nine = is_nine_byte_cmd(frame, len);
  if (bus.last_nine) {
    bus.nine_count++;
  }

  const uint8_t cmd = (len >= 5) ? frame[4] : 0;
  const uint8_t sn = (len >= 6) ? frame[5] : 0;
  bus.last_cmd = cmd;
  bus.last_sn = sn;
  bus.last_cmd_name = cmd_name(cmd);

  ESP_LOGI("tub", "%s FRAME t=%lu bytes=%u cmd=%02X %s sn=%02X csum=%s hex: %s",
           tag, static_cast<unsigned long>(millis()),
           static_cast<unsigned>(len), cmd, bus.last_cmd_name.c_str(), sn,
           bus.last_checksum_ok ? "OK" : "BAD", bus.last_frame.c_str());
  if (len > 80) {
    dump_full_hex(tag, "RX", frame, len);
  }

  auto &d = decoder();

  if (!bus.last_checksum_ok || len < 9) {
    return;
  }

  const uint8_t *payload = frame + 8;
  const size_t payload_len = len - 9;

  if (cmd == CMD_MCU_INFO_ACK) {
    if (!d.handshake_ok) {
      d.handshake_ok_ms = millis();
    }
    d.handshake_ok = true;
    ESP_LOGI("tub", "%s HANDSHAKE cmd 02 ACK sn=%02X payload=%u", tag, sn,
             static_cast<unsigned>(payload_len));
  }

  if (cmd == CMD_WIFI_STATUS_ACK) {
    d.wifi_status_acked = true;
    ESP_LOGI("tub", "%s WIFI STATUS ACK cmd 0E sn=%02X", tag, sn);
  }

  // Cmd 03/05: original Gizwits status. Cmd 04 action 03: live MCU read ACK
  // with 45 status bytes (55-byte frame). 9-byte cmd 04 write ACKs stay out
  // because payload_len is 0.
  const bool status_cmd =
      (cmd == CMD_REPORT || cmd == CMD_CTRL ||
       (cmd == CMD_CTRL_ACK && payload_len >= 1 && payload[0] == P0_READ_ACK));
  if (status_cmd && payload_len >= 1 &&
      (payload[0] == P0_REPORT || payload[0] == P0_READ_ACK) &&
      payload_len >= 46) {
    StatusFields st = decode_status_bytes(payload + 1, payload_len - 1);
    if (st.valid) {
      const bool stale_during_refresh =
          d.ha_status_refresh_pending && d.have_status &&
          (st.power != d.status.power || st.celsius != d.status.celsius ||
           st.locked != d.status.locked || st.tset != d.status.tset ||
           st.heat != d.status.heat || st.filter != d.status.filter ||
           bubbles_level(st.wave) != bubbles_level(d.status.wave));
      if (stale_during_refresh) {
        ESP_LOGI("tub", "%s STATUS stale during HA refresh, keeping local state", tag);
      } else {
        d.status = st;
        d.have_status = true;
        d.ha_status_refresh_pending = false;
        d.ha_status_refresh_tries = 0;
        d.last_status_poll_ms = millis();
        publish_status(st);
      }
      ESP_LOGI("tub",
               "%s STATUS power=%d unit=%s lock=%d Tset=%u Tnow=%u heat=%u "
               "filter=%u wave=%u ver=%04X",
               tag, st.power, st.celsius ? "C" : "F", st.locked, st.tset, st.tnow,
               st.heat, st.filter, st.wave, st.ver);
      // Controller cmd 05 status: reply with cmd 06 ACK on D1, echoing SN.
      if (cmd == CMD_REPORT && d.handshake_ok) {
        send_report_ack(sn);
      }
    }
  }

  if (cmd == CMD_CTRL && payload_len >= 1 && payload[0] == P0_WRITE) {
    WriteFields w = decode_write_payload(payload, payload_len);
    if (w.valid) {
      d.write = w;
      d.have_write = true;
      publish_write(w);
      ESP_LOGI("tub",
               "%s WRITE byte13=%02X unit=%s flags=%02X%02X%02X%02X Tset=%u "
               "heat=%u filter=%u wave=%u",
               tag, w.byte13, w.celsius ? "C" : "F", w.flags[0], w.flags[1],
               w.flags[2], w.flags[3], w.tset, w.heat, w.filter, w.wave);
    }
  }
}

inline void extract_frames(BusState &bus, const char *tag) {
  size_t i = 0;
  uint8_t extracted = 0;
  while (i + 4 <= bus.rx.size()) {
    if (!(bus.rx[i] == 0xFF && bus.rx[i + 1] == 0xFF)) {
      i++;
      continue;
    }
    const uint16_t body =
        static_cast<uint16_t>((bus.rx[i + 2] << 8) | bus.rx[i + 3]);
    if (body < 5 || body > 256) {
      i++;
      continue;
    }
    const size_t total = static_cast<size_t>(4 + body);
    if (i + total > bus.rx.size()) {
      break;
    }
    decode_frame(bus, tag, bus.rx.data() + i, total);
    extracted++;
    i += total;
  }
  if (extracted > 1) {
    bus.split_count++;
    ESP_LOGI("tub", "%s split glued capture into %u frames", tag, extracted);
  }
  if (i > 0) {
    bus.rx.erase(bus.rx.begin(), bus.rx.begin() + static_cast<long>(i));
  }
}

inline void publish_raw_capture(BusState &bus, const char *tag) {
  if (bus.burst.empty()) {
    return;
  }
  bus.last_raw = to_hex(bus.burst.data(), bus.burst.size());
  bus.last_raw_len = static_cast<uint16_t>(bus.burst.size());
  ESP_LOGI("tub", "%s RX CAPTURE t=%lu bytes=%u frames=%u hex: %s", tag,
           static_cast<unsigned long>(millis()),
           static_cast<unsigned>(bus.last_raw_len), bus.burst_frames,
           bus.last_raw.c_str());
  if (bus.last_raw_len > 80) {
    dump_full_hex(tag, "CAPTURE", bus.burst.data(), bus.burst.size());
  }
  bus.burst.clear();
  bus.burst_frames = 0;
}

inline void feed_bus(BusState &bus, const char *tag, uart::UARTComponent *uart) {
  while (uart->available()) {
    uint8_t b = 0;
    if (!uart->read_byte(&b)) {
      break;
    }
    bus.rx.push_back(b);
    bus.burst.push_back(b);
    bus.last_rx_ms = millis();
    bus.byte_count++;
    if (bus.rx.size() > 320) {
      bus.rx.erase(bus.rx.begin());
    }
    if (bus.burst.size() > 320) {
      bus.burst.erase(bus.burst.begin());
    }
  }

  if (!bus.rx.empty()) {
    extract_frames(bus, tag);
  }

  if ((millis() - bus.last_rx_ms) >= 8) {
    if (!bus.rx.empty()) {
      extract_frames(bus, tag);
    }
    // Keep a partial Gizwits frame. Command 02 is 188 bytes and can pause
    // mid-frame longer than the 8 ms idle closer.
    bool waiting_for_frame = false;
    if (bus.rx.size() >= 4 && bus.rx[0] == 0xFF && bus.rx[1] == 0xFF) {
      const uint16_t body =
          static_cast<uint16_t>((bus.rx[2] << 8) | bus.rx[3]);
      const size_t total = static_cast<size_t>(4 + body);
      if (body >= 5 && body <= 256 && bus.rx.size() < total) {
        waiting_for_frame = true;
      }
    }
    if (!bus.rx.empty() && !waiting_for_frame) {
      ESP_LOGW("tub", "%s leftover t=%lu %u bytes hex: %s", tag,
               static_cast<unsigned long>(millis()),
               static_cast<unsigned>(bus.rx.size()),
               to_hex(bus.rx.data(), bus.rx.size()).c_str());
      if (bus.rx.size() > 80) {
        dump_full_hex(tag, "LEFTOVER", bus.rx.data(), bus.rx.size());
      }
      bus.rx.clear();
    }
    if (!waiting_for_frame) {
      publish_raw_capture(bus, tag);
    }
  }
}

inline void send_nine(uint8_t cmd, uint8_t sn) {
  auto &d = decoder();
  if (d.tx == nullptr) {
    return;
  }
  uint8_t frame[9] = {0xFF, 0xFF, 0x00, 0x05, cmd, sn, 0x00, 0x00, 0x00};
  frame[8] = checksum(frame, 9);
  d.tx->write_array(frame, 9);
  d.tx->flush();
  ESP_LOGI("tub", "D0 TX t=%lu cmd=%02X sn=%02X bytes=9 hex: %s",
           static_cast<unsigned long>(millis()), cmd, sn, to_hex(frame, 9).c_str());
  if (cmd == CMD_MCU_INFO) {
    ESP_LOGI("tub", "D0 TX CMD01 RAW t=%lu sn=%02X bytes=9 hex: %s",
             static_cast<unsigned long>(millis()), sn, to_hex(frame, 9).c_str());
  }
}

inline void send_frame(const uint8_t *frame, size_t len) {
  auto &d = decoder();
  if (d.tx == nullptr || frame == nullptr || len < 9) {
    return;
  }
  d.tx->write_array(frame, len);
  d.tx->flush();
  ESP_LOGI("tub", "D0 TX t=%lu cmd=%02X sn=%02X bytes=%u hex: %s",
           static_cast<unsigned long>(millis()), frame[4], frame[5],
           static_cast<unsigned>(len), to_hex(frame, len).c_str());
}

inline void send_status_read() {
  auto &d = decoder();
  uint8_t frame[10] = {0xFF, 0xFF, 0x00, 0x06, CMD_CTRL, d.control_sn,
                       0x00, 0x00, P0_READ, 0x00};
  frame[9] = checksum(frame, 10);
  send_frame(frame, 10);
  ESP_LOGI("tub", "D0 TX PROBE status-read action=02 sn=%02X", d.control_sn);
  d.control_sn = static_cast<uint8_t>(d.control_sn + 1);
  d.last_status_poll_ms = millis();
}

inline void apply_local_write(uint8_t datapoint, uint8_t value) {
  auto &d = decoder();
  if (!d.have_status) {
    return;
  }
  if (datapoint == DP_POWER) {
    d.status.power = value != 0;
    if (value) {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 | 0x01);
    } else {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 & ~0x01);
    }
  } else if (datapoint == DP_TUNIT) {
    d.status.celsius = value != 0;
    if (value) {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 | 0x02);
    } else {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 & ~0x02);
    }
  } else if (datapoint == DP_LOCK) {
    d.status.locked = value != 0;
    if (value) {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 | 0x04);
    } else {
      d.status.flags0 = static_cast<uint8_t>(d.status.flags0 & ~0x04);
    }
  } else if (datapoint == DP_TSET) {
    d.status.tset = value;
  } else if (datapoint == DP_HEAT) {
    d.status.heat = value;
  } else if (datapoint == DP_FILTER) {
    d.status.filter = value;
  } else if (datapoint == DP_WAVE) {
    d.status.wave = value;
  }
  d.status.valid = true;
  publish_status(d.status);
}

inline void set_datapoint_flag(uint8_t flags[4], uint8_t id) {
  const uint8_t byte_from_end = static_cast<uint8_t>(id / 8);
  const uint8_t bit = static_cast<uint8_t>(id % 8);
  if (byte_from_end > 3) {
    return;
  }
  flags[3 - byte_from_end] =
      static_cast<uint8_t>(flags[3 - byte_from_end] | (1u << bit));
}

inline uint8_t packed_control_byte() {
  auto &d = decoder();
  if (d.have_status) {
    return d.status.flags0;
  }
  return 0;
}

inline uint8_t mcu_temp_from_display_f(float display_f) {
  auto &d = decoder();
  float raw = display_f;
  if (d.have_status && d.status.celsius) {
    raw = (display_f - 32.0f) * 5.0f / 9.0f;
  }
  if (raw < 0.0f) {
    raw = 0.0f;
  }
  if (raw > 255.0f) {
    raw = 255.0f;
  }
  return static_cast<uint8_t>(raw + 0.5f);
}

// 52-byte command 03 action 01 write. Proven Tset write used this layout:
// FF FF 00 30 03 SN 00 00 01 [flags 4] [vals 38] CS
// Byte 13 is vals[0], the packed power/Tunit/lock byte.
inline void send_ctrl_write(uint8_t datapoint, uint8_t value) {
  auto &d = decoder();
  if (d.tx == nullptr) {
    ESP_LOGW("tub", "D0 TX cmd 03 write skipped, UART TX not ready");
    return;
  }
  uint8_t frame[52];
  memset(frame, 0, sizeof(frame));
  frame[0] = 0xFF;
  frame[1] = 0xFF;
  frame[2] = 0x00;
  frame[3] = 0x30;
  frame[4] = CMD_CTRL;
  frame[5] = d.control_sn;
  frame[8] = P0_WRITE;
  uint8_t flags[4] = {0, 0, 0, 0};
  set_datapoint_flag(flags, datapoint);
  for (int i = 0; i < 4; i++) {
    frame[9 + i] = flags[i];
  }
  uint8_t *vals = frame + 13;
  if (datapoint <= 7) {
    uint8_t packed = packed_control_byte();
    if (value) {
      packed = static_cast<uint8_t>(packed | (1u << datapoint));
    } else {
      packed = static_cast<uint8_t>(packed & ~(1u << datapoint));
    }
    vals[0] = packed;
  } else if (datapoint == DP_TSET) {
    vals[1] = value;
  } else if (datapoint == DP_HEAT) {
    vals[2] = value;
  } else if (datapoint == DP_FILTER) {
    vals[3] = value;
  } else if (datapoint == DP_WAVE) {
    vals[4] = value;
  }
  frame[51] = checksum(frame, 52);
  send_frame(frame, 52);
  ESP_LOGI("tub", "D0 TX CTRL write action=01 dp=%u val=%u sn=%02X", datapoint,
           value, d.control_sn);
  d.control_sn = static_cast<uint8_t>(d.control_sn + 1);
  apply_local_write(datapoint, value);
  d.ha_status_refresh_pending = true;
  d.ha_status_refresh_tries = 0;
  d.last_ha_write_ms = millis();
}

inline void set_power(bool on) { send_ctrl_write(DP_POWER, on ? 1 : 0); }
inline void set_tunit_celsius(bool celsius) {
  send_ctrl_write(DP_TUNIT, celsius ? 1 : 0);
}

// Boot default: command 03 action 01 Tunit write with byte 13 = 00 (Fahrenheit).
// Uses the rolling command 03 sequence number. Does not preserve other packed
// bits, so the tub comes up in Fahrenheit regardless of the previous unit.
inline void send_boot_fahrenheit() {
  auto &d = decoder();
  if (d.tx == nullptr) {
    ESP_LOGW("tub", "D0 TX boot Fahrenheit write skipped, UART TX not ready");
    return;
  }
  uint8_t frame[52];
  memset(frame, 0, sizeof(frame));
  frame[0] = 0xFF;
  frame[1] = 0xFF;
  frame[2] = 0x00;
  frame[3] = 0x30;
  frame[4] = CMD_CTRL;
  frame[5] = d.control_sn;
  frame[8] = P0_WRITE;
  uint8_t flags[4] = {0, 0, 0, 0};
  set_datapoint_flag(flags, DP_TUNIT);
  for (int i = 0; i < 4; i++) {
    frame[9 + i] = flags[i];
  }
  frame[13] = 0x00;  // byte 13: 00 = Fahrenheit, 02 = Celsius
  frame[51] = checksum(frame, 52);
  send_frame(frame, 52);
  ESP_LOGI("tub", "D0 TX boot Fahrenheit cmd 03 action=01 dp=1 byte13=00 sn=%02X",
           d.control_sn);
  d.control_sn = static_cast<uint8_t>(d.control_sn + 1);
}

inline void maybe_send_boot_fahrenheit() {
  auto &d = decoder();
  // After command 01 handshake completes and command 02 is received.
  if (!d.handshake_ok || d.boot_fahrenheit_sent) {
    return;
  }
  send_boot_fahrenheit();
  d.boot_fahrenheit_sent = true;
}
inline void set_panel_lock(bool on) { send_ctrl_write(DP_LOCK, on ? 1 : 0); }
inline void set_tset(float display_f) {
  send_ctrl_write(DP_TSET, mcu_temp_from_display_f(display_f));
}
inline void set_heater(bool on) { send_ctrl_write(DP_HEAT, on ? 1 : 0); }
inline void set_filter(bool on) { send_ctrl_write(DP_FILTER, on ? 1 : 0); }
inline void set_bubbles(uint8_t level) {
  send_ctrl_write(DP_WAVE, bubbles_level(level));
}
inline void set_bubbles_name(const std::string &name) {
  if (name == "High") {
    set_bubbles(100);
  } else if (name == "Low") {
    set_bubbles(50);
  } else {
    set_bubbles(0);
  }
}

inline void send_tset_write() {
  auto &d = decoder();
  send_ctrl_write(DP_TSET, CURRENT_TSET_F);
  ESP_LOGI("tub", "D0 TX PROBE tset-write action=01 Tset=%u", CURRENT_TSET_F);
  (void) d;
}

inline void maybe_refresh_status_after_ha_write() {
  auto &d = decoder();
  if (!d.ha_status_refresh_pending) {
    return;
  }
  const uint32_t wait_ms =
      (d.ha_status_refresh_tries == 0) ? HA_STATUS_REFRESH_MS : HA_STATUS_REFRESH_RETRY_MS;
  if ((millis() - d.last_ha_write_ms) < wait_ms) {
    return;
  }
  send_status_read();
  d.ha_status_refresh_tries = static_cast<uint8_t>(d.ha_status_refresh_tries + 1);
  d.last_ha_write_ms = millis();
  ESP_LOGI("tub", "D0 TX status-read after HA control write try=%u",
           static_cast<unsigned>(d.ha_status_refresh_tries));
  if (d.ha_status_refresh_tries >= HA_STATUS_REFRESH_MAX_TRIES) {
    d.ha_status_refresh_pending = false;
  }
}

inline void maybe_poll_status() {
  auto &d = decoder();
  if (!d.handshake_ok || !d.have_status || d.ha_status_refresh_pending) {
    return;
  }
  const uint32_t now = millis();
  if (d.last_status_poll_ms != 0 && (now - d.last_status_poll_ms) < STATUS_POLL_INTERVAL_MS) {
    return;
  }
  send_status_read();
}

inline void maybe_send_status_probe() {
  auto &d = decoder();
  if (!d.handshake_ok || !d.wifi_status_acked) {
    return;
  }
  const uint32_t now = millis();
  if (now < PROBE_EARLIEST_MS) {
    return;
  }
  if (!d.status_read_sent) {
    send_status_read();
    d.status_read_sent = true;
    d.status_read_ms = now;
    return;
  }
  if (d.status_read_sent && !d.control_write_sent && !d.have_status &&
      (now - d.status_read_ms) >= CONTROL_WRITE_DELAY_MS) {
    send_tset_write();
    d.control_write_sent = true;
    d.status_read_ms = now;
    return;
  }
  if (d.control_write_sent && !d.status_reread_sent &&
      (now - d.status_read_ms) >= STATUS_REREAD_DELAY_MS) {
    send_status_read();
    d.status_reread_sent = true;
    ESP_LOGI("tub", "D0 TX PROBE status-reread after Tset write");
  }
}

inline void send_report_ack(uint8_t sn) {
  send_nine(CMD_REPORT_ACK, sn);
  decoder().ack_count++;
}

inline void maybe_send_handshake() {
  auto &d = decoder();
  if (d.handshake_ok) {
    return;
  }
  const uint32_t now = millis();
  if (d.handshake_tries == 0 && now < HANDSHAKE_FIRST_MS) {
    return;
  }
  if (d.last_handshake_ms != 0 && (now - d.last_handshake_ms) < HANDSHAKE_RETRY_MS) {
    return;
  }
  // Original tub ESP retries counted SN 07, 08, 09, ... about once per second:
  // FF FF 00 05 01 07 00 00 0D
  // FF FF 00 05 01 08 00 00 0E
  // FF FF 00 05 01 09 00 00 0F
  if (d.handshake_tries == 0) {
    d.handshake_sn = HANDSHAKE_SN_FIRST;
  }
  send_nine(CMD_MCU_INFO, d.handshake_sn);
  d.handshake_sn = static_cast<uint8_t>(d.handshake_sn + 1);
  d.last_handshake_ms = now;
  d.handshake_tries++;
}

inline void send_wifi_status() {
  auto &d = decoder();
  uint8_t frame[11] = {0xFF, 0xFF, 0x00, 0x07, CMD_WIFI_STATUS, d.wifi_status_sn,
                       0x00, 0x00, WIFI_STATUS_HI, WIFI_STATUS_LO, 0x00};
  frame[10] = checksum(frame, 11);
  send_frame(frame, 11);
  ESP_LOGI("tub", "D0 TX CMD0D WiFi status t=%lu sn=%02X status=%02X%02X hex: %s",
           static_cast<unsigned long>(millis()), d.wifi_status_sn, WIFI_STATUS_HI,
           WIFI_STATUS_LO, to_hex(frame, 11).c_str());
  d.wifi_status_sn = static_cast<uint8_t>(d.wifi_status_sn + 1);
}

inline void maybe_send_wifi_status() {
  auto &d = decoder();
  // Send command 0D only after command 02 handshake completes.
  if (!d.handshake_ok) {
    return;
  }
  const uint32_t now = millis();
  if (d.last_wifi_status_ms != 0 &&
      (now - d.last_wifi_status_ms) < WIFI_STATUS_INTERVAL_MS) {
    return;
  }
  send_wifi_status();
  d.last_wifi_status_ms = now;
  d.wifi_status_count++;
}

inline void maybe_send_heartbeat() {
  auto &d = decoder();
  // Wait for command 02 before any command 07 heartbeat.
  if (!d.handshake_ok) {
    return;
  }
  const uint32_t now = millis();
  const uint32_t wait_ms =
      (d.heartbeat_count == 0) ? HEARTBEAT_FIRST_MS : HEARTBEAT_INTERVAL_MS;
  if (d.last_heartbeat_ms != 0 && (now - d.last_heartbeat_ms) < wait_ms) {
    return;
  }
  if (d.last_heartbeat_ms == 0 && now < HEARTBEAT_FIRST_MS) {
    return;
  }
  send_nine(CMD_PING, d.heartbeat_sn);
  d.heartbeat_sn = static_cast<uint8_t>(d.heartbeat_sn + 1);
  d.last_heartbeat_ms = now;
  d.heartbeat_count++;
}

inline void poll(uart::UARTComponent *d0, uart::UARTComponent *d1_tx) {
  auto &d = decoder();
  d.tx = d1_tx;
  feed_bus(d.d0, "D1", d0);
  maybe_send_handshake();
  maybe_send_boot_fahrenheit();
  maybe_send_status_probe();
  maybe_refresh_status_after_ha_write();
  maybe_poll_status();
  maybe_send_wifi_status();
  maybe_send_heartbeat();
}

}  // namespace tub
