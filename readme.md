# 🏠 SmartRoom IoT: Safety Monitor & Automation System

![Project Status](https://img.shields.io/badge/Status-Completed-success)
![Platform](https://img.shields.io/badge/Platform-ESP32-blue)
![App](https://img.shields.io/badge/Mobile_App-DroidScript-green)
![Connection](https://img.shields.io/badge/Connection-Bluetooth_Classic-orange)

**A mobile-integrated embedded system for real-time environmental monitoring, automated safety response, and remote control using ESP32 and Android.**

---

## 📖 Table of Contents
- [Overview](#-overview)
- [Key Features](#-key-features)
- [Hardware Architecture](#-hardware-architecture)
- [Software Requirements](#-software-requirements)
- [Installation Guide](#-installation-guide)
- [Usage & Demo](#-usage--demo)
- [Project Team](#-project-team)

---

## 🔍 Overview
This project simulates a **Smart Room Environment** that prioritizes safety. Unlike standard home automation systems, this device acts as an **Active Hazard Monitor**.

It continuously reads temperature and humidity data using a **DHT11 sensor**. If the temperature exceeds a critical threshold (default **30°C**), the ESP32 autonomously triggers a **Safety Alarm** (Buzzer + Visual Alert), and the mobile app immediately notifies the user via vibration and a "CRITICAL ALERT" screen.

The system also allows for manual control of room lighting and includes a historical event logger for auditing system activity.

---

## ✨ Key Features
* **🔥 Automatic Heat Protection:** Triggers a physical alarm (Buzzer) and mobile alert when temperature rises above the set limit.
* **📱 Modern Android Dashboard:** A Dark Mode UI built with DroidScript featuring real-time gauges and visual feedback.
* **📡 Bluetooth Heartbeat Monitor:** The app detects signal loss within 6 seconds if the ESP32 loses power or goes out of range.
* **📜 Event History Logger:** Automatically records timestamps for every action (e.g., `14:05:22 > ⚠️ ALARM TRIGGERED`).
* **💡 Remote Lighting Control:** Manual toggle for 3 simulated room lights (LEDs).
* **⚡ Autonomous Logic:** The safety system functions correctly even if the phone is disconnected.

---

## 🛠 Hardware Architecture

### Components List
* **Microcontroller:** ESP32 Development Board (30/38 Pin)
* **Sensor:** DHT11 Temperature & Humidity Sensor
* **Actuators:**
    * 1x Active Buzzer (Alarm)
    * 3x LEDs (Room Lights)
    * 1x Red LED (Visual Alarm - Optional)
* **Power:** 5V DC (via USB or Buck Converter)

### Pinout Configuration (Wiring)

| Component | ESP32 GPIO Pin | Type |
| :--- | :--- | :--- |
| **DHT11 Data** | `GPIO 15` | Input |
| **Buzzer / Alarm** | `GPIO 4` | Output |
| **Room Light 1** | `GPIO 16` | Output |
| **Room Light 2** | `GPIO 17` | Output |
| **Room Light 3** | `GPIO 2` | Output |

> **Note:** Ensure the DHT11 VCC is connected to 3.3V and GND to GND. For the LEDs, use 220Ω resistors.

---

## 💻 Software Requirements
1.  **Arduino IDE** (for flashing the ESP32)
    * *Library:* `BluetoothSerial` (Built-in)
    * *Library:* `DHT sensor library` by Adafruit
2.  **DroidScript** (Android App)
    * Available on Google Play Store or DroidScript.org
3.  **Android Phone** (with Bluetooth capability)

---

## 🚀 Installation Guide

### Step 1: Flash the ESP32
1.  Open `SmartRoom_ESP32.ino` in Arduino IDE.
2.  Select your board: **DOIT ESP32 DEVKIT V1**.
3.  Install the **DHT sensor library**.
4.  Upload the code.
5.  Open Serial Monitor (`115200` baud) to confirm it says: `Bluetooth Started! Ready to pair...`.

### Step 2: Install the Mobile App
1.  Open the **DroidScript** app on your phone.
2.  Create a new **Native / JavaScript** app named "SmartRoom".
3.  Copy the code from `MobileApp.js` and paste it into the editor.
4.  Save and Run.

### Step 3: Connect
1.  Go to your phone's **Bluetooth Settings**.
2.  Pair with the device named **`SmartRoom`**.
3.  Open the DroidScript app and click the **LINK** button.

---

## 🎮 Usage & Demo

### 1. Normal Operation
* The app displays the current temperature (e.g., `28°C`).
* Status shows **"✅ SYSTEM NORMAL"**.
* You can toggle **L1, L2, L3** buttons to turn lights on/off.

### 2. Simulating an Overheat Event
1.  Use a lighter or warm breath near the DHT11 sensor.
2.  Watch the temperature rise on the app.
3.  Once it crosses **30°C**:
    * The **Buzzer** will sound.
    * The App status turns **RED** ("⚠️ OVERHEAT ALERT").
    * The Phone vibrates.
    * The Event Log records the incident.

### 3. Reset
* Cool down the sensor. The system automatically resets to **Normal** state.

---

## 👥 Project Team
**Team YAS4BI**
* **Dagatan, Rica Mae P.**
* **Pili, John Ray B.**
* **Quilino, John Lloyd N.**
* **Sabanal, Aishely Claire**

**Instructor:** Engr. Lexter Von De Mesa
*Colegio de Montalban - Institute of Computing Studies*

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).