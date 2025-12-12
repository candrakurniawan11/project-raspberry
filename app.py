from flask import Flask, render_template, jsonify
import random
import time

# ==========================================
#  Inisialisasi Aplikasi Flask
# ==========================================
app = Flask(__name__)

# ==========================================
#  Tema Dashboard (dark seperti monitor RS)
# ==========================================
UI_THEME = "dark"   # pilihan: "dark" / "light"


# ==========================================
#  Fungsi Simulasi Data EKG / Heartbeat
# ==========================================
def generate_simulated_ekg_data():
    bpm = random.randint(50, 120)

    if bpm < 60:
        status = "bradycardia"
        text = "Bradycardia (Detak Lambat)"
    elif bpm > 100:
        status = "tachycardia"
        text = "Tachycardia (Detak Cepat)"
    else:
        status = "normal"
        text = "Normal"

    return {
        "timestamp": time.time(),
        "bpm": bpm,
        "status": status,
        "status_text": text
    }


# ==========================================
#  Rute Dashboard (Frontend)
# ==========================================
@app.route("/")
def index():
    return render_template("index.html", theme=UI_THEME)


# ==========================================
#  Rute API untuk data realtime (Backend)
# ==========================================
@app.route("/api/ekg", methods=["GET"])
def api_ekg():
    return jsonify(generate_simulated_ekg_data())


# ==========================================
#  Menjalankan Server Flask
# ==========================================
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
