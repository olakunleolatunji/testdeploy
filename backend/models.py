from pydantic import BaseModel, EmailStr
from typing import Optional

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    email: str
    password: str
    role: str = "primary" # 'primary' or 'secondary'

# What the backend sends back (Never send the password back!)
class UserResponse(BaseModel):
    email: str
    role: str

class SensorReading(BaseModel):
    timestamp: Optional[str] = None
    indoorTemp: Optional[float] = None
    indoorHumidity: Optional[float] = None
    co2Level: Optional[float] = None
    lightsOn: Optional[bool] = None

  
class Forecast(BaseModel):
    timestamp: Optional[str] = None
    predictedTemp: Optional[float] = None
    alertLevel: Optional[str] = None