from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timedelta
import bcrypt
import os
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING, DESCENDING
from bson import ObjectId
import json

# Load environment variables
load_dotenv()

# MongoDB setup
MONGODB_URL = os.getenv('MONGODB_URL')
DB_NAME = os.getenv('DB_NAME', 'fit')
COLLECTION_NAME = os.getenv('COLLECTION_NAME', 'fitness')

client = MongoClient(MONGODB_URL)
db = client[DB_NAME]
collection = db[COLLECTION_NAME]

# Create indexes
try:
    collection.create_index([('type', ASCENDING)])
    collection.create_index([('userId', ASCENDING)])
    collection.create_index([('type', ASCENDING), ('userId', ASCENDING)])
    collection.create_index([('email', ASCENDING)], unique=True, sparse=True)
    print('✅ MongoDB indexes created successfully')
except Exception as e:
    print(f'⚠️ Index creation warning: {e}')

# FastAPI app
app = FastAPI(title='FitFortune API', version='1.0.0')

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function to convert ObjectId to string
def serialize_doc(doc):
    if doc and '_id' in doc:
        doc['id'] = str(doc['_id'])
        del doc['_id']
    return doc

# Pydantic models
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    username: Optional[str] = None
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class MealCreate(BaseModel):
    userId: str
    name: str
    calories: float
    protein: float
    carbs: float
    fats: float
    meal_type: Optional[str] = 'snack'
    consumed_at: Optional[str] = None

class MealUpdate(BaseModel):
    name: Optional[str] = None
    calories: Optional[float] = None
    protein: Optional[float] = None
    carbs: Optional[float] = None
    fats: Optional[float] = None
    meal_type: Optional[str] = None

class WaterLog(BaseModel):
    userId: str
    amount_ml: float
    consumed_at: Optional[str] = None

class NutritionGoals(BaseModel):
    userId: str
    calories: float
    protein: float
    carbs: float
    fats: float
    water_ml: float

class ProfileUpdate(BaseModel):
    username: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    activity_level: Optional[str] = None
    goal: Optional[str] = None

# Root endpoint
@app.get('/api')
def read_root():
    return {'message': 'FitFortune API is running', 'status': 'healthy'}

# Health check
@app.get('/api/health')
def health_check():
    try:
        # Test MongoDB connection
        db.command('ping')
        return {'status': 'healthy', 'database': 'connected'}
    except Exception as e:
        return {'status': 'unhealthy', 'database': 'disconnected', 'error': str(e)}

# Authentication endpoints
@app.post('/api/auth/signup')
def signup(user: UserSignup):
    try:
        # Check if user exists
        existing_user = collection.find_one({'type': 'user', 'email': user.email})
        if existing_user:
            raise HTTPException(status_code=400, detail='User already exists')
        
        # Hash password
        hashed_password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt())
        
        # Create user document
        user_doc = {
            'type': 'user',
            'email': user.email,
            'password': hashed_password.decode('utf-8'),
            'metadata': {
                'username': user.username or user.email.split('@')[0],
                'full_name': user.full_name or ''
            },
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow()
        }
        
        result = collection.insert_one(user_doc)
        user_id = str(result.inserted_id)
        
        # Create default profile
        collection.insert_one({
            'type': 'profile',
            'userId': user_id,
            'username': user.username or user.email.split('@')[0],
            'full_name': user.full_name or '',
            'avatar_url': None,
            'activity_level': 'moderate',
            'goal': 'maintain',
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow()
        })
        
        # Create default nutrition goals
        collection.insert_one({
            'type': 'nutrition_goal',
            'userId': user_id,
            'calories': 2000,
            'protein': 150,
            'carbs': 250,
            'fats': 65,
            'water_ml': 2500,
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow()
        })
        
        return {
            'user': {
                'id': user_id,
                'email': user.email,
                'user_metadata': user_doc['metadata'],
                'created_at': user_doc['createdAt'].isoformat()
            },
            'session': {'access_token': f'session-token-{user_id}'}
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/auth/login')
def login(credentials: UserLogin):
    try:
        # Find user
        user_doc = collection.find_one({'type': 'user', 'email': credentials.email})
        if not user_doc:
            raise HTTPException(status_code=401, detail='Invalid email or password')
        
        # Verify password
        if not bcrypt.checkpw(credentials.password.encode('utf-8'), user_doc['password'].encode('utf-8')):
            raise HTTPException(status_code=401, detail='Invalid email or password')
        
        user_id = str(user_doc['_id'])
        
        return {
            'user': {
                'id': user_id,
                'email': user_doc['email'],
                'user_metadata': user_doc.get('metadata', {}),
                'created_at': user_doc.get('createdAt', datetime.utcnow()).isoformat()
            },
            'session': {'access_token': f'session-token-{user_id}'}
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get('/api/auth/session')
def get_session():
    # For simple auth, we don't maintain sessions on backend
    return {'session': None}

# Profile endpoints
@app.get('/api/profile/{user_id}')
def get_profile(user_id: str):
    try:
        profile = collection.find_one({'type': 'profile', 'userId': user_id})
        if not profile:
            raise HTTPException(status_code=404, detail='Profile not found')
        return {'profile': serialize_doc(profile)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put('/api/profile/{user_id}')
def update_profile(user_id: str, profile_data: ProfileUpdate):
    try:
        update_data = {k: v for k, v in profile_data.dict().items() if v is not None}
        update_data['updatedAt'] = datetime.utcnow()
        
        result = collection.find_one_and_update(
            {'type': 'profile', 'userId': user_id},
            {'$set': update_data},
            return_document=True
        )
        
        if not result:
            raise HTTPException(status_code=404, detail='Profile not found')
        
        return {'profile': serialize_doc(result)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Meal endpoints
@app.get('/api/meals/{user_id}')
def get_meals(user_id: str, limit: int = 50, skip: int = 0):
    try:
        meals = list(collection.find(
            {'type': 'meal', 'userId': user_id}
        ).sort('createdAt', DESCENDING).limit(limit).skip(skip))
        
        return {'meals': [serialize_doc(meal) for meal in meals]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/meals')
def create_meal(meal: MealCreate):
    try:
        meal_doc = meal.dict()
        meal_doc['type'] = 'meal'
        meal_doc['createdAt'] = datetime.utcnow()
        meal_doc['updatedAt'] = datetime.utcnow()
        if not meal_doc.get('consumed_at'):
            meal_doc['consumed_at'] = datetime.utcnow().isoformat()
        
        result = collection.insert_one(meal_doc)
        meal_doc['id'] = str(result.inserted_id)
        del meal_doc['_id']
        
        return {'meal': meal_doc}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put('/api/meals/{meal_id}')
def update_meal(meal_id: str, meal_data: MealUpdate):
    try:
        update_data = {k: v for k, v in meal_data.dict().items() if v is not None}
        update_data['updatedAt'] = datetime.utcnow()
        
        result = collection.find_one_and_update(
            {'type': 'meal', '_id': ObjectId(meal_id)},
            {'$set': update_data},
            return_document=True
        )
        
        if not result:
            raise HTTPException(status_code=404, detail='Meal not found')
        
        return {'meal': serialize_doc(result)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete('/api/meals/{meal_id}')
def delete_meal(meal_id: str):
    try:
        result = collection.delete_one({'type': 'meal', '_id': ObjectId(meal_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail='Meal not found')
        return {'success': True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Water log endpoints
@app.get('/api/water-logs/{user_id}')
def get_water_logs(user_id: str, limit: int = 50):
    try:
        logs = list(collection.find(
            {'type': 'water_log', 'userId': user_id}
        ).sort('createdAt', DESCENDING).limit(limit))
        
        return {'logs': [serialize_doc(log) for log in logs]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/water-logs')
def create_water_log(log: WaterLog):
    try:
        log_doc = log.dict()
        log_doc['type'] = 'water_log'
        log_doc['createdAt'] = datetime.utcnow()
        if not log_doc.get('consumed_at'):
            log_doc['consumed_at'] = datetime.utcnow().isoformat()
        
        result = collection.insert_one(log_doc)
        log_doc['id'] = str(result.inserted_id)
        del log_doc['_id']
        
        return {'log': log_doc}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Nutrition goals endpoints
@app.get('/api/nutrition-goals/{user_id}')
def get_nutrition_goals(user_id: str):
    try:
        goals = collection.find_one({'type': 'nutrition_goal', 'userId': user_id})
        if not goals:
            # Return default goals if none exist
            return {'goals': {
                'calories': 2000,
                'protein': 150,
                'carbs': 250,
                'fats': 65,
                'water_ml': 2500
            }}
        return {'goals': serialize_doc(goals)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put('/api/nutrition-goals')
def update_nutrition_goals(goals: NutritionGoals):
    try:
        goals_doc = goals.dict()
        goals_doc['updatedAt'] = datetime.utcnow()
        
        result = collection.find_one_and_update(
            {'type': 'nutrition_goal', 'userId': goals.userId},
            {'$set': goals_doc},
            upsert=True,
            return_document=True
        )
        
        return {'goals': serialize_doc(result)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='0.0.0.0', port=8001)
