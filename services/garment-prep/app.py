"""FastAPI prep service. Runs on the booth laptop: uv run uvicorn app:app --port 8000"""

import logging

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from prep.encode import UnreadableImage, decode_image
from prep.pipeline import PrepError, run_prep
from prep.points import SUPPORTED

log = logging.getLogger("garment-prep")
app = FastAPI(title="garment-prep")


def _error(status: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": message})


@app.get("/health")
def health() -> dict:
    return {"ok": True}


@app.post("/prep")
async def prep(image: UploadFile = File(...), category: str = Form(...)):
    data = await image.read()
    try:
        decode_image(data)
    except UnreadableImage:
        return _error(400, "Unreadable image")
    if category not in SUPPORTED:
        return _error(422, "Unsupported category")
    try:
        return await run_in_threadpool(run_prep, data, category)
    except PrepError:
        return _error(422, "No garment found")
    except Exception:
        log.exception("prep failed")
        return _error(500, "Prep failed")
