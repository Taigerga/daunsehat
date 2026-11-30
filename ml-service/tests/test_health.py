from conftest import INTERNAL_HEADERS


def test_health_requires_internal_key(client):
    response = client.get("/internal/v1/health")
    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "UNAUTHORIZED_INTERNAL"


def test_health_rejects_wrong_key(client):
    response = client.get("/internal/v1/health", headers={"X-Internal-Key": "salah"})
    assert response.status_code == 401


def test_health_reports_loaded_model(client):
    response = client.get("/internal/v1/health", headers=INTERNAL_HEADERS)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["device"] in {"cuda", "cpu"}
    assert body["modelLoaded"] is True
    assert body["modelVersion"] == "test-resnet50-plantvillage"


def test_model_info_exposes_calibration_and_classes(client):
    response = client.get("/internal/v1/model-info", headers=INTERNAL_HEADERS)
    assert response.status_code == 200
    body = response.json()
    assert body["numClasses"] == 38
    assert body["imgSize"] == 224
    assert body["threshold"] == 0.7
    assert abs(body["temperature"] - 1.220980145) < 1e-6
    assert len(body["classes"]) == 38
    assert body["classes"][0] == {"classIndex": 0, "className": "Apple___Apple_scab"}
    assert body["classes"][37]["className"] == "Tomato___healthy"
