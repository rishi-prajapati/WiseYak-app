from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional
import psycopg2
import psycopg2.extras
import os
import uuid
import shutil

app = FastAPI(title="Wiseyak User Directory API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory
UPLOAD_DIR = "/app/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# DB connection
def get_db():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "10.14.247.50"),
        database=os.getenv("DB_NAME", "userdb"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", ""),
        port=os.getenv("DB_PORT", "5432"),
    )

class UserCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    department: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/users")
def get_users():
    conn = get_db()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT * FROM users ORDER BY created_at DESC")
    users = cur.fetchall()
    cur.close()
    conn.close()
    return users

@app.get("/api/users/{user_id}")
def get_user(user_id: int):
    conn = get_db()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
    user = cur.fetchone()
    cur.close()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/api/users", status_code=201)
async def create_user(
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(None),
    department: str = Form(None),
    profile_picture: UploadFile = File(None),
):
    pic_path = None
    if profile_picture and profile_picture.filename:
        ext = profile_picture.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        with open(filepath, "wb") as f:
            shutil.copyfileobj(profile_picture.file, f)
        pic_path = f"/uploads/{filename}"

    conn = get_db()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        cur.execute(
            """INSERT INTO users (name, email, phone, department, profile_picture)
               VALUES (%s, %s, %s, %s, %s) RETURNING *""",
            (name, email, phone, department, pic_path),
        )
        user = cur.fetchone()
        conn.commit()
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        raise HTTPException(status_code=400, detail="Email already exists")
    finally:
        cur.close()
        conn.close()
    return user

@app.put("/api/users/{user_id}")
async def update_user(
    user_id: int,
    name: str = Form(None),
    email: str = Form(None),
    phone: str = Form(None),
    department: str = Form(None),
    profile_picture: UploadFile = File(None),
):
    conn = get_db()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
    user = cur.fetchone()
    if not user:
        cur.close()
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")

    pic_path = user["profile_picture"]
    if profile_picture and profile_picture.filename:
        ext = profile_picture.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        with open(filepath, "wb") as f:
            shutil.copyfileobj(profile_picture.file, f)
        pic_path = f"/uploads/{filename}"

    updated_name = name or user["name"]
    updated_email = email or user["email"]
    updated_phone = phone or user["phone"]
    updated_dept = department or user["department"]

    try:
        cur.execute(
            """UPDATE users SET name=%s, email=%s, phone=%s, department=%s, profile_picture=%s
               WHERE id=%s RETURNING *""",
            (updated_name, updated_email, updated_phone, updated_dept, pic_path, user_id),
        )
        updated = cur.fetchone()
        conn.commit()
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        raise HTTPException(status_code=400, detail="Email already exists")
    finally:
        cur.close()
        conn.close()
    return updated

@app.delete("/api/users/{user_id}")
def delete_user(user_id: int):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE id = %s", (user_id,))
    if not cur.fetchone():
        cur.close()
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")
    cur.execute("DELETE FROM users WHERE id = %s", (user_id,))
    conn.commit()
    cur.close()
    conn.close()
    return {"message": "User deleted successfully"}
