# ============================================================
# FRIDAY AI + PYTHON WEBSOCKET SERVER (for page2.html)
# ============================================================

import speech_recognition as sr
import pyttsx3
from openai import OpenAI
import asyncio
import websockets
import threading

# ============================================================
# 1. TTS SETUP (pyttsx3)
# ============================================================

engine = pyttsx3.init('sapi5')
voices = engine.getProperty("voices")
engine.setProperty("voice", voices[1].id if len(voices) > 1 else voices[0].id)

def speak(text):
    print("Friday:", text)
    engine.say(text)
    engine.runAndWait()


# ============================================================
# 2. GROQ AI SETUP
# ============================================================

GROQ_API_KEY = ""  # ← your key goes here

client = OpenAI(
    api_key=GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1"
)

def ask_groq(prompt):
    try:
        response = client.chat.completions.create(
            model="moonshotai/kimi-k2-instruct-0905",
            messages=[{"role": "user", "content": prompt}]
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        return "AI error: " + str(e)


# ============================================================
# 3. SPEECH INPUT (NO emojis)
# ============================================================

def listen():
    r = sr.Recognizer()
    with sr.Microphone() as source:
        print("Listening...")
        r.adjust_for_ambient_noise(source, duration=0.7)
        audio = r.listen(source)

    try:
        query = r.recognize_google(audio, language='en-in')
        print("You said:", query)
        return query
    except:
        return None


# ============================================================
# 4. PYTHON WEBSOCKET SERVER → page2.html connects to this
# ============================================================

connected_clients = set()

async def python_ws_handler(websocket, path):
    connected_clients.add(websocket)
    print("Browser connected to Python WebSocket")

    try:
        async for msg in websocket:
            print("From Browser:", msg)
    except:
        pass
    finally:
        connected_clients.remove(websocket)


def start_python_ws():
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    ws_server = websockets.serve(python_ws_handler, "localhost", 8765)
    loop.run_until_complete(ws_server)
    loop.run_forever()


# Start WS server in background thread
threading.Thread(target=start_python_ws, daemon=True).start()


# ============================================================
# 5. SEND COMMANDS TO PAGE (animation)
# ============================================================

async def send_to_page(msg):
    for client in connected_clients:
        try:
            await client.send(msg)
        except:
            pass


# ============================================================
# 6. MAIN FRIDAY LOOP
# ============================================================

def friday_main():
    speak("Friday online. How can I help you boss?")

    while True:
        query = listen()
        if not query:
            continue
        
        query = query.lower()

        # Animation start
        if "start animation" in query:
            asyncio.run(send_to_page("START_ANIMATION"))
            speak("Animation started on the webpage.")
            continue

        # Animation stop
        if "stop animation" in query:
            asyncio.run(send_to_page("STOP_ANIMATION"))
            speak("Animation stopped on the webpage.")
            continue

        # Exit Friday
        if "exit" in query or "goodbye" in query:
            speak("Goodbye boss.")
            break

        # AI Reply
        response = ask_groq(query)
        speak(response)


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":
    friday_main()
