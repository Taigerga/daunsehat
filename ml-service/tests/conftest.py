import io
import os
from pathlib import Path

import pytest

ML_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = ML_DIR.parent

os.environ.setdefault("ML_INTERNAL_KEY", "test-internal-key")
os.environ.setdefault("ML_MODEL_ROOT", str(ML_DIR))
os.environ.setdefault("ML_MODEL_VERSION", "test-resnet50-plantvillage")

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from app.main import app  # noqa: E402

INTERNAL_HEADERS = {"X-Internal-Key": os.environ["ML_INTERNAL_KEY"]}


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def loaded_model(client):
    from app.model_loader import registry

    return registry.current


def _image_bytes(image: Image.Image, image_format: str = "PNG") -> bytes:
    buffer = io.BytesIO()
    image.save(buffer, format=image_format)
    return buffer.getvalue()


@pytest.fixture()
def png_bytes() -> bytes:
    return _image_bytes(Image.new("RGB", (300, 200), (60, 140, 60)))


@pytest.fixture()
def noise_png_bytes() -> bytes:
    import numpy as np

    rng = np.random.default_rng(1234)
    pixels = rng.integers(0, 256, size=(224, 224, 3), dtype=np.uint8)
    return _image_bytes(Image.fromarray(pixels, mode="RGB"))


@pytest.fixture()
def rgba_png_bytes() -> bytes:
    return _image_bytes(Image.new("RGBA", (240, 240), (20, 120, 20, 128)))


@pytest.fixture()
def gif_bytes() -> bytes:
    return _image_bytes(Image.new("RGB", (64, 64), (0, 128, 0)), image_format="GIF")
