# AeroSense — Backend

This is the FastAPI backend for the AeroSense project.

## 🚀 Getting Started

To install and run the backend:

1. Create a virtual environment:
   ```bash
   python -m venv venv
   ```
2. Activate the virtual environment:
   - **Windows**: `venv\Scripts\activate`
   - **macOS/Linux**: `source venv/bin/activate`

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy `.env.example` to `.env` and set your Supabase credentials.
5. Run the server:
   ```bash
   uvicorn main:app --reload
   ```

For full project setup and installation instructions, please refer to the **[root README.md](../README.md)**.
