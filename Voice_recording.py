import os, time, threading, subprocess, signal
from pathlib import Path
import wave
import numpy as np
import sounddevice as sd
from flask import Flask, send_from_directory, abort, render_template_string
import requests

# ---------------- TWILIO (edit) ----------------
TWILIO_SID   = ""
TWILIO_TOKEN = ""
TWILIO_FROM  = ""
TWILIO_TO    = ""

try:
    from twilio.rest import Client as TwilioClient
except Exception:
    TwilioClient = None

# ---------------- CONFIG ----------------
UPLOAD_DIR = Path.cwd() / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
SAMPLE_RATE = 16000
CHANNELS = 1
CHUNK_DURATION = 0.5
CHUNK_SIZE = int(SAMPLE_RATE * CHUNK_DURATION)

# 🔥 Lower threshold so the mic detects normal talking
THRESHOLD = 0.002

# Wait time before auto-stop
SILENCE_SECONDS_TO_STOP = 1.0
FLASK_PORT = 3000

def rms(a: np.ndarray):
    return float(np.sqrt(np.mean(np.square(a.astype(np.float32)))))

def listen_and_write_wav(out_path: Path):
    print("\n🎤 Listening... Speak to start recording.")
    recording_chunks = []
    recording_on = False
    silence_chunks = 0
    max_silence_chunks = int(SILENCE_SECONDS_TO_STOP / CHUNK_DURATION)

    try:
        while True:
            chunk = sd.rec(CHUNK_SIZE, samplerate=SAMPLE_RATE, channels=CHANNELS, dtype='int16', blocking=True)
            arr = np.asarray(chunk).reshape(-1, CHANNELS).flatten().astype(np.float32) / 32768.0
            level = rms(arr)

            if not recording_on:
                if level > THRESHOLD:
                    print("🎙 Voice detected — recording started.")
                    recording_on = True
                    recording_chunks.append(chunk.copy())
            else:
                recording_chunks.append(chunk.copy())

                if level < THRESHOLD:
                    silence_chunks += 1
                    if silence_chunks >= max_silence_chunks:
                        print("🛑 Silence detected — stopping recording.")
                        break
                else:
                    silence_chunks = 0

    except Exception as e:
        raise RuntimeError(f"Microphone capture error: {e}")

    data = np.concatenate(recording_chunks, axis=0)
    with wave.open(str(out_path), 'wb') as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(data.tobytes())

    print(f"📁 Saved: {out_path.name}")
    return out_path

def convert_to_ogg_if_ffmpeg(wav_path: Path):
    ogg_path = wav_path.with_suffix('.ogg')
    try:
        proc = subprocess.run(["ffmpeg","-y","-i",str(wav_path),"-c:a","libopus",str(ogg_path)],
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if proc.returncode == 0:
            print("🔄 Converted to OGG:", ogg_path.name)
            return ogg_path
        return None
    except FileNotFoundError:
        print("⚠ ffmpeg not found — using WAV")
        return None

# -------- Flask server ----------
app = Flask(__name__, static_folder=str(Path.cwd()), static_url_path='')

@app.route('/')
def home():
    return "Server running. /uploads shows files."

@app.route('/uploads/')
def uploads_index():
    files = sorted([f.name for f in UPLOAD_DIR.iterdir() if f.is_file()], reverse=True)
    html = "<h3>📂 Voice Messages</h3><ul>" + "".join(f'<li><a href=\"/uploads/{f}\">{f}</a></li>' for f in files) + "</ul>"
    return render_template_string(html)

@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(str(UPLOAD_DIR), filename, as_attachment=False)

def start_flask_server():
    def run():
        app.run(port=FLASK_PORT, debug=False, use_reloader=False)
    threading.Thread(target=run, daemon=True).start()
    time.sleep(1)
    print(f"🌍 Local: http://127.0.0.1:{FLASK_PORT}/uploads/")

def start_ngrok_process():
    try:
        proc = subprocess.Popen(["ngrok","http", str(FLASK_PORT)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    except FileNotFoundError:
        return None, None

    time.sleep(3)
    try:
        r = requests.get("http://127.0.0.1:4040/api/tunnels")
        for t in r.json().get("tunnels", []):
            if t.get("proto") == "https":
                return t.get("public_url"), proc
    except:
        return None, proc

def send_sms_with_link(media_url: str):
    client = TwilioClient(TWILIO_SID, TWILIO_TOKEN)
    msg = client.messages.create(body=f"🚨 Voice Alert: {media_url}", from_=TWILIO_FROM, to=TWILIO_TO)
    print("📩 SMS Sent:", msg.sid)

def main():
    start_flask_server()
    print("🚀 Starting ngrok...")
    public_base, ngrok_proc = start_ngrok_process()

    if not public_base:
        print("⚠ ngrok failed — enter URL manually")
        public_base = input("Paste HTTPS URL: ").strip()

    print("🌐 Public URL:", public_base)

    print("\n🎧 System Armed — waiting for voice...")
    try:
        while True:
            ts = int(time.time() * 1000)
            wav_path = UPLOAD_DIR / f"{ts}-voice.wav"

            try:
                listen_and_write_wav(wav_path)
            except Exception as e:
                print("⚠ Recording error:", e)
                continue

            ogg = convert_to_ogg_if_ffmpeg(wav_path)
            media_file = ogg.name if ogg else wav_path.name
            media_url = f"{public_base}/uploads/{media_file}"

            print("🔗 File URL:", media_url)

            try:
                send_sms_with_link(media_url)
            except Exception as e:
                print("❌ SMS failed:", e)

            print("\n⏳ Ready for next recording...")
            time.sleep(0.5)

    except KeyboardInterrupt:
        print("\n🛑 System stopped.")
        if ngrok_proc:
            ngrok_proc.kill()

if __name__ == "__main__":
    main()
