

#include "BluetoothSerial.h"
#include <DHT.h>

// --- HARDWARE PINOUT ---
#define DHTPIN 15       
#define DHTTYPE DHT11
#define ALARM_PIN 4     // BUZZER + LED
#define LED1_PIN 16     // Room Light 1
#define LED2_PIN 17     // Room Light 2
#define LED3_PIN 5      // Room Light 3

// --- SETUP ---
BluetoothSerial SerialBT;
DHT dht(DHTPIN, DHTTYPE);

// --- STATE VARIABLES ---
float temp = 0;
float hum = 0;
float threshold = 30.0; // Trigger temp
bool autoMode = true; // Auto Alarm Mode
bool alarmState = false; // Alarm ON/OFF
unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  
  pinMode(ALARM_PIN, OUTPUT);
  pinMode(LED1_PIN, OUTPUT);
  pinMode(LED2_PIN, OUTPUT);
  pinMode(LED3_PIN, OUTPUT);

  digitalWrite(ALARM_PIN, LOW);
  digitalWrite(LED1_PIN, LOW);
  digitalWrite(LED2_PIN, LOW);
  digitalWrite(LED3_PIN, LOW);

  dht.begin();
  
  // Device Name
  SerialBT.begin("SmartRoom"); 
  Serial.println("Bluetooth Started! Ready to pair.");
}

void loop() {
  // 1. READ SENSORS
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (!isnan(t)) temp = t;
  if (!isnan(h)) hum = h;

  // 2. AUTOMATION LOGIC (Safety Trigger)
  if (autoMode) {
    if (temp >= threshold) {
      alarmState = true;
      // Pulse the buzzer for an "Alarm" effect (Optional)
      // If using active buzzer, just HIGH is fine.
    } else {
      alarmState = false;
    }
    digitalWrite(ALARM_PIN, alarmState ? HIGH : LOW);
  }

  // 3. BLUETOOTH COMMANDS
  if (SerialBT.available()) {
    String data = SerialBT.readStringUntil('\n');
    data.trim(); 
    
    // Command Format: "KEY:VALUE"
    int splitIndex = data.indexOf(':');
    if (splitIndex > 0) {
      String key = data.substring(0, splitIndex);
      String val = data.substring(splitIndex + 1);

      if (key == "LED1") digitalWrite(LED1_PIN, val.toInt());
      if (key == "LED2") digitalWrite(LED2_PIN, val.toInt());
      if (key == "LED3") digitalWrite(LED3_PIN, val.toInt());
      
      // Manual Alarm Test
      if (key == "ALARM") {
         alarmState = val.toInt();
         digitalWrite(ALARM_PIN, alarmState);
      }
      
      if (key == "AUTO") autoMode = val.toInt();
      if (key == "THRESH") threshold = val.toFloat();
    }
  }

  // 4. SEND DATA TO PHONE (Every 2s)
  if (millis() - lastSend > 2000) {
    // Format: "T:25.5|H:60.0|A:0|M:1" (A=Alarm State, M=Auto Mode)
    String status = "T:" + String(temp, 1) + "|";
    status += "H:" + String(hum, 0) + "|";
    status += "A:" + String(alarmState) + "|";
    status += "M:" + String(autoMode);
    SerialBT.println(status);
    lastSend = millis();
  }
}