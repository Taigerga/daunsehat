from pydantic import BaseModel, Field


class ClassEntry(BaseModel):
    classIndex: int
    className: str


class HealthResponse(BaseModel):
    status: str
    device: str
    modelVersion: str
    modelLoaded: bool


class ModelInfoResponse(BaseModel):
    version: str
    arch: str
    imgSize: int
    numClasses: int
    temperature: float
    threshold: float
    classes: list[ClassEntry]


class PredictionCandidate(BaseModel):
    classIndex: int
    className: str
    probability: float


class PredictResponse(BaseModel):
    top3: list[PredictionCandidate]
    abstained: bool
    threshold: float
    temperature: float
    modelVersion: str
    gradcamPng: str
    latencyMs: int


class ReloadRequest(BaseModel):
    path: str = Field(min_length=1, max_length=255)
    version: str | None = Field(default=None, max_length=120)


class ReloadResponse(BaseModel):
    version: str
    arch: str
    imgSize: int
    numClasses: int
    temperature: float
    threshold: float
    classes: list[ClassEntry]
