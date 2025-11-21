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

        // Get current page file name
        const currentPage = window.location.pathname;

        // If on index page → full reset
        if (currentPage.includes("index") || currentPage === "/") {
            console.log("Full reset triggered");
            localStorage.clear();
            window.location.href = "index.html";
        }

        // If on subpages → just go back home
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

    else if (actionName === "Send Location") {
        window.location.href = "page2.html";
    }

    else if (actionName === "Emergency") {
        window.location.href = "page3.html";
    }

    else if (actionName === "Open Info Page") {
        window.location.href = "page4.html";
    }

    else {
        console.log("No page assigned for:", actionName);
    }
}
