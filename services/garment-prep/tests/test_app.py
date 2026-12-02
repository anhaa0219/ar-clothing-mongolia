import pytest
from fastapi.testclient import TestClient

import app as app_module
from prep.pipeline import PrepError
from tests.fakes import jpeg_bytes

PREPPED = {"garmentPng": "aGk=", "partsPng": "aGk=", "width": 1, "height": 1, "points": {}}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(app_module, "run_prep", lambda image_bytes, category: PREPPED)
    return TestClient(app_module.app)


def test_health(client):
    assert client.get("/health").json() == {"ok": True}


def test_api_errors(client):
    assert client.post("/prep", files={"image": ("a.txt", b"nope")}, data={"category": "top"}).status_code == 400
    assert client.post("/prep", files={"image": ("a.jpg", jpeg_bytes(50, 50))}, data={"category": "hat"}).status_code == 422


def test_prep_ok(client):
    res = client.post("/prep", files={"image": ("a.jpg", jpeg_bytes(50, 50))}, data={"category": "top"})
    assert res.status_code == 200 and res.json() == PREPPED


def test_no_garment_is_422(client, monkeypatch):
    def fail(image_bytes, category):
        raise PrepError("empty")

    monkeypatch.setattr(app_module, "run_prep", fail)
    res = client.post("/prep", files={"image": ("a.jpg", jpeg_bytes(50, 50))}, data={"category": "top"})
    assert res.status_code == 422 and res.json() == {"error": "No garment found"}
