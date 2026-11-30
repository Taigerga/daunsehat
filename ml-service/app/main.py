import secrets
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile

from .config import get_settings
from .model_loader import (
    ModelInvalid,
    ModelNotFound,
    ModelPathInvalid,
    registry,
    resolve_model_path,
)
from .preprocess import UnsupportedImageFormat
from .predictor import predict_bytes
from .schemas import (
    HealthResponse,
    ModelInfoResponse,
    PredictResponse,
    ReloadRequest,
    ReloadResponse,
)

settings = get_settings()

MAX_UPLOAD_BYTES = 10 * 1024 * 1024


@asynccontextmanager
async def lifespan(_: FastAPI):
    registry.load(settings.active_model_path, settings.model_version)
    yield


app = FastAPI(
    title="DaunSehat ML Service",
    version="1.0.0",
    description="Layanan inferensi internal. Tidak diekspos ke publik.",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


def require_internal_key(
    x_internal_key: str | None = Header(default=None, alias="X-Internal-Key"),
) -> None:
    if x_internal_key is None or not secrets.compare_digest(x_internal_key, settings.internal_key):
        raise HTTPException(
            status_code=401,
            detail={
                "code": "UNAUTHORIZED_INTERNAL",
                "message": "Kunci internal tidak valid.",
            },
        )


@app.get("/internal/v1/health", response_model=HealthResponse)
def health(_: None = Depends(require_internal_key)) -> HealthResponse:
    current = registry.current
    return HealthResponse(
        status="ok",
        device=current.device.type,
        modelVersion=current.version,
        modelLoaded=registry.is_loaded,
    )


@app.get("/internal/v1/model-info", response_model=ModelInfoResponse)
def model_info(_: None = Depends(require_internal_key)) -> ModelInfoResponse:
    return registry.current.info()


@app.post("/internal/v1/predict", response_model=PredictResponse)
def predict(
    _: None = Depends(require_internal_key),
    file: UploadFile = File(...),
) -> PredictResponse:
    data = file.file.read()
    if not data:
        raise HTTPException(
            status_code=400,
            detail={"code": "EMPTY_FILE", "message": "Berkas gambar kosong."},
        )
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail={"code": "FILE_TOO_LARGE", "message": "Ukuran gambar melebihi 10 MB."},
        )

    try:
        return predict_bytes(data)
    except UnsupportedImageFormat as error:
        raise HTTPException(
            status_code=415,
            detail={"code": "UNSUPPORTED_IMAGE", "message": str(error)},
        ) from error


@app.post("/internal/v1/reload", response_model=ReloadResponse)
def reload_model(
    payload: ReloadRequest,
    _: None = Depends(require_internal_key),
) -> ReloadResponse:
    try:
        path = resolve_model_path(settings.model_root, payload.path)
    except ModelPathInvalid as error:
        raise HTTPException(
            status_code=400,
            detail={"code": "MODEL_PATH_INVALID", "message": str(error)},
        ) from error

    try:
        loaded = registry.reload(path, payload.version or settings.model_version)
    except ModelNotFound as error:
        raise HTTPException(
            status_code=404,
            detail={"code": "MODEL_NOT_FOUND", "message": str(error)},
        ) from error
    except ModelInvalid as error:
        raise HTTPException(
            status_code=422,
            detail={"code": "MODEL_INVALID", "message": str(error)},
        ) from error

    return ReloadResponse(**loaded.info().model_dump())
