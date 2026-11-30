import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

ML_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = ML_DIR.parent

# Membaca .env di root repo agar ML_INTERNAL_KEY dan ML_MODEL_ROOT konsisten
# dengan backend. Variabel environment yang sudah ada tidak ditimpa.
load_dotenv(REPO_ROOT / ".env", override=False)


@dataclass(frozen=True)
class Settings:
    internal_key: str
    model_root: Path
    model_version: str
    active_model_path: Path


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    internal_key = os.getenv("ML_INTERNAL_KEY", "").strip()
    if not internal_key:
        raise RuntimeError(
            "ML_INTERNAL_KEY kosong. Isi nilainya di .env sebelum menjalankan ML service."
        )

    model_root = Path(os.getenv("ML_MODEL_ROOT") or ML_DIR).resolve()
    model_version = os.getenv("ML_MODEL_VERSION", "resnet50-plantvillage-v1").strip()

    return Settings(
        internal_key=internal_key,
        model_root=model_root,
        model_version=model_version,
        active_model_path=model_root / "model" / "active" / "plantvillage_resnet50.pt",
    )
