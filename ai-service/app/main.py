from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health, resume, match, interview, transcribe

app = FastAPI(title="RefJobb AI Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # this service is only ever called server-to-server, never from a browser
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(resume.router)
app.include_router(match.router)
app.include_router(interview.router)
app.include_router(transcribe.router)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": "Internal AI service error"})

from app.routers import jd
app.include_router(jd.router)

from app.routers import pro
app.include_router(pro.router)
