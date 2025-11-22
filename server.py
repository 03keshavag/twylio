import os
import re
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

ACCOUNT_SID = ""
AUTH_TOKEN = ""
TWILIO_NUMBER = ""
EMERGENCY = ""

TWILIO_API_BASE = "https://api.twilio.com/2010-04-01"

def clean(n):
    return "+" + re.sub(r"[^\d]", "", n)

TWILIO_NUMBER = clean(TWILIO_NUMBER)
EMERGENCY = clean(EMERGENCY)


@app.route('/send-location', methods=['POST'])
def send_location():
    data = request.get_json(force=True)
    lat = data.get('lat')
    lon = data.get('lon')

    maps_url = f"https://www.google.com/maps?q={lat},{lon}"
    msg = f"Emergency! Current location: {maps_url}"

    url = f"{TWILIO_API_BASE}/Accounts/{ACCOUNT_SID}/Messages.json"

    payload = {
        "From": TWILIO_NUMBER,
        "To": EMERGENCY,
        "Body": msg
    }

    resp = requests.post(url, data=payload, auth=(ACCOUNT_SID, AUTH_TOKEN))

    if resp.status_code in (200, 201):
        return jsonify({"status": "sent", "twilio": resp.json()})

    return jsonify({"status": "failed", "error": resp.text}), 500


@app.route('/send-lazy', methods=['POST'])
def send_lazy():
    msg = "Hey your security guard is asleep and is not doing his job"

    url = f"{TWILIO_API_BASE}/Accounts/{ACCOUNT_SID}/Messages.json"

    payload = {
        "From": TWILIO_NUMBER,
        "To": EMERGENCY,
        "Body": msg
    }

    resp = requests.post(url, data=payload, auth=(ACCOUNT_SID, AUTH_TOKEN))

    if resp.status_code in (200, 201):
        return jsonify({"status": "sent", "twilio": resp.json()})

    return jsonify({"status": "failed", "error": resp.text}), 500


@app.route('/health')
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
