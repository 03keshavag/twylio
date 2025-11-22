import time
import threading
import queue
import sys
import select
from datetime import datetime

PILL_NAME = "Paracetamol 500mg"
REMINDER_TIME = "09:30"
LOG_FILE = "pill_log.txt"

FIRST_WAIT_SECONDS = 10
RETRY_DELAY_SECONDS = 10
SECOND_WAIT_SECONDS = 10
MAX_RETRIES = 1


def log_status(status):
    with open(LOG_FILE, "a") as f:
        f.write(f"{datetime.now()} - {PILL_NAME} - {status}\n")


def parse_now_hhmm():
    return datetime.now().strftime("%H:%M")


def read_stdin_non_blocking(timeout):
    """Check if Node.js sent text (via process.stdin.write) without blocking."""
    r, _, _ = select.select([sys.stdin], [], [], timeout)
    if r:
        return sys.stdin.readline().strip().lower()
    return None


def pill_reminder():
    print(f"Pill Reminder Started for: {PILL_NAME}")
    print(f"Reminder Time: {REMINDER_TIME}")
    print("Waiting...\n")

    while True:
        now = parse_now_hhmm()
        if now == REMINDER_TIME:
            attempt = 0

            while attempt <= MAX_RETRIES:
                wait_seconds = FIRST_WAIT_SECONDS if attempt == 0 else SECOND_WAIT_SECONDS
                print("\n*** REMINDER ACTIVE ***")
                print(f"It's time to take: {PILL_NAME}")
                print(f"Press the assigned button OR type 'taken' within {wait_seconds}s\n")

                # CHECK FOR NODE INPUT FIRST
                user = read_stdin_non_blocking(wait_seconds)

                # FALLBACK → Normal keyboard timeout
                if user is None:
                    user = read_stdin_non_blocking(0)  # last chance

                if user == "taken":
                    print("\n✔ Pill Confirmed — Logged!")
                    log_status("TAKEN")
                    return

                attempt += 1
                if attempt <= MAX_RETRIES:
                    print(f"No input. Retrying in {RETRY_DELAY_SECONDS} seconds...\n")
                    time.sleep(RETRY_DELAY_SECONDS)

            print("\n❌ Missed pill — logged as MISSED.")
            log_status("MISSED")
            return

        time.sleep(1)


if __name__ == "__main__":
    try:
        pill_reminder()
    except KeyboardInterrupt:
        print("\nProgram stopped manually.")
