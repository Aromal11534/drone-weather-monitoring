# AeroSense — Weather Monitoring & Gas Alert System

AeroSense is a real-time atmospheric gas monitoring system that uses ESP32 sensors to detect and analyze various gases, providing environmental insights and safety alerts via a web dashboard.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your machine:

- **Python 3.10+** (for the backend)
- **Node.js (v18+) & npm** (for the frontend)
- **Arduino IDE** (for the ESP32 hardware)
- **Git**

---

## 🚀 Installation & Setup

After cloning the repository, follow these steps to set up the project on your PC.

### 1. Backend Setup (FastAPI)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **Windows**: `venv\Scripts\activate`
   - **macOS/Linux**: `source venv/bin/activate`

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Configure environment variables:
   - Copy `.env.example` to a new file named `.env`.
   - Update the values in `.env` with your Supabase credentials and a secure `JWT_SECRET`.

---

### 2. Frontend Setup (React/Vite)

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to a new file named `.env`.
   - Ensure `VITE_API_URL` points to your backend (default is `http://localhost:8000`).

---

### 3. ESP32 Hardware Setup

1. Open the Arduino IDE.
2. Install the following libraries via the **Library Manager**:
   - `DHT sensor library` by Adafruit
   - `ArduinoJson` by Benoit Blanchon
   - `Adafruit Unified Sensor`
3. Open the file: `esp32/weather_monitor/weather_monitor.ino`.
4. Update the following constants with your own credentials:
   - `WIFI_SSID`
   - `WIFI_PASSWORD`
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
5. Connect your ESP32 and upload the code.

---

## ⚡ Running the Project

To start both the backend and frontend servers simultaneously, use the provided orchestration script from the project root:

```bash
python start.py
```

- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🛠 Project Structure

- `backend/`: FastAPI server, gas analysis logic, and Supabase integration.
- `frontend/`: React dashboard with real-time charts and alert panels.
- `esp32/`: C++ firmware for the ESP32 sensor node.
- `start.py`: Script to launch both servers for local development.

---

## 📄 License
This project is for educational purposes as part of an ECE college project.
