# server.py
# Receives { lat, lon } POSTs and sends SMS via Twilio REST API using requests.
# avoids using the twilio Python package to prevent the "No module named ..." error.

import os
import re
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Use environment variables for secrets if possible; otherwise fallback to values you had.
ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_NUMBER = os.getenv("TWILIO_NUMBER", "")
EMERGENCY = os.getenv("EMERGENCY_NUMBER", "")

# Twilio REST API base
TWILIO_API_BASE = "https://api.twilio.com/2010-04-01"

def clean_number(n):
    if not n:
        return n
    return "+" + re.sub(r"[^\d]", "", n)

TWILIO_NUMBER = clean_number(TWILIO_NUMBER)
EMERGENCY = clean_number(EMERGENCY)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"}), 200

@app.route('/send-location', methods=['POST'])
def send_location():
    # parse JSON
    try:
        data = request.get_json(force=True)
        lat = data['lat']
        lon = data['lon']
    except Exception as e:
        return jsonify({"status": "error", "message": "invalid JSON or missing fields", "detail": str(e)}), 400

    # validate numeric
    try:
        lat_f = float(lat)
        lon_f = float(lon)
    except Exception as e:
        return jsonify({"status":"error","message":"lat/lon must be numeric","detail":str(e)}), 400

    maps_url = f"https://www.google.com/maps?q={lat_f},{lon_f}"
    body = f"Emergency! Current location: {maps_url}"

    # Prepare request to Twilio REST API
    url = f"{TWILIO_API_BASE}/Accounts/{ACCOUNT_SID}/Messages.json"
    payload = {
        "From": TWILIO_NUMBER,
        "To": EMERGENCY,
        "Body": body
    }

    try:
        # Basic auth using ACCOUNT_SID and AUTH_TOKEN
        resp = requests.post(url, data=payload, auth=(ACCOUNT_SID, AUTH_TOKEN), timeout=10)
    except requests.RequestException as e:
        app.logger.exception("HTTP request to Twilio failed")
        return jsonify({"status":"failed","error":"network_error","detail": str(e)}), 500

    # Twilio returns 201 Created on success for Messages
    if resp.status_code in (200, 201):
        try:
            j = resp.json()
        except Exception:
            j = {"raw": resp.text}
        return jsonify({"status":"sent", "twilio": j}), 200
    else:
        # Forward Twilio's error details
        try:
            errj = resp.json()
        except Exception:
            errj = {"raw": resp.text}
        app.logger.error("Twilio returned error %s %s", resp.status_code, errj)
        return jsonify({"status":"failed","twilio_status": resp.status_code, "twilio_response": errj}), 500

if __name__ == "__main__":
    # Use 127.0.0.1:5000 like your client expects
    app.run(host="127.0.0.1", port=5000, debug=True)
