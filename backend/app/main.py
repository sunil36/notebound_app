from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.exceptions import AppError
from app.routers import chapters, search, sections, topics


def create_app() -> FastAPI:
    app = FastAPI(
        title="Notebound API",
        version="1.0.0",
        description="Personal topic-wise notes API",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    api_prefix = "/api/v1"
    app.include_router(chapters.router, prefix=api_prefix)
    app.include_router(topics.router, prefix=api_prefix)
    app.include_router(sections.router, prefix=api_prefix)
    app.include_router(search.router, prefix=api_prefix)

    return app


app = create_app()
