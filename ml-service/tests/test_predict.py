import base64
import io

from PIL import Image

from conftest import INTERNAL_HEADERS


def _post_predict(client, data: bytes, filename: str, content_type: str):
    return client.post(
        "/internal/v1/predict",
        headers=INTERNAL_HEADERS,
        files={"file": (filename, data, content_type)},
    )


def test_predict_requires_internal_key(client, png_bytes):
    response = client.post(
        "/internal/v1/predict",
        files={"file": ("daun.png", png_bytes, "image/png")},
    )
    assert response.status_code == 401


def test_predict_returns_sorted_top3(client, png_bytes):
    response = _post_predict(client, png_bytes, "daun.png", "image/png")
    assert response.status_code == 200
    body = response.json()

    top3 = body["top3"]
    assert len(top3) == 3
    probabilities = [candidate["probability"] for candidate in top3]
    assert probabilities == sorted(probabilities, reverse=True)
    assert sum(probabilities) <= 1.0 + 1e-6
    assert body["modelVersion"] == "test-resnet50-plantvillage"
    assert body["threshold"] == 0.7
    assert body["latencyMs"] > 0
    assert all(set(candidate) == {"classIndex", "className", "probability"} for candidate in top3)


def test_predict_abstains_on_noise(client, noise_png_bytes):
    response = _post_predict(client, noise_png_bytes, "noise.png", "image/png")
    assert response.status_code == 200
    body = response.json()
    assert body["abstained"] is True
    assert body["top3"][0]["probability"] < 0.7


def test_predict_is_deterministic(client, png_bytes):
    first = _post_predict(client, png_bytes, "daun.png", "image/png").json()
    second = _post_predict(client, png_bytes, "daun.png", "image/png").json()

    assert first["top3"] == second["top3"]
    assert first["abstained"] == second["abstained"]


def test_predict_returns_decodable_gradcam(client, png_bytes):
    response = _post_predict(client, png_bytes, "daun.png", "image/png")
    body = response.json()
    assert not body["gradcamPng"].startswith("data:")

    overlay = Image.open(io.BytesIO(base64.b64decode(body["gradcamPng"], validate=True)))
    assert overlay.size == (224, 224)
    assert overlay.mode == "RGB"


def test_predict_rejects_gif(client, gif_bytes):
    response = _post_predict(client, gif_bytes, "daun.gif", "image/gif")
    assert response.status_code == 415
    assert response.json()["detail"]["code"] == "UNSUPPORTED_IMAGE"


def test_predict_rejects_empty_file(client):
    response = _post_predict(client, b"", "kosong.png", "image/png")
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "EMPTY_FILE"


def test_predict_rejects_missing_file(client):
    response = client.post("/internal/v1/predict", headers=INTERNAL_HEADERS)
    assert response.status_code == 422
