// actions list (keeps your domain-specific actions + generic ones)
const actionOptions = [
  "Emergency",
  "TIMER",
  "FRIDAY",
  "Open Info Page",
  "Call Family",
  "Call Doctor",
  "Play Music",
  "Show Health Tips",
  "Open Map",
  "SOS Flashlight",
  "Vibration Alert",
  "GPS Track",
  "Nearby Hospitals",
  "Nearby Police Station",
  "Weather Update"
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
  for (let i = 1; i <= 4; i++) {      // ← FIXED (was 6)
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
        // Go to page 1
        window.location.href = "page1.html";
    }

    else if (actionName === "FRIDAY") {
        // Go to page 2
        window.location.href = "page2.html";
    }

    else if (actionName === "Emergency") {
        // Go to page 3
        window.location.href = "page3.html";
    }

    else if (actionName === "Open Info Page") {
        // Go to page 4
        window.location.href = "page4.html";
    }
}

