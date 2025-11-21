// =========================
//  IMPORTS
// =========================
const { SerialPort, ReadlineParser } = require("serialport");
const WebSocket = require("ws");
const { spawn } = require("child_process");

// =========================
//  SERIAL PORT (Arduino)
// =========================
const SERIAL_PORT = "COM5";

const port = new SerialPort({ path: SERIAL_PORT, baudRate: 9600 });
const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

// =========================
//  WEBSOCKET SERVER
// =========================
const wss = new WebSocket.Server({ port: 8080 });
console.log("WebSocket running on ws://localhost:8080");

// =========================
//  FRIDAY PYTHON PROCESS
// =========================
let fridayProcess = null;

// =========================
//  HANDLE ARDUINO DATA
// =========================
parser.on("data", (data) => {
  const msg = data.trim();
  console.log("From Arduino:", msg);

  // Broadcast to browser clients
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
});

// =========================
//  HANDLE WEB MESSAGES
// =========================
wss.on("connection", (ws) => {
  console.log("Browser connected.");

  ws.on("message", (message) => {
    message = message.toString();
    console.log("Received from web:", message);

    // ---------------------------
    // START FRIDAY
    // ---------------------------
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

        ws.send("FRIDAY_STARTED");
      } else {
        ws.send("FRIDAY_ALREADY_RUNNING");
      }
    }

    // ---------------------------
    // STOP FRIDAY
    // ---------------------------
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

    // ---------------------------
    // BUZZER CONTROL FOR ARDUINO
    // ---------------------------
    if (message === "BUZZER_ON") {
      port.write("BUZZER_ON\n");
    }
    if (message === "BUZZER_OFF") {
      port.write("BUZZER_OFF\n");
    }

  });
});
