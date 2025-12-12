from fastapi import FastAPI, Body, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from database import getDb
from datetime import datetime, timedelta
import bcrypt
from models import LoginRequest, RegisterRequest

app = FastAPI()

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

db = getDb()

# AUTH ENDPOINTS

@app.post("/api/register")
def register(userData: RegisterRequest):
    # 1. We check if email exists or not
    if db.users.find_one({"email": userData.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    #  2. Here we hash the password: since bcrypt requires bytes, we have to encode the password
    salt = bcrypt.gensalt()
    hashedPw = bcrypt.hashpw(userData.password.encode('utf-8'), salt)
    
    # 3. We then save to DB (store as string)
    newUser = {
        "email": userData.email,
        "password": hashedPw.decode('utf-8'),
        "role": userData.role
    }
    db.users.insert_one(newUser)
    
    return {"status": "success", "message": "User created"}

@app.post("/api/login")
def login(creds: LoginRequest):
    # 1. For login page, we first find User
    user = db.users.find_one({"email": creds.email})
    
    # 2. We then verify the Password by encoding the input password and the stored hash to bytes
    if not user or not bcrypt.checkpw(creds.password.encode('utf-8'), user["password"].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # 3. We return User Info (Success)
    return {
        "status": "success",
        "user": {
            "email": user["email"],
            "role": user["role"]
        }
    }

# Next: This is to keep track of the Manual Toggle button
system_state = {
    "ecoMode": False
}

@app.post("/api/control/eco-mode")
def setEcoMode(enabled: bool = Body(..., embed=True)):
    system_state["ecoMode"] = enabled
    return {"status": "success", "ecoMode": enabled}

@app.get("/api/dashboard")
def getDashboardData():
    # 1. Here, we fetch the Latest Telemetry
    latest = db.telemetry.find_one(sort=[("timestamp", -1)]) or {}
    
    # Then calculate Trends
    oneHourAgo = datetime.now() - timedelta(hours=1)
    pastRecord = db.telemetry.find_one({"timestamp": {"$lte": oneHourAgo}}, sort=[("timestamp", -1)])
    
    def calculateTrend(current, past):
        if not past or past == 0: 
            return "0.0%"
        diff = ((current - past) / past) * 100
        sign = "+" if diff > 0 else ""
        return f"{sign}{diff:.1f}%"

    tempTrend = calculateTrend(latest.get('indoorTemp', 0), pastRecord.get('indoorTemp', 0)) if pastRecord else "0.0%"
    humTrend = calculateTrend(latest.get('indoorHumidity', 0), pastRecord.get('indoorHumidity', 0)) if pastRecord else "0.0%"

    # 2. We fetch the AI Forecast
    nextForecast = db.forecasts.find_one(sort=[("timestamp", -1)]) or {}
    
    trendCursor = db.forecasts.find().sort("timestamp", 1).limit(24)
    trendData = []
    for doc in trendCursor:
        trendData.append({
            "time": doc.get("timestamp").isoformat() if isinstance(doc.get("timestamp"), datetime) else doc.get("timestamp"),
            "temp": doc.get("predictedTemp"),
            "energy": doc.get("predictedEnergy", 0)
        })

    if not trendData:
        baseTime = datetime.now()
        baseTemp = latest.get('indoorTemp', 22.0)
        for i in range(24):
            trendData.append({
                "time": (baseTime + timedelta(hours=i)).isoformat(),
                "temp": round(baseTemp + (0.5 if i % 2 == 0 else -0.5), 1), 
                "energy": 0.5
            })

    # 3. We create automatic logic script for the Eco Mode
    recData = nextForecast.get("recommendation", {})
    recStatus = recData.get("status", "System Normal") if isinstance(recData, dict) else "System Normal"
    recHints = recData.get("optimizationHints", []) if isinstance(recData, dict) else []

    triggers = ["activate eco mode", "dim grow lights", "critical", "warning", "high heat", "free cooling"]
    
    status_lower = recStatus.lower()
    hints_lower = " ".join(recHints).lower()
    ai_triggered_mode = any(t in hints_lower for t in triggers) or any(t in status_lower for t in triggers)

    isEcoActive = system_state["ecoMode"] or ai_triggered_mode

    # 4. This is to calculate daily costs
    latestResource = db.resources.find_one(sort=[("timestamp", -1)])
    
    waterUsage = 0
    elecPeak = 0
    totalCost = 0.00

    if latestResource:
        waterUsage = round(latestResource.get("waterUsage", 0), 1)
        elecPeak = round(latestResource.get("electricityPeak", 0), 1)
        elecOffpeak = latestResource.get("electricityOffpeak", 0)
        
        # Standard USD Calculation
        cost_water = waterUsage * 0.002
        cost_elec = (elecPeak * 0.15) + (elecOffpeak * 0.08)
        totalCost = round(cost_water + cost_elec, 2)

    # Standard Cost for Comparison
    standardCost = totalCost
    savings = 0.00

    # 5. We then apply Optimization Effects for display
    if isEcoActive:
        if "Eco Mode" not in recStatus:
            recStatus = f"⚡ {recStatus} (Optimized)"
            
        if "Reducing energy consumption" not in recHints:
            recHints.insert(0, "Optimizing energy usage (-15% cost)")
        
        # Simulate savings
        totalCost = round(totalCost * 0.85, 2)
        elecPeak = round(elecPeak * 0.85, 2)
        waterUsage = round(waterUsage * 0.90, 1)
        
        savings = round(standardCost - totalCost, 2)

    projected = round(totalCost * 30, 2)

    # 6. Weekly Stats is done here
    pipeline = [
        {"$group": {"_id": {"year": { "$year": "$timestamp" }, "month": { "$month": "$timestamp" }, "day": { "$dayOfMonth": "$timestamp" }}, "doc": { "$last": "$$ROOT" }, "date": { "$max": "$timestamp" }}},
        { "$sort": { "date": -1 } },
        { "$limit": 7 }
    ]
    weeklyStats = []
    try:
        dailyRecords = list(db.resources.aggregate(pipeline))
        dailyRecords.sort(key=lambda x: x['date'])
        for item in dailyRecords:
            doc = item['doc']
            dateObj = doc['timestamp']
            w = doc.get("waterUsage", 0)
            eP = doc.get("electricityPeak", 0)
            eO = doc.get("electricityOffpeak", 0)
            cost = round((w * 0.002) + (eP * 0.15) + (eO * 0.08), 2)
            weeklyStats.append({"name": dateObj.strftime("%a"), "usage": round(eP + eO, 1), "cost": cost})
    except Exception:
        weeklyStats = []

    # 7. NEW SMART EFFICIENCY SCORING
    
    currentTemp = latest.get('indoorTemp', 22)
    solar = latest.get('solarRad', 0)
    outside = latest.get('outsideTemp', 0)
    
    # A. Climate Stability (Max 40 pts)
    # Start at 40, lose 5 pts per degree off target
    temp_diff = abs(currentTemp - 22.0)
    score_climate = max(0, 40 - (temp_diff * 5))

    # B. Energy Frugality (Max 30 pts)
    # Start at 30, lose pts if energy > 0.5 kWh
    energy_excess = max(0, elecPeak - 0.5)
    score_energy = max(0, 30 - (energy_excess * 15))

    # C. Smart Operations (Max 30 pts)
    score_smart = 0
    
    # +10 for Activating Eco Mode
    if isEcoActive:
        score_smart += 10
        
    # +10 for Solar Harvesting (High Sun + Eco Mode)
    if solar > 300 and isEcoActive:
        score_smart += 10
        
    # +10 for Thermal Efficiency (Cool Inside vs Hot Outside)
    if outside > 26 and currentTemp < 24:
        score_smart += 10

    efficiency = score_climate + score_energy + score_smart
    efficiency = min(100, efficiency) # we cap at 100
    # -----------------------------------------------------

    return {
        "status": "success",
        "current": {
            "temp": latest.get('indoorTemp', 0),
            "humidity": latest.get('indoorHumidity', 0),
            "co2": latest.get('co2Level', 0),
            "lights": "ON" if latest.get('lightsOn') == 1 else "OFF",
            "outsideTemp": latest.get('outsideTemp', 0),
            "solarRad": latest.get('solarRad', 0),
            "tempTrend": tempTrend,
            "humTrend": humTrend,
            "efficiency": round(efficiency, 1)
        },
        "costsToday": { 
            "water": waterUsage, 
            "elecPeak": elecPeak, 
            "totalCost": totalCost,
            "savings": savings,
            "projected": projected
        },
        "weeklyStats": weeklyStats,
        "aiInsight": {
            "recommendation": recStatus,
            "hints": recHints, 
            "peakShaving": isEcoActive 
        },
        "chartData": trendData
    }