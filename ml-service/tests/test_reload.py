import shutil
from pathlib import Path

import pytest
import torch

from app.model_loader import build_model
from conftest import INTERNAL_HEADERS, ML_DIR

TMP_DIR = ML_DIR / "tests" / "tmp"


@pytest.fixture()
def tmp_models():
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    created: list[Path] = []

    def _create(name: str, content: bytes) -> str:
        path = TMP_DIR / name
        path.write_bytes(content)
        created.append(path)
        return path.relative_to(ML_DIR).as_posix()

    yield _create

    for path in created:
        path.unlink(missing_ok=True)
    shutil.rmtree(TMP_DIR, ignore_errors=True)


@pytest.fixture(autouse=True)
def restore_active_model(client):
    yield
    from app.config import get_settings
    from app.model_loader import registry

    settings = get_settings()
    current = registry.current
    if current.version != settings.model_version:
        registry.reload(settings.active_model_path, settings.model_version)


def _reload(client, path: str, version: str | None = None):
    payload: dict[str, str] = {"path": path}
    if version is not None:
        payload["version"] = version
    return client.post("/internal/v1/reload", headers=INTERNAL_HEADERS, json=payload)


def test_reload_rejects_traversal(client):
    response = _reload(client, "../etc/passwd", "evil")
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "MODEL_PATH_INVALID"


def test_reload_rejects_absolute_path_outside_root(client):
    response = _reload(client, "C:/Windows/win.ini", "evil")
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "MODEL_PATH_INVALID"


def test_reload_missing_file(client):
    response = _reload(client, "model/versions/tidak-ada.pt", "v-missing")
    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "MODEL_NOT_FOUND"


def test_reload_corrupt_checkpoint_keeps_old_model(client, tmp_models):
    relative = tmp_models("rusak.pt", b"bukan checkpoint torch")

    response = _reload(client, relative, "v-rusak")
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "MODEL_INVALID"

    info = client.get("/internal/v1/model-info", headers=INTERNAL_HEADERS).json()
    assert info["version"] != "v-rusak"
    assert info["numClasses"] == 38


def test_reload_checkpoint_with_different_classes_is_rejected(client):
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    target = TMP_DIR / "sepuluh.pt"
    torch.save(
        {
            "state_dict": build_model(10).state_dict(),
            "class_names": [f"Kelas_{index}" for index in range(10)],
            "img_size": 224,
            "arch": "resnet50",
            "temperature": 1.0,
            "confidence_threshold": 0.7,
        },
        target,
    )

    try:
        response = _reload(client, target.relative_to(ML_DIR).as_posix(), "v-10")
        assert response.status_code == 422
        assert response.json()["detail"]["code"] == "MODEL_INVALID"

        info = client.get("/internal/v1/model-info", headers=INTERNAL_HEADERS).json()
        assert info["version"] != "v-10"
        assert info["numClasses"] == 38
    finally:
        target.unlink(missing_ok=True)


def test_reload_valid_checkpoint_swaps_version(client):
    response = _reload(client, "model/active/plantvillage_resnet50.pt", "v-baru")
    assert response.status_code == 200
    body = response.json()
    assert body["version"] == "v-baru"
    assert body["numClasses"] == 38

    info = client.get("/internal/v1/model-info", headers=INTERNAL_HEADERS).json()
    assert info["version"] == "v-baru"

    prediction = client.post(
        "/internal/v1/predict",
        headers=INTERNAL_HEADERS,
        files={"file": ("daun.png", b"", "image/png")},
    )
    assert prediction.status_code == 400
