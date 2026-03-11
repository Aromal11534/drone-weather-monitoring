/*
 * ═══════════════════════════════════════════════════════════════
 *  AeroSense — Weather Monitoring & Gas Alert System
 *  ESP32 (NodeMCU) Firmware
 * ═══════════════════════════════════════════════════════════════
 *
 *  Sensors:
 *    - MQ-2   (Analog) → LPG, Smoke, Hydrogen detection
 *    - MQ-135 (Analog) → CO2, NH3, Benzene, NOx detection
 *    - MQ-6   (Analog) → LPG, Methane, Butane detection
 *    - DHT22  (Digital) → Temperature & Humidity (for calibration)
 *
 *  Data flow: Read sensors → Push JSON to Supabase REST API
 *
 *  Libraries required (install via Arduino Library Manager):
 *    - DHT sensor library by Adafruit
 *    - ArduinoJson by Benoit Blanchon
 *    - HTTPClient (built-in for ESP32)
 *    - WiFi (built-in for ESP32)
 * ═══════════════════════════════════════════════════════════════
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ═══════════════════════════════════════════════════════════
//  CONFIGURATION — UPDATE THESE VALUES
// ═══════════════════════════════════════════════════════════

// WiFi credentials
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Supabase credentials
const char* SUPABASE_URL  = "https://your-project-id.supabase.co";
const char* SUPABASE_KEY  = "your-anon-key-here";

// ═══════════════════════════════════════════════════════════
//  PIN DEFINITIONS
// ═══════════════════════════════════════════════════════════

#define MQ2_PIN    34    // Analog input - MQ-2 sensor
#define MQ135_PIN  35    // Analog input - MQ-135 sensor
#define MQ6_PIN    32    // Analog input - MQ-6 sensor
#define DHT_PIN     4    // Digital input - DHT22 sensor
#define LED_PIN     2    // Built-in LED for status

// ═══════════════════════════════════════════════════════════
//  SENSOR CONFIG
// ═══════════════════════════════════════════════════════════

#define DHT_TYPE      DHT22
#define SEND_INTERVAL 5000   // milliseconds between readings
#define ADC_RESOLUTION 4095.0 // ESP32 12-bit ADC

// Analog-to-meaningful-value scaling
// These raw analog readings (0-4095) are sent directly;
// the backend handles calibration and gas concentration math.
// However, we apply basic voltage scaling for consistency.
#define V_REF 3.3

DHT dht(DHT_PIN, DHT_TYPE);

// ═══════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════

unsigned long lastSendTime = 0;
int successCount = 0;
int failCount = 0;

// ═══════════════════════════════════════════════════════════
//  SETUP
// ═══════════════════════════════════════════════════════════

void setup() {
  Serial.begin(115200);
  delay(100);

  Serial.println();
  Serial.println("═══════════════════════════════════════");
  Serial.println("  AeroSense ESP32 Weather Monitor");
  Serial.println("═══════════════════════════════════════");

  // LED setup
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // Initialize DHT22
  dht.begin();
  Serial.println("[OK] DHT22 initialized");

  // Configure ADC
  analogReadResolution(12);    // 12-bit resolution (0-4095)
  analogSetAttenuation(ADC_11db); // Full 0-3.3V range

  Serial.println("[OK] ADC configured (12-bit, 0-3.3V)");

  // Connect to WiFi
  connectWiFi();
}

// ═══════════════════════════════════════════════════════════
//  MAIN LOOP
// ═══════════════════════════════════════════════════════════

void loop() {
  // Reconnect WiFi if dropped
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[!] WiFi disconnected, reconnecting...");
    connectWiFi();
  }

  unsigned long now = millis();
  if (now - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = now;
    readAndSend();
  }
}

// ═══════════════════════════════════════════════════════════
//  WIFI CONNECTION
// ═══════════════════════════════════════════════════════════

void connectWiFi() {
  Serial.print("[..] Connecting to WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
    // Blink LED while connecting
    digitalWrite(LED_PIN, !digitalRead(LED_PIN));
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.print("[OK] Connected! IP: ");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH);
  } else {
    Serial.println();
    Serial.println("[FAIL] WiFi connection failed!");
    digitalWrite(LED_PIN, LOW);
  }
}

// ═══════════════════════════════════════════════════════════
//  SENSOR READING & DATA PUSH
// ═══════════════════════════════════════════════════════════

void readAndSend() {
  // ── Read MQ sensors (raw analog values) ──
  // Average multiple samples for stability
  float mq2_raw = 0, mq135_raw = 0, mq6_raw = 0;
  const int SAMPLES = 10;

  for (int i = 0; i < SAMPLES; i++) {
    mq2_raw   += analogRead(MQ2_PIN);
    mq135_raw += analogRead(MQ135_PIN);
    mq6_raw   += analogRead(MQ6_PIN);
    delay(5);
  }

  mq2_raw   /= SAMPLES;
  mq135_raw /= SAMPLES;
  mq6_raw   /= SAMPLES;

  // ── Read DHT22 ──
  float temperature = dht.readTemperature();
  float humidity    = dht.readHumidity();

  // Validate DHT22 readings
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[WARN] DHT22 read failed, using defaults");
    temperature = 25.0;
    humidity    = 50.0;
  }

  // ── Serial output ──
  Serial.println("───────────────────────────────────");
  Serial.printf("MQ-2   : %.1f\n", mq2_raw);
  Serial.printf("MQ-135 : %.1f\n", mq135_raw);
  Serial.printf("MQ-6   : %.1f\n", mq6_raw);
  Serial.printf("Temp   : %.1f °C\n", temperature);
  Serial.printf("Humid  : %.1f %%\n", humidity);

  // ── Build JSON payload ──
  StaticJsonDocument<256> doc;
  doc["mq2"]         = round(mq2_raw * 10) / 10.0;
  doc["mq135"]       = round(mq135_raw * 10) / 10.0;
  doc["mq6"]         = round(mq6_raw * 10) / 10.0;
  doc["temperature"]  = round(temperature * 10) / 10.0;
  doc["humidity"]     = round(humidity * 10) / 10.0;

  String jsonPayload;
  serializeJson(doc, jsonPayload);

  // ── Send to Supabase ──
  sendToSupabase(jsonPayload);
}

// ═══════════════════════════════════════════════════════════
//  SUPABASE HTTP POST
// ═══════════════════════════════════════════════════════════

void sendToSupabase(String payload) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[SKIP] No WiFi connection");
    return;
  }

  HTTPClient http;

  String url = String(SUPABASE_URL) + "/rest/v1/sensor_readings";
  http.begin(url);

  // Headers required by Supabase
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_KEY);
  http.addHeader("Prefer", "return=minimal");

  // POST request
  int httpCode = http.POST(payload);

  if (httpCode == 201 || httpCode == 200) {
    successCount++;
    Serial.printf("[OK] Data sent (HTTP %d) | Total: %d OK, %d Fail\n",
                  httpCode, successCount, failCount);
    // Quick LED blink on success
    digitalWrite(LED_PIN, LOW);
    delay(50);
    digitalWrite(LED_PIN, HIGH);
  } else {
    failCount++;
    Serial.printf("[FAIL] HTTP %d: %s | Total: %d OK, %d Fail\n",
                  httpCode, http.getString().c_str(), successCount, failCount);
    // Double blink on failure
    for (int i = 0; i < 3; i++) {
      digitalWrite(LED_PIN, LOW);
      delay(100);
      digitalWrite(LED_PIN, HIGH);
      delay(100);
    }
  }

  http.end();
}
