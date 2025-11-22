from twilio.rest import Client
from datetime import datetime

# ------------------ CONFIG ------------------
TWILIO_SID = ""          # Replace with your Twilio Account SID
TWILIO_AUTH_TOKEN = ""    # Replace with your Twilio Auth Token
TWILIO_NUMBER = ""                               # Replace with your Twilio phone number
CARETAKER_NUMBER = ""                          # Replace with caretaker number

# ------------------ SMS Function ------------------
def send_sms(message):
    """
    Sends an SMS via Twilio to the caretaker number.
    """
    try:
        client = Client(TWILIO_SID, TWILIO_AUTH_TOKEN)
        sms = client.messages.create(
            body=message,
            from_=TWILIO_NUMBER,
            to=CARETAKER_NUMBER
        )
        print(" SMS sent! SID:", sms.sid)
    except Exception as e:
        print(" SMS failed:", e)

# ------------------ Test ------------------
if __name__ == "__main__":
    message_text = f"Emergency detected at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}! Please check immediately."
    send_sms(message_text)
