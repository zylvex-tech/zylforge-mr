//! Digital twin engine — sensor mapping, time-series storage, and protocol bridges.
//!
//! Provides a local-first digital twin framework that maps physical sensor data
//! to virtual model state. Supports MQTT and OPC-UA protocol bridges for
//! industrial IoT integration, with a ring-buffer time-series store for
//! historical sensor data.
//!
//! ## Architecture
//! - `SensorMap`: defines which sensors feed which model properties
//! - `TimeSeriesStore`: ring-buffer storage for sensor readings over time
//! - `TwinState`: the current aggregated state of the digital twin
//! - `MqttBridge`: MQTT 3.1.1 client scaffold (connect, subscribe, publish)
//! - `OpcUaBridge`: OPC-UA client scaffold (connect, read, subscribe)
//!
//! All protocols are implemented as data-model + message-format layers.
//! Actual network I/O requires a Tokio runtime (not included in the kernel
//! to keep it synchronous). The daemon crate provides the async runtime.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A sensor reading with timestamp.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SensorReading {
    /// Sensor identifier.
    pub sensor_id: String,
    /// Reading value (SI units).
    pub value: f64,
    /// Unix timestamp in milliseconds.
    pub timestamp_ms: u64,
    /// Quality indicator: 0 = bad, 192 = good, 255 = uncertain (OPC-UA convention).
    pub quality: u8,
}

/// Sensor type classification.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SensorType {
    /// Temperature in Kelvin.
    Temperature,
    /// Pressure in Pascals.
    Pressure,
    /// Force in Newtons.
    Force,
    /// Displacement in meters.
    Displacement,
    /// Strain (dimensionless, με).
    Strain,
    /// Acceleration in m/s².
    Acceleration,
    /// Angular velocity in rad/s.
    AngularVelocity,
    /// Voltage in Volts.
    Voltage,
    /// Current in Amperes.
    Current,
    /// Custom sensor type.
    Custom,
}

/// A sensor definition in the digital twin.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SensorDef {
    /// Unique sensor identifier.
    pub id: String,
    /// Human-readable name.
    pub name: String,
    /// Sensor type.
    pub sensor_type: SensorType,
    /// Physical unit (e.g., "K", "Pa", "N", "m").
    pub unit: String,
    /// Minimum expected value.
    pub min_value: f64,
    /// Maximum expected value.
    pub max_value: f64,
    /// Sampling interval in milliseconds.
    pub sampling_interval_ms: u64,
    /// MQTT topic (if sourced from MQTT).
    pub mqtt_topic: Option<String>,
    /// OPC-UA node ID (if sourced from OPC-UA).
    pub opcua_node_id: Option<String>,
    /// Model property this sensor maps to (e.g., "temperature.kelvin", "displacement.x").
    pub model_property: String,
}

/// Mapping from sensor to model property with optional transform.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SensorMapping {
    /// Source sensor ID.
    pub sensor_id: String,
    /// Target model property path.
    pub model_property: String,
    /// Linear transform: output = scale * input + offset.
    pub scale: f64,
    /// Offset added after scaling.
    pub offset: f64,
    /// Smoothing factor (0 = no smoothing, 1 = instant). Exponential moving average.
    pub smoothing: f64,
}

impl Default for SensorMapping {
    fn default() -> Self {
        Self {
            sensor_id: String::new(),
            model_property: String::new(),
            scale: 1.0,
            offset: 0.0,
            smoothing: 0.0,
        }
    }
}

/// Ring-buffer time-series store for sensor readings.
///
/// Stores the last N readings per sensor. When full, the oldest reading
/// is overwritten (circular buffer).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimeSeriesStore {
    /// Maximum readings per sensor.
    capacity: usize,
    /// Per-sensor ring buffers.
    buffers: HashMap<String, Vec<SensorReading>>,
    /// Per-sensor write index (circular).
    write_indices: HashMap<String, usize>,
}

impl TimeSeriesStore {
    /// Create a new store with the given capacity per sensor.
    pub fn new(capacity: usize) -> Self {
        Self {
            capacity: capacity.max(1),
            buffers: HashMap::new(),
            write_indices: HashMap::new(),
        }
    }

    /// Push a reading into the store.
    pub fn push(&mut self, reading: SensorReading) {
        let buf = self
            .buffers
            .entry(reading.sensor_id.clone())
            .or_insert_with(|| Vec::with_capacity(self.capacity));
        let idx = self
            .write_indices
            .entry(reading.sensor_id.clone())
            .or_insert(0);

        if buf.len() < self.capacity {
            buf.push(reading);
        } else {
            buf[*idx] = reading;
        }
        *idx = (*idx + 1) % self.capacity;
    }

    /// Get the latest reading for a sensor.
    pub fn latest(&self, sensor_id: &str) -> Option<&SensorReading> {
        let buf = self.buffers.get(sensor_id)?;
        if buf.is_empty() {
            return None;
        }
        let idx = self.write_indices.get(sensor_id)?;
        // The last written is at idx - 1 (wrapping)
        let last = if *idx == 0 { buf.len() - 1 } else { *idx - 1 };
        buf.get(last)
    }

    /// Get all readings for a sensor (in chronological order).
    pub fn history(&self, sensor_id: &str) -> Vec<&SensorReading> {
        let buf = match self.buffers.get(sensor_id) {
            Some(b) => b,
            None => return vec![],
        };
        if buf.is_empty() {
            return vec![];
        }
        let idx = self.write_indices.get(sensor_id).copied().unwrap_or(0);
        if buf.len() < self.capacity {
            // Buffer not full yet — all entries are chronological
            return buf.iter().collect();
        }
        // Buffer full — reorder from oldest to newest
        let mut result = Vec::with_capacity(buf.len());
        for i in 0..buf.len() {
            let pos = (idx + i) % buf.len();
            result.push(&buf[pos]);
        }
        result
    }

    /// Get the number of stored readings for a sensor.
    pub fn count(&self, sensor_id: &str) -> usize {
        self.buffers.get(sensor_id).map_or(0, |b| b.len())
    }

    /// Get all sensor IDs in the store.
    pub fn sensor_ids(&self) -> Vec<String> {
        self.buffers.keys().cloned().collect()
    }

    /// Clear all data for a sensor.
    pub fn clear(&mut self, sensor_id: &str) {
        self.buffers.remove(sensor_id);
        self.write_indices.remove(sensor_id);
    }

    /// Clear all data.
    pub fn clear_all(&mut self) {
        self.buffers.clear();
        self.write_indices.clear();
    }

    /// Compute statistics for a sensor over its stored history.
    pub fn statistics(&self, sensor_id: &str) -> Option<TimeSeriesStats> {
        let buf = self.buffers.get(sensor_id)?;
        if buf.is_empty() {
            return None;
        }

        let mut min = f64::INFINITY;
        let mut max = f64::NEG_INFINITY;
        let mut sum = 0.0;
        let mut sum_sq = 0.0;
        let n = buf.len() as f64;

        for r in buf {
            min = min.min(r.value);
            max = max.max(r.value);
            sum += r.value;
            sum_sq += r.value * r.value;
        }

        let mean = sum / n;
        let variance = (sum_sq / n) - mean * mean;

        Some(TimeSeriesStats {
            count: buf.len(),
            min,
            max,
            mean,
            std_dev: variance.max(0.0).sqrt(),
            latest_timestamp_ms: self.latest(sensor_id).map(|r| r.timestamp_ms).unwrap_or(0),
        })
    }
}

/// Statistics computed over a time series.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimeSeriesStats {
    pub count: usize,
    pub min: f64,
    pub max: f64,
    pub mean: f64,
    pub std_dev: f64,
    pub latest_timestamp_ms: u64,
}

/// The aggregated state of the digital twin.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TwinState {
    /// Current sensor values (sensor_id → value).
    pub sensor_values: HashMap<String, f64>,
    /// Mapped model properties (property_path → value).
    pub model_properties: HashMap<String, f64>,
    /// Active alerts.
    pub alerts: Vec<TwinAlert>,
    /// Last update timestamp.
    pub last_update_ms: u64,
    /// Number of sensors reporting.
    pub active_sensor_count: usize,
}

/// An alert generated by the digital twin.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TwinAlert {
    /// Alert severity.
    pub severity: AlertSeverity,
    /// Sensor that triggered the alert.
    pub sensor_id: String,
    /// Human-readable message.
    pub message: String,
    /// Timestamp when the alert was generated.
    pub timestamp_ms: u64,
    /// Whether the alert has been acknowledged.
    pub acknowledged: bool,
}

/// Alert severity levels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AlertSeverity {
    Info,
    Warning,
    Critical,
}

/// Alert rule: triggers when a sensor value crosses a threshold.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AlertRule {
    /// Sensor to monitor.
    pub sensor_id: String,
    /// Alert severity when triggered.
    pub severity: AlertSeverity,
    /// Condition type.
    pub condition: AlertCondition,
    /// Threshold value.
    pub threshold: f64,
    /// Human-readable description.
    pub message: String,
    /// Whether this rule is active.
    pub enabled: bool,
}

/// Alert condition types.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub enum AlertCondition {
    /// Value exceeds threshold.
    Above,
    /// Value falls below threshold.
    Below,
    /// Absolute value of rate of change exceeds threshold.
    RateOfChange,
}

/// Digital twin engine: manages sensors, mappings, state, and alerts.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DigitalTwin {
    /// Sensor definitions.
    pub sensors: HashMap<String, SensorDef>,
    /// Sensor-to-model mappings.
    pub mappings: Vec<SensorMapping>,
    /// Time-series data store.
    pub store: TimeSeriesStore,
    /// Current twin state.
    pub state: TwinState,
    /// Alert rules.
    pub alert_rules: Vec<AlertRule>,
    /// Alert history.
    pub alert_history: Vec<TwinAlert>,
}

impl DigitalTwin {
    /// Create a new digital twin with the given time-series capacity.
    pub fn new(store_capacity: usize) -> Self {
        Self {
            sensors: HashMap::new(),
            mappings: Vec::new(),
            store: TimeSeriesStore::new(store_capacity),
            state: TwinState {
                sensor_values: HashMap::new(),
                model_properties: HashMap::new(),
                alerts: Vec::new(),
                last_update_ms: 0,
                active_sensor_count: 0,
            },
            alert_rules: Vec::new(),
            alert_history: Vec::new(),
        }
    }

    /// Register a sensor.
    pub fn add_sensor(&mut self, sensor: SensorDef) {
        self.sensors.insert(sensor.id.clone(), sensor);
    }

    /// Add a sensor-to-model mapping.
    pub fn add_mapping(&mut self, mapping: SensorMapping) {
        self.mappings.push(mapping);
    }

    /// Add an alert rule.
    pub fn add_alert_rule(&mut self, rule: AlertRule) {
        self.alert_rules.push(rule);
    }

    /// Ingest a sensor reading: store it, update state, check alerts.
    pub fn ingest(&mut self, reading: SensorReading) {
        let sensor_id = reading.sensor_id.clone();
        let raw_value = reading.value;
        let timestamp = reading.timestamp_ms;

        // Store the reading
        self.store.push(reading.clone());

        // Update sensor value in state
        self.state
            .sensor_values
            .insert(sensor_id.clone(), raw_value);
        self.state.last_update_ms = timestamp;
        self.state.active_sensor_count = self.state.sensor_values.len();

        // Auto-map raw sensor value to its own sensor_id property
        self.state
            .model_properties
            .entry(sensor_id.clone())
            .or_insert(raw_value);

        // Apply mappings to update model properties
        for mapping in &self.mappings {
            if mapping.sensor_id == sensor_id {
                let transformed = raw_value * mapping.scale + mapping.offset;

                // Apply smoothing (exponential moving average)
                let smoothed = if mapping.smoothing > 0.0 {
                    let prev = self
                        .state
                        .model_properties
                        .get(&mapping.model_property)
                        .copied()
                        .unwrap_or(transformed);
                    prev + mapping.smoothing * (transformed - prev)
                } else {
                    transformed
                };

                self.state
                    .model_properties
                    .insert(mapping.model_property.clone(), smoothed);
            }
        }

        // Check alert rules
        self.state.alerts.clear();
        for rule in &self.alert_rules {
            if !rule.enabled || rule.sensor_id != sensor_id {
                continue;
            }

            let triggered = match rule.condition {
                AlertCondition::Above => raw_value > rule.threshold,
                AlertCondition::Below => raw_value < rule.threshold,
                AlertCondition::RateOfChange => {
                    // Compute rate from last two readings
                    let history = self.store.history(&sensor_id);
                    if history.len() >= 2 {
                        let n = history.len();
                        let dt = (history[n - 1].timestamp_ms - history[n - 2].timestamp_ms) as f64
                            / 1000.0;
                        if dt > 0.0 {
                            let rate =
                                (history[n - 1].value - history[n - 2].value).abs() / dt;
                            rate > rule.threshold
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                }
            };

            if triggered {
                let alert = TwinAlert {
                    severity: rule.severity,
                    sensor_id: sensor_id.clone(),
                    message: rule.message.clone(),
                    timestamp_ms: timestamp,
                    acknowledged: false,
                };
                self.state.alerts.push(alert.clone());
                self.alert_history.push(alert);
            }
        }
    }

    /// Get the current value of a model property.
    pub fn get_property(&self, property: &str) -> Option<f64> {
        self.state.model_properties.get(property).copied()
    }

    /// Get statistics for a sensor.
    pub fn sensor_statistics(&self, sensor_id: &str) -> Option<TimeSeriesStats> {
        self.store.statistics(sensor_id)
    }

    /// Acknowledge an alert by index in the current state alerts.
    pub fn acknowledge_alert(&mut self, index: usize) {
        if let Some(alert) = self.state.alerts.get_mut(index) {
            alert.acknowledged = true;
        }
        // Also mark in history
        if let Some(alert) = self.state.alerts.get(index) {
            let msg = alert.message.clone();
            let ts = alert.timestamp_ms;
            for h in &mut self.alert_history {
                if h.message == msg && h.timestamp_ms == ts {
                    h.acknowledged = true;
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// MQTT bridge scaffold
// ---------------------------------------------------------------------------

/// MQTT 3.1.1 connection configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttConfig {
    /// Broker hostname or IP.
    pub host: String,
    /// Broker port (default 1883).
    pub port: u16,
    /// Client ID.
    pub client_id: String,
    /// Username (optional).
    pub username: Option<String>,
    /// Password (optional).
    pub password: Option<String>,
    /// Keep-alive interval in seconds.
    pub keep_alive_s: u16,
    /// Clean session flag.
    pub clean_session: bool,
    /// Topics to subscribe to.
    pub subscriptions: Vec<String>,
}

impl Default for MqttConfig {
    fn default() -> Self {
        Self {
            host: "localhost".into(),
            port: 1883,
            client_id: "zylforge-twin".into(),
            username: None,
            password: None,
            keep_alive_s: 60,
            clean_session: true,
            subscriptions: vec![],
        }
    }
}

/// MQTT message (received or to publish).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttMessage {
    /// Topic string.
    pub topic: String,
    /// Payload bytes.
    pub payload: Vec<u8>,
    /// QoS level (0, 1, or 2).
    pub qos: u8,
    /// Retain flag.
    pub retain: bool,
}

/// MQTT packet types for the wire protocol.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MqttPacketType {
    Connect,
    ConnAck,
    Publish,
    PubAck,
    Subscribe,
    SubAck,
    PingReq,
    PingResp,
    Disconnect,
}

/// Encode an MQTT CONNECT packet (3.1.1 protocol).
///
/// Returns the raw bytes to send to the broker.
pub fn mqtt_encode_connect(config: &MqttConfig) -> Vec<u8> {
    let mut packet = Vec::new();

    // Variable header: protocol name "MQTT", protocol level 4 (3.1.1)
    let protocol_name = b"MQTT";
    let protocol_level: u8 = 4;

    // Connect flags
    let mut flags: u8 = 0;
    if config.clean_session {
        flags |= 0x02;
    }
    if config.password.is_some() {
        flags |= 0x40;
    }
    if config.username.is_some() {
        flags |= 0x80;
    }

    // Keep alive
    let keep_alive = config.keep_alive_s;

    // Variable header
    let mut var_header = Vec::new();
    var_header.extend_from_slice(&[0x00, 0x04]); // Protocol name length
    var_header.extend_from_slice(protocol_name);
    var_header.push(protocol_level);
    var_header.push(flags);
    var_header.extend_from_slice(&keep_alive.to_be_bytes());

    // Payload: client ID
    let mut payload = Vec::new();
    let cid = config.client_id.as_bytes();
    payload.extend_from_slice(&(cid.len() as u16).to_be_bytes());
    payload.extend_from_slice(cid);

    // Optional username
    if let Some(ref user) = config.username {
        let ub = user.as_bytes();
        payload.extend_from_slice(&(ub.len() as u16).to_be_bytes());
        payload.extend_from_slice(ub);
    }

    // Optional password
    if let Some(ref pass) = config.password {
        let pb = pass.as_bytes();
        payload.extend_from_slice(&(pb.len() as u16).to_be_bytes());
        payload.extend_from_slice(pb);
    }

    // Fixed header: CONNECT = 0x10
    let remaining_len = var_header.len() + payload.len();
    packet.push(0x10);
    packet.extend_from_slice(&mqtt_encode_remaining_length(remaining_len));
    packet.extend_from_slice(&var_header);
    packet.extend_from_slice(&payload);

    packet
}

/// Encode an MQTT PUBLISH packet.
pub fn mqtt_encode_publish(topic: &str, payload: &[u8], qos: u8, retain: bool) -> Vec<u8> {
    let mut packet = Vec::new();

    let mut flags: u8 = 0x30; // PUBLISH
    if retain {
        flags |= 0x01;
    }
    flags |= (qos & 0x03) << 1;

    let topic_bytes = topic.as_bytes();
    let mut var_header = Vec::new();
    var_header.extend_from_slice(&(topic_bytes.len() as u16).to_be_bytes());
    var_header.extend_from_slice(topic_bytes);

    // For QoS > 0, add packet ID (we use 1 as default)
    if qos > 0 {
        var_header.extend_from_slice(&1u16.to_be_bytes());
    }

    let remaining_len = var_header.len() + payload.len();
    packet.push(flags);
    packet.extend_from_slice(&mqtt_encode_remaining_length(remaining_len));
    packet.extend_from_slice(&var_header);
    packet.extend_from_slice(payload);

    packet
}

/// Encode an MQTT SUBSCRIBE packet.
pub fn mqtt_encode_subscribe(topics: &[(&str, u8)]) -> Vec<u8> {
    let mut packet = Vec::new();

    // Fixed header: SUBSCRIBE = 0x82
    packet.push(0x82);

    let mut payload = Vec::new();
    for (topic, qos) in topics {
        let tb = topic.as_bytes();
        payload.extend_from_slice(&(tb.len() as u16).to_be_bytes());
        payload.extend_from_slice(tb);
        payload.push(*qos);
    }

    // Variable header: packet ID
    let var_header = 1u16.to_be_bytes();
    let remaining_len = var_header.len() + payload.len();
    packet.extend_from_slice(&mqtt_encode_remaining_length(remaining_len));
    packet.extend_from_slice(&var_header);
    packet.extend_from_slice(&payload);

    packet
}

/// Encode MQTT remaining length field (variable-length encoding).
fn mqtt_encode_remaining_length(mut len: usize) -> Vec<u8> {
    let mut result = Vec::new();
    loop {
        let mut byte = (len % 128) as u8;
        len /= 128;
        if len > 0 {
            byte |= 0x80;
        }
        result.push(byte);
        if len == 0 {
            break;
        }
    }
    result
}

/// Parse an MQTT PUBLISH packet payload from raw bytes.
///
/// Returns (topic, payload, qos) or an error string.
pub fn mqtt_decode_publish(data: &[u8]) -> Result<(String, Vec<u8>, u8), String> {
    if data.len() < 2 {
        return Err("MQTT packet too short".into());
    }

    let flags = data[0];
    let qos = (flags >> 1) & 0x03;
    let _retain = (flags & 0x01) != 0;

    // Decode remaining length
    let (remaining_len, header_size) = mqtt_decode_remaining_length(&data[1..])?;

    let payload_start = 1 + header_size;
    if payload_start + remaining_len > data.len() {
        return Err("MQTT packet truncated".into());
    }

    let body = &data[payload_start..payload_start + remaining_len];

    // Topic
    if body.len() < 2 {
        return Err("MQTT publish: no topic length".into());
    }
    let topic_len = u16::from_be_bytes([body[0], body[1]]) as usize;
    if body.len() < 2 + topic_len {
        return Err("MQTT publish: topic truncated".into());
    }
    let topic = String::from_utf8_lossy(&body[2..2 + topic_len]).to_string();

    let mut offset = 2 + topic_len;
    // Skip packet ID for QoS > 0
    if qos > 0 {
        offset += 2;
    }

    let payload = body[offset..].to_vec();

    Ok((topic, payload, qos))
}

/// Decode MQTT remaining length field.
fn mqtt_decode_remaining_length(data: &[u8]) -> Result<(usize, usize), String> {
    let mut multiplier = 1usize;
    let mut value = 0usize;
    let mut index = 0;

    loop {
        if index >= data.len() {
            return Err("MQTT remaining length: truncated".into());
        }
        let byte = data[index];
        value += (byte & 0x7F) as usize * multiplier;
        multiplier *= 128;
        index += 1;
        if byte & 0x80 == 0 {
            break;
        }
        if index > 4 {
            return Err("MQTT remaining length: too many bytes".into());
        }
    }

    Ok((value, index))
}

// ---------------------------------------------------------------------------
// OPC-UA bridge scaffold
// ---------------------------------------------------------------------------

/// OPC-UA connection configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpcUaConfig {
    /// Endpoint URL (e.g., "opc.tcp://localhost:4840").
    pub endpoint_url: String,
    /// Security policy (None, Basic256, Basic256Sha256).
    pub security_policy: String,
    /// Security mode (None, Sign, SignAndEncrypt).
    pub security_mode: String,
    /// Session name.
    pub session_name: String,
    /// Requested publishing interval in milliseconds.
    pub publishing_interval_ms: u32,
    /// Node IDs to monitor.
    pub monitored_nodes: Vec<String>,
}

impl Default for OpcUaConfig {
    fn default() -> Self {
        Self {
            endpoint_url: "opc.tcp://localhost:4840".into(),
            security_policy: "None".into(),
            security_mode: "None".into(),
            session_name: "ZylForge Twin".into(),
            publishing_interval_ms: 1000,
            monitored_nodes: vec![],
        }
    }
}

/// OPC-UA node ID types.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum OpcUaNodeId {
    /// Numeric node ID.
    Numeric(u32),
    /// String node ID.
    String(String),
    /// GUID node ID.
    Guid(String),
}

/// OPC-UA data value with status code.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpcUaDataValue {
    /// Node ID.
    pub node_id: OpcUaNodeId,
    /// Value as f64 (numeric types).
    pub value: f64,
    /// Status code (0 = Good).
    pub status_code: u32,
    /// Source timestamp.
    pub source_timestamp_ms: u64,
    /// Server timestamp.
    pub server_timestamp_ms: u64,
}

/// OPC-UA service node IDs (well-known).
pub const OPCUA_ROOT_FOLDER: u32 = 85;
pub const OPCUA_OBJECTS_FOLDER: u32 = 85;
pub const OPCUA_TYPES_FOLDER: u32 = 86;
pub const OPCUA_VIEWS_FOLDER: u32 = 87;

/// Encode an OPC-UA Hello message (connection handshake).
///
/// Returns the raw bytes for the OPC-UA Hello message.
pub fn opcua_encode_hello(endpoint_url: &str, max_message_size: u32) -> Vec<u8> {
    let url_bytes = endpoint_url.as_bytes();
    let url_len = url_bytes.len() as u32;

    // OPC-UA Hello: MessageType='HEL', ChunkType='F'
    let mut msg = Vec::new();
    msg.extend_from_slice(b"HEL");
    msg.push(b'F');

    // Message size placeholder (will be filled)
    let msg_size = 24 + url_len; // Fixed header + URL
    msg.extend_from_slice(&msg_size.to_le_bytes());

    // Protocol version (0)
    msg.extend_from_slice(&0u32.to_le_bytes());

    // Receive buffer size
    msg.extend_from_slice(&max_message_size.to_le_bytes());

    // Send buffer size
    msg.extend_from_slice(&max_message_size.to_le_bytes());

    // Max message size
    msg.extend_from_slice(&max_message_size.to_le_bytes());

    // Max chunk count
    msg.extend_from_slice(&1u32.to_le_bytes());

    // Endpoint URL length + URL
    msg.extend_from_slice(&url_len.to_le_bytes());
    msg.extend_from_slice(url_bytes);

    msg
}

/// Parse an OPC-UA Acknowledge message.
///
/// Returns (protocol_version, receive_buffer_size, send_buffer_size, max_message_size).
pub fn opcua_decode_acknowledge(data: &[u8]) -> Result<(u32, u32, u32, u32), String> {
    if data.len() < 28 {
        return Err("OPC-UA ACK too short".into());
    }

    // Verify message type
    if &data[0..3] != b"ACK" {
        return Err("OPC-UA: not an ACK message".into());
    }

    let protocol_version = u32::from_le_bytes([data[8], data[9], data[10], data[11]]);
    let recv_buf_size = u32::from_le_bytes([data[12], data[13], data[14], data[15]]);
    let send_buf_size = u32::from_le_bytes([data[16], data[17], data[18], data[19]]);
    let max_msg_size = u32::from_le_bytes([data[20], data[21], data[22], data[23]]);

    Ok((protocol_version, recv_buf_size, send_buf_size, max_msg_size))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn time_series_push_and_latest() {
        let mut store = TimeSeriesStore::new(10);
        store.push(SensorReading {
            sensor_id: "temp1".into(),
            value: 20.0,
            timestamp_ms: 1000,
            quality: 192,
        });
        store.push(SensorReading {
            sensor_id: "temp1".into(),
            value: 21.0,
            timestamp_ms: 2000,
            quality: 192,
        });

        let latest = store.latest("temp1").unwrap();
        assert!((latest.value - 21.0).abs() < 1e-10);
    }

    #[test]
    fn time_series_ring_buffer_overwrites() {
        let mut store = TimeSeriesStore::new(3);
        for i in 0..5 {
            store.push(SensorReading {
                sensor_id: "s1".into(),
                value: i as f64,
                timestamp_ms: i * 1000,
                quality: 192,
            });
        }

        assert_eq!(store.count("s1"), 3);
        let history = store.history("s1");
        assert_eq!(history.len(), 3);
        // Oldest should be 2, then 3, then 4
        assert!((history[0].value - 2.0).abs() < 1e-10);
        assert!((history[2].value - 4.0).abs() < 1e-10);
    }

    #[test]
    fn time_series_statistics() {
        let mut store = TimeSeriesStore::new(100);
        for i in 0..10 {
            store.push(SensorReading {
                sensor_id: "s1".into(),
                value: i as f64,
                timestamp_ms: i * 1000,
                quality: 192,
            });
        }

        let stats = store.statistics("s1").unwrap();
        assert_eq!(stats.count, 10);
        assert!((stats.min - 0.0).abs() < 1e-10);
        assert!((stats.max - 9.0).abs() < 1e-10);
        assert!((stats.mean - 4.5).abs() < 1e-10);
    }

    #[test]
    fn digital_twin_ingest_and_mapping() {
        let mut twin = DigitalTwin::new(100);
        twin.add_sensor(SensorDef {
            id: "thermo1".into(),
            name: "Workshop Thermometer".into(),
            sensor_type: SensorType::Temperature,
            unit: "K".into(),
            min_value: 200.0,
            max_value: 400.0,
            sampling_interval_ms: 1000,
            mqtt_topic: Some("factory/thermo1".into()),
            opcua_node_id: None,
            model_property: "temperature.kelvin".into(),
        });

        twin.add_mapping(SensorMapping {
            sensor_id: "thermo1".into(),
            model_property: "temperature.celsius".into(),
            scale: 1.0,
            offset: -273.15,
            smoothing: 0.0,
        });

        twin.ingest(SensorReading {
            sensor_id: "thermo1".into(),
            value: 300.0, // 300K
            timestamp_ms: 1000,
            quality: 192,
        });

        // Auto-mapped sensor value
        assert!((twin.get_property("thermo1").unwrap() - 300.0).abs() < 1e-10);
        // Mapped value: 300 - 273.15 = 26.85°C
        assert!((twin.get_property("temperature.celsius").unwrap() - 26.85).abs() < 0.01);
    }

    #[test]
    fn digital_twin_alerts() {
        let mut twin = DigitalTwin::new(100);
        twin.add_sensor(SensorDef {
            id: "pressure1".into(),
            name: "Hydraulic Pressure".into(),
            sensor_type: SensorType::Pressure,
            unit: "Pa".into(),
            min_value: 0.0,
            max_value: 10e6,
            sampling_interval_ms: 100,
            mqtt_topic: None,
            opcua_node_id: None,
            model_property: "pressure.pa".into(),
        });

        twin.add_alert_rule(AlertRule {
            sensor_id: "pressure1".into(),
            severity: AlertSeverity::Critical,
            condition: AlertCondition::Above,
            threshold: 5e6,
            message: "Pressure exceeds 5 MPa!".into(),
            enabled: true,
        });

        // Normal reading
        twin.ingest(SensorReading {
            sensor_id: "pressure1".into(),
            value: 3e6,
            timestamp_ms: 1000,
            quality: 192,
        });
        assert!(twin.state.alerts.is_empty());

        // Over-pressure reading
        twin.ingest(SensorReading {
            sensor_id: "pressure1".into(),
            value: 6e6,
            timestamp_ms: 2000,
            quality: 192,
        });
        assert_eq!(twin.state.alerts.len(), 1);
        assert_eq!(twin.state.alerts[0].severity, AlertSeverity::Critical);
        assert_eq!(twin.alert_history.len(), 1);
    }

    #[test]
    fn digital_twin_smoothing() {
        let mut twin = DigitalTwin::new(100);
        twin.add_sensor(SensorDef {
            id: "accel1".into(),
            name: "Accelerometer".into(),
            sensor_type: SensorType::Acceleration,
            unit: "m/s²".into(),
            min_value: -100.0,
            max_value: 100.0,
            sampling_interval_ms: 10,
            mqtt_topic: None,
            opcua_node_id: None,
            model_property: "accel.raw".into(),
        });

        twin.add_mapping(SensorMapping {
            sensor_id: "accel1".into(),
            model_property: "accel.smoothed".into(),
            scale: 1.0,
            offset: 0.0,
            smoothing: 0.5,
        });

        twin.ingest(SensorReading {
            sensor_id: "accel1".into(),
            value: 10.0,
            timestamp_ms: 100,
            quality: 192,
        });
        // First reading: smoothed = prev + 0.5 * (new - prev) = 10 + 0.5*(10-10) = 10
        assert!((twin.get_property("accel.smoothed").unwrap() - 10.0).abs() < 0.01);

        twin.ingest(SensorReading {
            sensor_id: "accel1".into(),
            value: 20.0,
            timestamp_ms: 200,
            quality: 192,
        });
        // Second: smoothed = 10 + 0.5*(20-10) = 15
        assert!((twin.get_property("accel.smoothed").unwrap() - 15.0).abs() < 0.01);
    }

    #[test]
    fn mqtt_connect_encoding() {
        let config = MqttConfig {
            client_id: "test-client".into(),
            ..Default::default()
        };
        let packet = mqtt_encode_connect(&config);
        // Should start with CONNECT packet type (0x10)
        assert_eq!(packet[0], 0x10);
        // Should contain "MQTT" protocol name
        assert!(windows_contains(&packet, b"MQTT"));
        // Should contain client ID
        assert!(windows_contains(&packet, b"test-client"));
    }

    #[test]
    fn mqtt_publish_encoding() {
        let packet = mqtt_encode_publish("factory/temp", b"25.5", 0, false);
        assert_eq!(packet[0] & 0xF0, 0x30); // PUBLISH packet type
        assert!(windows_contains(&packet, b"factory/temp"));
        assert!(windows_contains(&packet, b"25.5"));
    }

    #[test]
    fn mqtt_subscribe_encoding() {
        let packet = mqtt_encode_subscribe(&[("sensor/#", 1), ("alert/#", 0)]);
        assert_eq!(packet[0], 0x82); // SUBSCRIBE packet type
        assert!(windows_contains(&packet, b"sensor/#"));
        assert!(windows_contains(&packet, b"alert/#"));
    }

    #[test]
    fn mqtt_remaining_length_encoding() {
        // Test various lengths
        let encoded = mqtt_encode_remaining_length(0);
        assert_eq!(encoded, vec![0]);

        let encoded = mqtt_encode_remaining_length(127);
        assert_eq!(encoded, vec![127]);

        let encoded = mqtt_encode_remaining_length(128);
        assert_eq!(encoded, vec![0x80, 0x01]);

        let encoded = mqtt_encode_remaining_length(16383);
        assert_eq!(encoded, vec![0xFF, 0x7F]);

        let encoded = mqtt_encode_remaining_length(16384);
        assert_eq!(encoded, vec![0x80, 0x80, 0x01]);
    }

    #[test]
    fn opcua_hello_encoding() {
        let msg = opcua_encode_hello("opc.tcp://localhost:4840", 65536);
        assert_eq!(&msg[0..3], b"HEL");
        assert_eq!(msg[3], b'F');
        assert!(windows_contains(&msg, b"opc.tcp://localhost:4840"));
    }

    #[test]
    fn twin_state_serializes() {
        let twin = DigitalTwin::new(10);
        let json = serde_json::to_string(&twin).unwrap();
        let restored: DigitalTwin = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.store.sensor_ids().len(), 0);
    }

    fn windows_contains(haystack: &[u8], needle: &[u8]) -> bool {
        haystack
            .windows(needle.len())
            .any(|w| w == needle)
    }
}
