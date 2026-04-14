from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Object Storage
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "rgpix-3d-viewer"
storage_key = None

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# MIME types for 3D models
MODEL_MIME_TYPES = {
    "glb": "model/gltf-binary",
    "gltf": "model/gltf+json",
    "obj": "text/plain",
    "fbx": "application/octet-stream",
    "stl": "application/sla",
}
ALLOWED_EXTENSIONS = {"glb", "gltf", "obj", "fbx", "stl"}
MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB

# FastAPI app
app = FastAPI()
api_router = APIRouter(prefix="/api")


# Pydantic Models
class ModelResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    format: str
    file_size: int
    created_at: str


@app.on_event("startup")
async def startup():
    try:
        init_storage()
        logger.info("Object storage initialized successfully")
    except Exception as e:
        logger.error(f"Object storage init failed: {e}")


@api_router.get("/")
async def root():
    return {"message": "RGpix-3D-Viewer API"}


@api_router.post("/models/upload", response_model=ModelResponse)
async def upload_model(file: UploadFile = File(...)):
    filename = file.filename or "model.glb"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"Unsupported format: .{ext}. Allowed: {', '.join(ALLOWED_EXTENSIONS)}")

    data = await file.read()
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(400, f"File too large. Max: {MAX_FILE_SIZE // (1024*1024)}MB")

    file_id = str(uuid.uuid4())
    storage_path = f"{APP_NAME}/models/{file_id}.{ext}"
    content_type = MODEL_MIME_TYPES.get(ext, "application/octet-stream")

    result = put_object(storage_path, data, content_type)

    model_doc = {
        "id": file_id,
        "name": filename,
        "format": ext,
        "file_size": len(data),
        "storage_path": result["path"],
        "content_type": content_type,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.models.insert_one(model_doc)

    return ModelResponse(
        id=model_doc["id"],
        name=model_doc["name"],
        format=model_doc["format"],
        file_size=model_doc["file_size"],
        created_at=model_doc["created_at"]
    )


@api_router.get("/models", response_model=List[ModelResponse])
async def list_models():
    models = await db.models.find(
        {"is_deleted": False}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return [ModelResponse(**m) for m in models]


@api_router.get("/models/{model_id}")
async def get_model(model_id: str):
    model = await db.models.find_one({"id": model_id, "is_deleted": False}, {"_id": 0})
    if not model:
        raise HTTPException(404, "Model not found")
    return {
        "id": model["id"],
        "name": model["name"],
        "format": model["format"],
        "file_size": model["file_size"],
        "created_at": model["created_at"],
        "storage_path": model.get("storage_path", ""),
        "content_type": model.get("content_type", "")
    }


@api_router.get("/models/{model_id}/file")
async def get_model_file(model_id: str):
    model = await db.models.find_one({"id": model_id, "is_deleted": False}, {"_id": 0})
    if not model:
        raise HTTPException(404, "Model not found")

    data, _ = get_object(model["storage_path"])
    return Response(
        content=data,
        media_type=model.get("content_type", "application/octet-stream"),
        headers={
            "Content-Disposition": f'inline; filename="{model["name"]}"',
            "Access-Control-Expose-Headers": "Content-Disposition"
        }
    )


@api_router.delete("/models/{model_id}")
async def delete_model(model_id: str):
    result = await db.models.update_one(
        {"id": model_id, "is_deleted": False},
        {"$set": {"is_deleted": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(404, "Model not found")
    return {"message": "Model deleted"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
