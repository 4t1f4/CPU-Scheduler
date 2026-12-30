from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers.cpu import router as cpu_router
from routers.disk import router as disk_router
from routers.page_replacement import router as page_router
from routers.deadlock import router as deadlock_router


app = FastAPI()


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "OS Algorithm Simulator Backend is Running!"}


# CPU Scheduling
app.include_router(
    cpu_router,
    prefix="/api/cpu"
)


# Disk Scheduling
app.include_router(
    disk_router,
    prefix="/api/disk"
)


# Page Replacement
app.include_router(
    page_router,
    prefix="/api/page-replacement"
)


# Deadlock
app.include_router(
    deadlock_router,
    prefix="/api/deadlock"
)