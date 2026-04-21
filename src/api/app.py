"""
Main FastAPI application for financial document processing.
"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.routes.process import router as process_router
from src.api.schemas import HealthResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Financial Document Processing API test",
    description=(
        "API for processing invoice images and transaction CSV files "
        "to extract financial data and calculate taxes."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # dev only; tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(process_router)


@app.get(
    "/health",
    response_model=HealthResponse,
    summary="Health check",
    tags=["health"],
)
async def health_check() -> HealthResponse:
    logger.info("Health check called")
    return HealthResponse(
        status="healthy",
        message="API is running",
    )


@app.on_event("startup")
async def startup_event() -> None:
    logger.info("Financial Document Processing API starting up")


@app.on_event("shutdown")
async def shutdown_event() -> None:
    logger.info("Financial Document Processing API shutting down")