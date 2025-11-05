from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRES_IN = os.environ.get('JWT_EXPIRES_IN', '7d')

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI(title="METAPSIS API")
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # 'patient', 'psychologist', 'admin'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Optional[str] = 'patient'

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class QuestionnaireAnswer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    patient_name: str
    answers: Dict[str, Any]
    completed: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuestionnaireCreate(BaseModel):
    answers: Dict[str, Any]
    completed: bool = False

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessageCreate(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    message_id: str

class EmotionData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    emotion: str
    confidence: float
    expressions: Dict[str, float]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EmotionCreate(BaseModel):
    emotion: str
    confidence: float
    expressions: Dict[str, float]

class PatientSummary(BaseModel):
    user: User
    questionnaire: Optional[QuestionnaireAnswer] = None
    total_messages: int = 0
    recent_emotions: List[EmotionData] = []

# ==================== AUTH UTILITIES ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str, email: str, role: str) -> str:
    expires_delta = timedelta(days=7)
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode = {"user_id": user_id, "email": email, "role": role, "exp": expire}
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        email = payload.get('email')
        role = payload.get('role')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"user_id": user_id, "email": email, "role": role}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def determine_role(email: str) -> str:
    """Auto-determine role based on email"""
    if email == "admin@metapsis.com":
        return "admin"
    # You can add more logic here, e.g., check if email ends with @psychologist.metapsis.com
    # For now, we'll check the database
    return "patient"  # default

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Determine role
    if user_data.role not in ['patient', 'psychologist', 'admin']:
        user_data.role = determine_role(user_data.email)
    
    # Hash password and create user
    hashed_password = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed_password
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    return user

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create token
    user = User(
        id=user_doc['id'],
        email=user_doc['email'],
        name=user_doc['name'],
        role=user_doc['role'],
        created_at=datetime.fromisoformat(user_doc['created_at']) if isinstance(user_doc['created_at'], str) else user_doc['created_at']
    )
    
    access_token = create_access_token(user.id, user.email, user.role)
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(
        id=user_doc['id'],
        email=user_doc['email'],
        name=user_doc['name'],
        role=user_doc['role'],
        created_at=datetime.fromisoformat(user_doc['created_at']) if isinstance(user_doc['created_at'], str) else user_doc['created_at']
    )

# ==================== QUESTIONNAIRE ROUTES ====================

@api_router.post("/questionnaire", response_model=QuestionnaireAnswer)
async def save_questionnaire(questionnaire: QuestionnaireCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Only patients can submit questionnaires")
    
    # Check if questionnaire already exists
    existing = await db.questionnaires.find_one({"patient_id": current_user['user_id']})
    
    user_doc = await db.users.find_one({"id": current_user['user_id']})
    
    questionnaire_obj = QuestionnaireAnswer(
        patient_id=current_user['user_id'],
        patient_name=user_doc['name'],
        answers=questionnaire.answers,
        completed=questionnaire.completed
    )
    
    doc = questionnaire_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    if existing:
        await db.questionnaires.update_one(
            {"patient_id": current_user['user_id']},
            {"$set": doc}
        )
    else:
        await db.questionnaires.insert_one(doc)
    
    return questionnaire_obj

@api_router.get("/questionnaire", response_model=QuestionnaireAnswer)
async def get_questionnaire(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Only patients can view their questionnaire")
    
    questionnaire = await db.questionnaires.find_one({"patient_id": current_user['user_id']})
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionnaire not found")
    
    return QuestionnaireAnswer(**questionnaire)

@api_router.get("/questionnaire/{patient_id}", response_model=QuestionnaireAnswer)
async def get_patient_questionnaire(patient_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['psychologist', 'admin']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    questionnaire = await db.questionnaires.find_one({"patient_id": patient_id})
    if not questionnaire:
        raise HTTPException(status_code=404, detail="Questionnaire not found")
    
    return QuestionnaireAnswer(**questionnaire)

# ==================== CHAT ROUTES ====================

@api_router.post("/chat", response_model=ChatResponse)
async def send_chat_message(message_data: ChatMessageCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Only patients can use the chat")
    
    # Save user message
    user_message = ChatMessage(
        patient_id=current_user['user_id'],
        role='user',
        content=message_data.message
    )
    
    user_msg_dict = user_message.model_dump()
    user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
    await db.chat_messages.insert_one(user_msg_dict)
    
    # Get chat history
    history = await db.chat_messages.find(
        {"patient_id": current_user['user_id']}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    # Get user's questionnaire for context
    user_doc = await db.users.find_one({"id": current_user['user_id']})
    questionnaire = await db.questionnaires.find_one({"patient_id": current_user['user_id']})
    
    patient_name = questionnaire.get('answers', {}).get('preferred_name', user_doc['name']) if questionnaire else user_doc['name']
    
    # Create AI chat
    try:
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=f"patient_{current_user['user_id']}",
            system_message=f"Eres un asistente terapéutico empático y profesional. El nombre del paciente es {patient_name}. Proporciona apoyo emocional, escucha activa y respuestas reflexivas. No diagnostiques ni reemplaces la terapia profesional."
        ).with_model("openai", "gpt-4o")
        
        ai_message = UserMessage(text=message_data.message)
        response = await chat.send_message(ai_message)
        
        # Save assistant message
        assistant_message = ChatMessage(
            patient_id=current_user['user_id'],
            role='assistant',
            content=response
        )
        
        assistant_msg_dict = assistant_message.model_dump()
        assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
        await db.chat_messages.insert_one(assistant_msg_dict)
        
        return ChatResponse(response=response, message_id=assistant_message.id)
        
    except Exception as e:
        logging.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail="Error processing chat message")

@api_router.get("/chat/history", response_model=List[ChatMessage])
async def get_chat_history(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Access denied")
    
    messages = await db.chat_messages.find(
        {"patient_id": current_user['user_id']}
    ).sort("timestamp", 1).to_list(1000)
    
    return [ChatMessage(**msg) for msg in messages]

@api_router.get("/chat/history/{patient_id}", response_model=List[ChatMessage])
async def get_patient_chat_history(patient_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['psychologist', 'admin']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    messages = await db.chat_messages.find(
        {"patient_id": patient_id}
    ).sort("timestamp", 1).to_list(1000)
    
    return [ChatMessage(**msg) for msg in messages]

# ==================== EMOTIONS ROUTES ====================

@api_router.post("/emotions", response_model=EmotionData)
async def save_emotion(emotion: EmotionCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Only patients can save emotions")
    
    emotion_obj = EmotionData(
        patient_id=current_user['user_id'],
        emotion=emotion.emotion,
        confidence=emotion.confidence,
        expressions=emotion.expressions
    )
    
    doc = emotion_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    await db.emotions.insert_one(doc)
    return emotion_obj

@api_router.get("/emotions", response_model=List[EmotionData])
async def get_emotions(limit: int = 50, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'patient':
        raise HTTPException(status_code=403, detail="Access denied")
    
    emotions = await db.emotions.find(
        {"patient_id": current_user['user_id']}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return [EmotionData(**e) for e in emotions]

@api_router.get("/emotions/{patient_id}", response_model=List[EmotionData])
async def get_patient_emotions(patient_id: str, limit: int = 50, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['psychologist', 'admin']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    emotions = await db.emotions.find(
        {"patient_id": patient_id}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return [EmotionData(**e) for e in emotions]

# ==================== PATIENTS ROUTES (For Psychologists) ====================

@api_router.get("/patients", response_model=List[PatientSummary])
async def get_patients(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['psychologist', 'admin']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get all patients
    patients = await db.users.find({"role": "patient"}).to_list(100)
    
    patient_summaries = []
    for patient in patients:
        user = User(**patient)
        
        # Get questionnaire
        questionnaire = await db.questionnaires.find_one({"patient_id": patient['id']})
        questionnaire_obj = QuestionnaireAnswer(**questionnaire) if questionnaire else None
        
        # Count messages
        message_count = await db.chat_messages.count_documents({"patient_id": patient['id']})
        
        # Get recent emotions
        emotions = await db.emotions.find(
            {"patient_id": patient['id']}
        ).sort("timestamp", -1).limit(5).to_list(5)
        
        emotion_objs = [EmotionData(**e) for e in emotions]
        
        patient_summaries.append(PatientSummary(
            user=user,
            questionnaire=questionnaire_obj,
            total_messages=message_count,
            recent_emotions=emotion_objs
        ))
    
    return patient_summaries

@api_router.get("/patients/{patient_id}", response_model=PatientSummary)
async def get_patient_detail(patient_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['psychologist', 'admin']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    patient = await db.users.find_one({"id": patient_id, "role": "patient"})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    user = User(**patient)
    
    questionnaire = await db.questionnaires.find_one({"patient_id": patient_id})
    questionnaire_obj = QuestionnaireAnswer(**questionnaire) if questionnaire else None
    
    message_count = await db.chat_messages.count_documents({"patient_id": patient_id})
    
    emotions = await db.emotions.find(
        {"patient_id": patient_id}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    emotion_objs = [EmotionData(**e) for e in emotions]
    
    return PatientSummary(
        user=user,
        questionnaire=questionnaire_obj,
        total_messages=message_count,
        recent_emotions=emotion_objs
    )

# ==================== ADMIN ROUTES ====================

@api_router.post("/admin/psychologists", response_model=User)
async def create_psychologist(user_data: UserCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create psychologists")
    
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        role='psychologist'
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed_password
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    return user

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Access denied")
    
    users = await db.users.find({}, {"password": 0}).to_list(1000)
    return [User(**u) for u in users]

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "METAPSIS API is running", "status": "ok"}

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
