const { SerialPort, ReadlineParser } = require("serialport");
const WebSocket = require("ws");
const { spawn } = require("child_process");

const SERIAL_PORT = "COM5";
const port = new SerialPort({ path: SERIAL_PORT, baudRate: 9600 });
const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

const wss = new WebSocket.Server({ port: 8080 });
console.log("WebSocket running on ws://localhost:8080");

// PYTHON PROCESS HANDLES
let fridayProcess = null;
let medicalProcess = null;
let pillProcess = null;
let smsProcess = null;
// ⭐ NEW ⭐
let voiceProcess = null;

parser.on("data", (data) => {
  const msg = data.trim();
  console.log("From Arduino:", msg);

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  });

  if (msg === "RESET_TRIGGERED") {

    if (medicalProcess) { medicalProcess.kill("SIGTERM"); medicalProcess = null; }
    if (fridayProcess) { fridayProcess.kill("SIGTERM"); fridayProcess = null; }
    if (pillProcess) { pillProcess.kill("SIGTERM"); pillProcess = null; }
    if (smsProcess) { smsProcess.kill("SIGTERM"); smsProcess = null; }

    // ⭐ NEW: Stop Voice recording
    if (voiceProcess) {
      console.log("RESET → stopping Voice_recording.py");
      voiceProcess.kill("SIGTERM");
      voiceProcess = null;
    }
  }
});


wss.on("connection", (ws) => {
  console.log("Browser connected.");

  ws.on("message", (message) => {
    message = message.toString();
    console.log("Received:", message);

    // START SMS
    if (message === "START_SMS") {
      smsProcess = spawn("python", ["sms.py"]);
      smsProcess.stdout.on("data", d => console.log("SMS:", d.toString()));
      return;
    }

    // START MEDICAL
    if (message === "START_MEDICAL") {
      medicalProcess = spawn("python", ["medical.py"]);
      medicalProcess.stdout.on("data", d => console.log("MEDICAL:", d.toString()));
      return;
    }

    // START PILL REMINDER
    if (message === "START_PILL") {
      pillProcess = spawn("python", ["pill_reminder.py"]);
      pillProcess.stdout.on("data", d => console.log("PILL:", d.toString()));
      return;
    }
    if (message === "START_FRIDAY") {
      if (!fridayProcess) {
        fridayProcess = spawn("python", ["friday.py"]);

        console.log("Friday.py started.");

        fridayProcess.stdout.on("data", (data) => {
          console.log("Friday:", data.toString());
        });

        fridayProcess.stderr.on("data", (data) => {
          console.log("Friday ERROR:", data.toString());
        });

        fridayProcess.on("close", () => {
          console.log("Friday process closed.");
          fridayProcess = null;
        });
        if (message === "STOP_FRIDAY") {
      if (fridayProcess) {
        fridayProcess.kill("SIGTERM");
        fridayProcess = null;
        console.log("Friday.py stopped.");
        ws.send("FRIDAY_STOPPED");
      } else {
        ws.send("FRIDAY_NOT_RUNNING");
      }
    }
        ws.send("FRIDAY_STARTED");
      } else {
        ws.send("FRIDAY_ALREADY_RUNNING");
      }
    }

    // ⭐⭐⭐ START VOICE RECORDING ⭐⭐⭐
    if (message === "START_VOICE") {
      console.log("Starting Voice_recording.py...");
      voiceProcess = spawn("python", ["Voice_recording.py"]);

      voiceProcess.stdout.on("data", d => console.log("VOICE:", d.toString()));
      voiceProcess.stderr.on("data", d => console.log("VOICE ERROR:", d.toString()));

      voiceProcess.on("close", () => {
        console.log("Voice_recording.py finished.");
        voiceProcess = null;
      });
      return;
    }
    if (message === "START_PILL") {
      if (!pillProcess) {
        pillProcess = spawn("python", ["pill_reminder.py"], { stdio: ['pipe', 'pipe', 'pipe'] });

        pillProcess.stdout.on("data", d => console.log("PILL:", d.toString()));
        pillProcess.stderr.on("data", d => console.log("PILL ERROR:", d.toString()));
        pillProcess.on("close", () => { pillProcess = null; });

        ws.send("PILL_STARTED");
      }
    }

    // ---------------------------
    // CONTROL BUZZER
    // ---------------------------
    if (message === "BUZZER_ON") port.write("BUZZER_ON\n");
    if (message === "BUZZER_OFF") port.write("BUZZER_OFF\n");
  });
});
