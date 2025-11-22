// CONNECT TO NODEJS SERVER
let ws = new WebSocket("ws://localhost:8080");

// WHEN A MESSAGE ARRIVES FROM ARDUINO/NODE SERVER
ws.onmessage = (event) => {
    const task = event.data;
    console.log("Received:", task);

    // ---------------------------------------
    // MULTI CLICK HANDLING
    // ---------------------------------------
    if (task.startsWith("TASK_")) {

        // Extract click number → example: TASK_2 → 2
        const clickValue = task.replace("TASK_", "");

        // Fetch saved mapping from localStorage
        const savedAction = localStorage.getItem("click_" + clickValue);

        if (savedAction) {
            console.log("Running mapped action:", savedAction);
            runAction(savedAction);

            // Emergency Trigger → trigger Arduino buzzer too
            if (savedAction === "Emergency") {
                ws.send("BUZZER_ON");
            }
        }
    }

    // ---------------------------------------
    // RESET BUTTON HANDLING (FROM IOT)
    // ---------------------------------------
    else if (task === "RESET_TRIGGERED") {

        // Tell backend to stop pill reminder too
        ws.send("STOP_PILL");   

        const currentPage = window.location.pathname;

        if (currentPage.includes("index") || currentPage === "/") {
            console.log("Full reset triggered");
            localStorage.clear();
            window.location.href = "index.html";
        }

        else if (
            currentPage.includes("page1") ||
            currentPage.includes("page2") ||
            currentPage.includes("page3") ||
            currentPage.includes("page4")
        ) {
            console.log("Returning to Home...");
            window.location.href = "index.html";
        }
    }
};


// ---------------------------------------------
// ACTION HANDLER (CUSTOM PAGE REDIRECTS)
// ---------------------------------------------
function runAction(actionName) {
    console.log("Executing UI action:", actionName);

    if (actionName === "TIMER") {
        window.location.href = "page1.html";
    }

    else if (actionName === "FRIDAY") {
        window.location.href = "page2.html";
    }

    else if (actionName === "Emergency") {
    ws.send("START_SMS");
}
    else if (actionName === "PILL"){
        console.log("Triggering medical.py backend...");
        ws.send("START_PILL");
    }
    // ⭐⭐⭐ MEDICAL HANDLER ⭐⭐⭐
    else if (actionName === "Medical") {
        console.log("Triggering medical.py backend...");
        ws.send("START_MEDICAL");
    }
    else if (actionName === "VoiceNote") {
        console.log("Starting Voice_recording.py backend...");
        ws.send("START_VOICE");
    }

    // ⭐⭐⭐ PILL HANDLER (correct match to script.js) ⭐⭐⭐
    else if (actionName === "Pill") {
        console.log("Starting pill_reminder.py backend...");
        ws.send("START_PILL");
    }
    else if (actionName === "SECURITYGAURD") {
    window.location.href = "test.html";
    }
    else if (actionName === "LiveLocation") {
    console.log("Redirecting to Live Location sender...");
    window.location.href = "locationsender.html";
    }

    else {
        console.log("No page assigned for:", actionName);
    }
}
