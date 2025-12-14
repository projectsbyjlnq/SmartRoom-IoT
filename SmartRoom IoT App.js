

// ======== SmartRoom IoT by YAS4BI ========
// Developed for MAES Final Project - ESP32 Bluetooth
// Version: 2.1.0
// December 14, 2025

// ======== Smart Room Safety Monitor (Buzzer Edition) ========



// Global Variables
var bt, txtStatus, btnConnect;
var txtTemp, txtHum, btnAuto, skbThresh, txtThreshVal;
var btnAlarm, btnL1, btnL2, btnL3; //btnAlarm
var lstLogs;
var logData = [];
var buffer = "";
var connectTimer = null;
var lastDataTime = 0;

// State Tracking (for UI updates)
var stateAlarm = 0; // stateAlarm
var stateAuto = 1;
var stateL1 = 0;
var stateL2 = 0;
var stateL3 = 0;

// --- COLORS ---
var C_BG = "#121212";       // Deep Background
var C_CARD = "#1E1E1E";     // Card Surface
var C_SAFE = "#00E676";     // Green (Safe/Active)
var C_DANGER = "#D50000";   // Red (Danger/Alarm)
var C_WARN = "#FF9100";     // Orange (Warning)
var C_TEXT = "#E0E0E0";     // White-ish text
var C_SUB = "#AAAAAA";      // Subtitle text

function OnStart() {
    app.SetOrientation("Portrait");
    app.SetStatusBarColor(C_BG);
    app.SetNavBarColor(C_BG);

    // Main Layout
    var lay = app.CreateLayout("Linear", "FillXY");
    lay.SetBackColor(C_BG);
    lay.SetPadding(0.05, 0.05, 0.05, 0);

    // --- HEADER ---
    var layHeader = app.CreateLayout("Linear", "Horizontal,FillX");
    
    var layTexts = app.CreateLayout("Linear", "Vertical,Left");
    var txtTitle = app.CreateText("Safety Monitor", 0.6, -1, "Left,Bold");
    txtTitle.SetTextColor(C_TEXT);
    txtTitle.SetTextSize(24);
    
    txtStatus = app.CreateText("🔴 Disconnected", 0.6, -1, "Left");
    txtStatus.SetTextColor(C_SUB);
    txtStatus.SetTextSize(14);
    
    layTexts.AddChild(txtTitle);
    layTexts.AddChild(txtStatus);
    layHeader.AddChild(layTexts);

    // Connect Button (Top Right)
    btnConnect = app.CreateButton("LINK", 0.25, -1, "Custom");
    btnConnect.SetStyle(C_CARD, C_CARD, 20, C_WARN, 2, 0);
    btnConnect.SetTextColor(C_SUB);
    btnConnect.SetOnTouch(ConnectBT);
    layHeader.AddChild(btnConnect);
    
    lay.AddChild(layHeader);
    
    // Spacer
    var space = app.CreateText("", 1, 0.02);
    lay.AddChild(space);

    // --- SENSOR DASHBOARD (Cards) ---
    var laySensors = app.CreateLayout("Linear", "Horizontal,FillX");
    
    // Temperature Card (Uses Warning Color)
    var cardTemp = CreateSensorCard("🌡️ HEAT", "---", "°C", C_WARN);
    txtTemp = cardTemp.val; 
    laySensors.AddChild(cardTemp.lay);
    
    // Humidity Card
    var cardHum = CreateSensorCard("💧 HUMIDITY", "---", "%", "#29B6F6");
    txtHum = cardHum.val;
    laySensors.AddChild(cardHum.lay);
    
    lay.AddChild(laySensors);

    // --- SAFETY CONTROL CARD ---
    var laySafety = CreateCardLayout();
    
    var txtSafeHeader = app.CreateText("HEAT PROTECTION", 0.8, -1, "Left,Bold");
    txtSafeHeader.SetTextColor(C_SUB);
    txtSafeHeader.SetTextSize(12);
    txtSafeHeader.SetMargins(0,0,0,0.02);
    laySafety.AddChild(txtSafeHeader);
    
    // Auto Mode Row
    var layAuto = app.CreateLayout("Linear", "Horizontal,FillX,VCenter");
    var txtAuto = app.CreateText("Auto-Alarm Mode", 0.6, -1, "Left");
    txtAuto.SetTextColor(C_TEXT);
    layAuto.AddChild(txtAuto);
    
    btnAuto = app.CreateButton("ARMED", 0.2, 0.05, "Custom");
    StyleToggleButton(btnAuto, true); // Default ARMED
    btnAuto.SetOnTouch(ToggleAuto);
    layAuto.AddChild(btnAuto);
    laySafety.AddChild(layAuto);

    // Threshold Slider
    txtThreshVal = app.CreateText("Trigger Limit: 30°C", 0.8, -1, "Left");
    txtThreshVal.SetTextColor(C_WARN);
    txtThreshVal.SetMargins(0, 0.02, 0, 0);
    laySafety.AddChild(txtThreshVal);
    
    skbThresh = app.CreateSeekBar(0.85);
    skbThresh.SetRange(50);
    skbThresh.SetValue(30);
    skbThresh.SetOnTouch(function(val){
        var t = Math.round(val);
        if(txtThreshVal.GetText().indexOf(t) == -1) {
            txtThreshVal.SetText("Trigger Limit: " + t + "°C");
            if(bt && bt.IsConnected()) {
                bt.Write("THRESH:" + t + "\n");
                AddLog("Set > Limit " + t + "°C");
            }
        }
    });
    laySafety.AddChild(skbThresh);
    
    // Big Alarm Status Button
    btnAlarm = app.CreateButton("✅ SYSTEM NORMAL", 0.85, 0.06, "Custom");
    btnAlarm.SetMargins(0, 0.02, 0, 0);
    StyleAlarmButton(btnAlarm, false);
    btnAlarm.SetOnTouch(ToggleAlarm);
    laySafety.AddChild(btnAlarm);

    lay.AddChild(laySafety);

    // --- LIGHTING CARD ---
    var layLights = CreateCardLayout();
    var txtLightHeader = app.CreateText("ROOM LIGHTS", 0.8, -1, "Left,Bold");
    txtLightHeader.SetTextColor(C_SUB);
    txtLightHeader.SetTextSize(12);
    txtLightHeader.SetMargins(0,0,0,0.02);
    layLights.AddChild(txtLightHeader);
    
    var layBtns = app.CreateLayout("Linear", "Horizontal");
    
    btnL1 = CreateRoundButton("L1");
    btnL1.SetOnTouch(function(){ ToggleLight(1); });
    layBtns.AddChild(btnL1);
    
    btnL2 = CreateRoundButton("L2");
    btnL2.SetOnTouch(function(){ ToggleLight(2); });
    layBtns.AddChild(btnL2);
    
    btnL3 = CreateRoundButton("L3");
    btnL3.SetOnTouch(function(){ ToggleLight(3); });
    layBtns.AddChild(btnL3);
    
    layLights.AddChild(layBtns);
    lay.AddChild(layLights);

    // --- LOGS SECTION ---
    var txtLogTitle = app.CreateText("SAFETY LOGS", 0.9, -1, "Left,Bold");
    txtLogTitle.SetTextColor("#333333");
    txtLogTitle.SetTextSize(10);
    txtLogTitle.SetMargins(0, 0.02, 0, 0);
    lay.AddChild(txtLogTitle);

    // List logic
    lstLogs = app.CreateList("", 0.9, 0.18, "NoScrollBar");
    lstLogs.SetBackColor(C_BG);
    lstLogs.SetTextColor(C_WARN); // Orange text for logs
    lstLogs.SetTextSize(12);
    lstLogs.SetPadding(0,0,0,0);
    lay.AddChild(lstLogs);

    app.AddLayout(lay);
    
    // Heartbeat
    setInterval(CheckHeartbeat, 2000);
    AddLog("System Booted");
}

// --- UI HELPERS ---

function CreateCardLayout() {
    var l = app.CreateLayout("Linear", "Vertical");
    l.SetBackColor(C_CARD);
    if(l.SetCornerRadius) l.SetCornerRadius(15);
    l.SetPadding(0.05, 0.03, 0.05, 0.03);
    l.SetMargins(0, 0.02, 0, 0.02);
    l.SetSize(0.9, -1);
    return l;
}

function CreateSensorCard(title, val, unit, color) {
    var l = app.CreateLayout("Linear", "Vertical");
    l.SetBackColor(C_CARD);
    if(l.SetCornerRadius) l.SetCornerRadius(15);
    l.SetSize(0.42, 0.12);
    l.SetPadding(0, 0.02, 0, 0);
    l.SetMargins(0.015, 0, 0.015, 0);
    
    var t = app.CreateText(title, -1, -1, "Bold");
    t.SetTextColor(C_SUB);
    t.SetTextSize(10);
    l.AddChild(t);
    
    var v = app.CreateText(val, -1, -1, "Bold");
    v.SetTextColor(color);
    v.SetTextSize(28);
    l.AddChild(v);
    
    var u = app.CreateText(unit, -1, -1);
    u.SetTextColor(C_TEXT);
    u.SetTextSize(12);
    l.AddChild(u);
    
    return {lay: l, val: v};
}

function CreateRoundButton(txt) {
    var b = app.CreateButton(txt, 0.2, 0.1, "Custom");
    b.SetStyle(C_BG, C_BG, 15, "#333333", 1, 0);
    b.SetTextColor(C_TEXT);
    b.SetMargins(0.02, 0, 0.02, 0);
    return b;
}

function StyleToggleButton(btn, isActive) {
    if(isActive) {
        btn.SetStyle(C_SAFE, C_SAFE, 20, C_SAFE, 0, 0);
        btn.SetTextColor("#000000");
        btn.SetText("ARMED");
    } else {
        btn.SetStyle(C_BG, C_BG, 20, "#555555", 1, 0);
        btn.SetTextColor(C_SUB);
        btn.SetText("DISARMED");
    }
}

// NEW: Style for Alarm Button (Red vs Green)
function StyleAlarmButton(btn, isActive) {
    if(isActive) {
        // Red Alarm Style
        btn.SetStyle(C_DANGER, "#B71C1C", 10, C_DANGER, 2, 0);
        btn.SetText("⚠️ OVERHEAT ALERT");
        btn.SetTextColor("#FFFFFF");
    } else {
        // Green Safe Style
        btn.SetStyle(C_BG, C_BG, 10, C_SAFE, 1, 0);
        btn.SetText("✅ SYSTEM NORMAL");
        btn.SetTextColor(C_SAFE);
    }
}

function StyleLightButton(btn, isActive) {
    if(isActive) {
        btn.SetStyle("#FFD600", "#FBC02D", 15, "#FFFF00", 2, 0); // Yellow Glow
        btn.SetTextColor("#000000");
    } else {
        btn.SetStyle(C_BG, C_BG, 15, "#333333", 1, 0);
        btn.SetTextColor(C_TEXT);
    }
}

// --- LOGIC FUNCTIONS ---

function ToggleAuto() {
    if(!bt || !bt.IsConnected()) return;
    stateAuto = !stateAuto;
    StyleToggleButton(btnAuto, stateAuto);
    bt.Write("AUTO:" + (stateAuto?1:0) + "\n");
    AddLog(stateAuto ? "System > ARMED" : "System > DISARMED");
}

function ToggleAlarm() {
    if(!bt || !bt.IsConnected()) return;
    // Only allow manual test if Auto is OFF
    if(stateAuto) {
        app.ShowPopup("Disarm System First!");
        return;
    }
    stateAlarm = !stateAlarm;
    StyleAlarmButton(btnAlarm, stateAlarm);
    bt.Write("ALARM:" + (stateAlarm?1:0) + "\n"); // Sending ALARM command
    AddLog(stateAlarm ? "Manual > ALARM TEST" : "Manual > ALARM OFF");
}

function ToggleLight(id) {
    if(!bt || !bt.IsConnected()) return;
    var s = 0;
    if(id==1) { stateL1=!stateL1; s=stateL1; StyleLightButton(btnL1, s); bt.Write("LED1:"+(s?1:0)+"\n"); }
    if(id==2) { stateL2=!stateL2; s=stateL2; StyleLightButton(btnL2, s); bt.Write("LED2:"+(s?1:0)+"\n"); }
    if(id==3) { stateL3=!stateL3; s=stateL3; StyleLightButton(btnL3, s); bt.Write("LED3:"+(s?1:0)+"\n"); }
    AddLog("Light " + id + " > " + (s?"ON":"OFF"));
}

// --- BLUETOOTH CORE ---

function ConnectBT() {
    if(bt && bt.IsConnected()) {
        bt.Disconnect();
        return;
    }
    txtStatus.SetText("🟡 Connecting...");
    txtStatus.SetTextColor("#FFC107");
    
    if(!bt) bt = app.CreateBluetoothSerial();
    bt.SetOnConnect(OnConnected);
    bt.SetOnDisconnect(OnDisconnected);
    bt.SetOnReceive(OnDataReceive);
    bt.Connect("SmartRoom");
    
    connectTimer = setTimeout(function(){
        if(!bt.IsConnected()) {
            app.ShowPopup("Failed to Connect");
            if(txtStatus.GetText().indexOf("Connecting")>-1) OnDisconnected();
        }
    }, 5000);
}

function OnConnected() {
    clearTimeout(connectTimer);
    txtStatus.SetText("🟢 Connected");
    txtStatus.SetTextColor(C_SAFE);
    
    btnConnect.SetStyle(C_CARD, C_CARD, 20, C_SAFE, 2, 0);
    btnConnect.SetTextColor(C_SAFE);
    btnConnect.SetText("UNLINK");
    
    lastDataTime = new Date().getTime();
    AddLog("System > Connected");
}

function OnDisconnected() {
    txtStatus.SetText("🔴 Disconnected");
    txtStatus.SetTextColor(C_SUB);
    
    btnConnect.SetStyle(C_CARD, C_CARD, 20, C_WARN, 2, 0);
    btnConnect.SetTextColor(C_WARN);
    btnConnect.SetText("LINK");
    
    AddLog("System > Disconnected");
}

function OnDataReceive(data) {
    lastDataTime = new Date().getTime();
    buffer += data;
    if(buffer.indexOf("\n") > -1) {
        var lines = buffer.split("\n");
        ProcessData(lines[0]);
        buffer = lines.slice(1).join("\n");
    }
}

function ProcessData(line) {
    // Expected Format from ESP32: T:25.5|H:60.0|A:0|M:1
    // (A = Alarm State)
    var parts = line.split("|");
    if(parts.length >= 4) {
        var temp = parts[0].split(":")[1];
        var hum = parts[1].split(":")[1];
        var alarm = parseInt(parts[2].split(":")[1]); // A is index 2
        
        txtTemp.SetText(temp);
        txtHum.SetText(hum);
        
        // Sync UI states if changed externally (e.g. by auto logic)
        if(stateAlarm != alarm) {
            stateAlarm = alarm;
            StyleAlarmButton(btnAlarm, stateAlarm);
            
            if(stateAlarm) {
                // Vibrate phone when Alarm triggers!
                app.Vibrate("0,200,100,200"); 
                AddLog("⚠️ CRITICAL > ALARM TRIGGERED");
            } else {
                AddLog("System > Normalized");
            }
        }
    }
}

function CheckHeartbeat() {
    if(bt && bt.IsConnected()) {
        var now = new Date().getTime();
        if(now - lastDataTime > 6000) {
            txtStatus.SetText("⚠️ Signal Weak");
            txtStatus.SetTextColor("#FF9800");
        } else {
            if(txtStatus.GetText().indexOf("Signal")>-1) {
                txtStatus.SetText("🟢 Connected");
                txtStatus.SetTextColor(C_SAFE);
            }
        }
    }
}

function AddLog(msg) {
    var d = new Date();
    // Use dots (.) instead of colons (:) to fix list formatting
    var t = d.getHours() + "." + ("0"+d.getMinutes()).slice(-2) + "." + ("0"+d.getSeconds()).slice(-2);
    logData.unshift(t + " > " + msg);
    if(logData.length > 50) logData.pop();
    lstLogs.SetList(logData);
}