// actions list (keeps your domain-specific actions + generic ones)
const actionOptions = [
  "SECURITYGAURD",
  "TIMER",
  "FRIDAY",
  "Medical",
  "Pill",               // ⭐ ADDED NEW OPTION ⭐
  "Emergency",
  "CallConnector",
  "LiveLocation",
  "VoiceNote"
];

const clickSelect = document.getElementById("clickSelect");
const actionSelect = document.getElementById("actionSelect");
const saveBtn = document.getElementById("saveBtn");
const resetBtn = document.getElementById("resetBtn");
const savedMsg = document.getElementById("savedMsg");

// populate action dropdown
function loadActionOptions() {
  actionSelect.innerHTML = "";
  actionOptions.forEach(optText => {
    const o = document.createElement("option");
    o.value = optText;
    o.textContent = optText;
    actionSelect.appendChild(o);
  });

  // if a mapping already exists for currently selected click, pre-select it
  const cur = localStorage.getItem("click_" + clickSelect.value);
  if (cur) actionSelect.value = cur;
}

clickSelect.addEventListener("change", () => {
  const cur = localStorage.getItem("click_" + clickSelect.value);
  if (cur) actionSelect.value = cur;
  else actionSelect.selectedIndex = 0;
});

saveBtn.addEventListener("click", () => {
  const clickType = clickSelect.value;
  const action = actionSelect.value;
  localStorage.setItem("click_" + clickType, action);

  savedMsg.classList.remove("hidden");
  savedMsg.textContent = "Saved!";
  setTimeout(() => savedMsg.classList.add("hidden"), 1400);
});

// RESET ONLY 1–4 CLICKS
resetBtn.addEventListener("click", () => {
  for (let i = 1; i <= 4; i++) {     
    localStorage.removeItem("click_" + i);
  }
  savedMsg.classList.remove("hidden");
  savedMsg.textContent = "All mappings reset";
  setTimeout(() => savedMsg.classList.add("hidden"), 1400);
});

// initial load
loadActionOptions();

function runAction(actionName) {
    console.log("Running action:", actionName);

    if (actionName === "TIMER") {
        window.location.href = "page1.html";
    }

    else if (actionName === "FRIDAY") {
        window.location.href = "page2.html";
    }
    else if (actionName === "LiveLocation") {
    console.log("Opening live location page...");
    window.location.href = "locationsender.html";
  }

    else if (actionName === "SECURITYGAURD") {
        window.location.href = "test.html";
    }

    // ⭐ MEDICAL → DIRECTLY TRIGGERS PYTHON ⭐
    else if (actionName === "Medical") {
        console.log("Triggering medical.py backend...");
        if (window.ws) window.ws.send("START_MEDICAL");
    }

    // ⭐ NEW: PILL REMINDER → DIRECTLY RUN PYTHON ⭐
    else if (actionName === "Pill") {
        console.log("Triggering pill reminder...");
        ws.send("START_PILL");
        return;
    }
    else if (actionName === "Emergency") {
       ws.send("START_SMS");
    }
    else if (actionName === "VoiceNote") {
        console.log("Starting Voice_recording.py backend...");
        ws.send("START_VOICE");
    }

}
