"""
AeroSense — Start Backend & Frontend
Run this script from the ECE folder to launch both servers.
"""

import subprocess
import sys
import os
import signal
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT, "backend")
FRONTEND_DIR = os.path.join(ROOT, "frontend")

processes = []


def cleanup(sig=None, frame=None):
    print("\n⏹  Shutting down...")
    for p in processes:
        try:
            p.terminate()
        except Exception:
            pass
    for p in processes:
        try:
            p.wait(timeout=5)
        except Exception:
            p.kill()
    print("✅ All servers stopped.")
    sys.exit(0)


signal.signal(signal.SIGINT, cleanup)
signal.signal(signal.SIGTERM, cleanup)


def main():
    print("═" * 50)
    print("  ⚡ AeroSense — Starting Servers")
    print("═" * 50)

    # Start backend
    print("\n🚀 Starting Backend (FastAPI)...")
    backend = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--reload", "--port", "8000"],
        cwd=BACKEND_DIR,
    )
    processes.append(backend)
    print("   → http://localhost:8000")

    time.sleep(1)

    # Start frontend
    print("\n🚀 Starting Frontend (React)...")
    frontend = subprocess.Popen(
        ["npm", "run", "dev"],
        cwd=FRONTEND_DIR,
        shell=True,
    )
    processes.append(frontend)
    print("   → http://localhost:5173")

    print("\n" + "═" * 50)
    print("  Press Ctrl+C to stop both servers")
    print("═" * 50 + "\n")

    # Wait for either process to exit
    while True:
        for p in processes:
            if p.poll() is not None:
                print(f"\n⚠  A server exited (code {p.returncode}). Shutting down...")
                cleanup()
        time.sleep(1)


if __name__ == "__main__":
    main()
