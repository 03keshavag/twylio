from twilio.rest import Client
from datetime import datetime
import time

# ------------------ TWILIO CONFIG ------------------
TWILIO_SID = ""
TWILIO_AUTH_TOKEN = ""
TWILIO_NUMBER = ""

# Default recipient (caretaker)
CARETAKER_NUMBER = ""

# ------------------ SMS SENDER ------------------
def build_compact_message(patient_name, room_number, emergency_contact,
                          medical_contact, medications, blood_group, include_time=True):

    parts = [
        f"Patient: {patient_name}",
        f"Room: {room_number}",
        f"Emergency: {emergency_contact}",
        f"Medical: {medical_contact}",
        f"Meds: {medications}",
        f"Blood: {blood_group}"
    ]
    if include_time:
        parts.append(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    return ", ".join(parts)


def build_multiline_message(patient_name, room_number, emergency_contact,
                            medical_contact, medications, blood_group, include_time=True):

    time_now = datetime.now().strftime('%Y-%m-%d %H:%M:%S') if include_time else ""
    return (
        f"EMERGENCY ALERT\n"
        f"Time: {time_now}\n\n"
        f"Patient: {patient_name}\n"
        f"Room: {room_number}\n"
        f"Emergency Contact: {emergency_contact}\n"
        f"Medical Contact: {medical_contact}\n"
        f"Medications: {medications}\n"
        f"Blood Group: {blood_group}\n\n"
        "Please respond immediately!"
    )


def send_emergency_sms(patient_name,
                       room_number,
                       emergency_contact,
                       medical_contact,
                       medications,
                       blood_group,
                       to_number=CARETAKER_NUMBER,
                       use_compact=True,
                       twilio_sid=TWILIO_SID,
                       twilio_token=TWILIO_AUTH_TOKEN,
                       twilio_from=TWILIO_NUMBER,
                       poll_seconds=2,
                       poll_attempts=6):

    client = Client(twilio_sid, twilio_token)

    if use_compact:
        message_body = build_compact_message(patient_name, room_number,
                                             emergency_contact, medical_contact,
                                             medications, blood_group)
    else:
        message_body = build_multiline_message(patient_name, room_number,
                                               emergency_contact, medical_contact,
                                               medications, blood_group)

    try:
        sms = client.messages.create(
            body=message_body,
            from_=twilio_from,
            to=to_number
        )
        sid = sms.sid
        print("[OK] Message created. SID:", sid)

        last_status = None
        last_error_code = None
        last_error_message = None

        for i in range(poll_attempts):
            msg = client.messages(sid).fetch()
            last_status = msg.status
            last_error_code = msg.error_code
            last_error_message = msg.error_message
            print(f"[{i}] status={last_status}  error_code={last_error_code}  error_message={last_error_message}")
            if last_status in ("delivered", "failed", "undelivered"):
                break
            time.sleep(poll_seconds)

        return {
            "sid": sid,
            "status": last_status,
            "error_code": last_error_code,
            "error_message": last_error_message,
            "body_sent": message_body
        }

    except Exception as e:
        print("[ERROR] Exception while sending:", e)
        return {"error": str(e)}


# ------------------ Example usage ------------------
if __name__ == "__main__":
    patient_name = "M Samarth"
    room_number = "402"
    emergency_contact = "+919980143203"
    medical_contact = "+919812345678"
    medications = "Paracetamol 500mg, Vitamin-D"
    blood_group = "B+"

    result = send_emergency_sms(
        patient_name=patient_name,
        room_number=room_number,
        emergency_contact=emergency_contact,
        medical_contact=medical_contact,
        medications=medications,
        blood_group=blood_group,
        to_number=CARETAKER_NUMBER,
        use_compact=True
    )

    print("Final result:", result)
