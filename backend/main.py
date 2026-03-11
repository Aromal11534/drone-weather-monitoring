from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers.auth_router import router as auth_router
from routers.sensor_router import router as sensor_router

# Create SQLite tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AeroSense — Weather Monitoring & Gas Alert System",
    description="Real-time atmospheric gas monitoring dashboard with ESP32 sensors",
    version="1.0.0",
)

# CORS — allow all origins in development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(auth_router)
app.include_router(sensor_router)


@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "online",
        "service": "AeroSense API",
        "version": "1.0.0",
    }
