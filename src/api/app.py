"""
app.py — điểm khởi động FastAPI cho VIN Tax Agent.

Chạy:
    uvicorn src.api.app:app --reload --host 0.0.0.0 --port 8000
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ..io_encoding import ensure_stdio_utf8
from .routes import upload, extraction, tax, explain, correction, report, jobs

# Trước mọi request / BackgroundTask — tránh UnicodeEncodeError (emoji, tiếng Việt) trên Windows.
ensure_stdio_utf8()


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_stdio_utf8()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="VIN Tax Agent API",
    version="1.0.0",
    description=(
        "Backend tính thuế GTGT + TNCN cho hộ kinh doanh TMĐT Việt Nam.\n\n"
        "**Luồng sử dụng:**\n"
        "1. `POST /api/upload` — tải file CSV + hóa đơn, nhận `job_id`\n"
        "2. `GET  /api/{job_id}/extraction` — kết quả CSV + OCR\n"
        "3. `GET  /api/{job_id}/tax` — kết quả tính thuế + cảnh báo\n"
        "4. `GET  /api/{job_id}/explain` — giải thích từng cảnh báo\n"
        "5. `POST /api/{job_id}/correction` — sửa dữ liệu, tính lại thuế"
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health", tags=["Health"])
def api_health():
    return {"status": "ok", "service": "VIN Tax Agent API"}


app.include_router(jobs.router,        prefix="/api", tags=["0. Jobs"])
app.include_router(upload.router,     prefix="/api", tags=["1. Upload"])
app.include_router(extraction.router, prefix="/api", tags=["2. Extraction"])
app.include_router(tax.router,        prefix="/api", tags=["3. Tax"])
app.include_router(explain.router,    prefix="/api", tags=["4. Explain"])
app.include_router(correction.router, prefix="/api", tags=["5. Correction"])
app.include_router(report.router,     prefix="/api", tags=["6. Report"])


@app.get("/", tags=["Health"])
def health():
    return {"status": "ok", "service": "VIN Tax Agent API"}
