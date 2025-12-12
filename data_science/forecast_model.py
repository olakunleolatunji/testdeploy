import pandas as pd
from prophet import Prophet
from pymongo import MongoClient
import pymongo.errors
import datetime
import time
import sys

MONGO_URI = "mongodb://localhost:27017/"
DB_NAME = "vertical_farm"

# Here we run prediction frequency in minutes below
UPDATE_INTERVAL_MINUTES = 15

def generateForecast():
    print("Connecting to Mongo Database")
    try:
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        client.server_info()
    except pymongo.errors.ConnectionFailure as e:
        print(f"Connection has failed. {e}")
        return

    # Checking for data
    totalRecords = db.telemetry.count_documents({})
    if totalRecords == 0:
        print("Error, there is No telemetry data found. Please seed the database.")
        return

    # Checking if we have a fresh forecast (skip if valid for 20h+)
    if "--force" not in sys.argv:
        latestForecast = db.forecasts.find_one(sort=[("timestamp", -1)])
        if latestForecast:
            lastTime = latestForecast.get('timestamp')
            if isinstance(lastTime, datetime.datetime):
                now = datetime.datetime.now()
                if lastTime > now + datetime.timedelta(hours=20):
                    print("Valid forecast exists. We are skipping.")
                    return
    
    # 1. we first Fetch History telemetry data
    print("\nHistorical telemetry is being fetched, please wait")
    fourteenDaysAgo = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=14)
    cursor = db.telemetry.find({"timestamp": {"$gte": fourteenDaysAgo}}).sort("timestamp", 1)
    dfTelemetry = pd.DataFrame(list(cursor))
    
    if dfTelemetry.empty:
        print("Fetching full history fallback")
        cursor = db.telemetry.find().sort("timestamp", 1)
        dfTelemetry = pd.DataFrame(list(cursor))

    cursorResources = db.resources.find().sort("timestamp", 1)
    dfResources = pd.DataFrame(list(cursorResources))
    
    if dfTelemetry.empty:
        return

    # 2. MODELS TRAINING using Prophet
    print("\nTraining forecasting models, please wait")
    
    # Helper to train a model quickly
    def trainModel(df, colName, limit=5000):
        data = df[['timestamp', colName]].rename(columns={'timestamp': 'ds', colName: 'y'})
        data['y'] = pd.to_numeric(data['y'], errors='coerce')
        data = data.dropna().tail(limit)
        if data.empty:
            return None
        
        # Seasonality logic: Solar has daily cycle, Temp has daily cycle
        m = Prophet(daily_seasonality=10, yearly_seasonality=False, weekly_seasonality=False)
        try:
            m.fit(data)
            return m
        except Exception:
            return None

    print("Training Indoor Temp Model")
    mTemp = trainModel(dfTelemetry, 'indoorTemp')
    
    print("Training Solar Model")
    mSolar = trainModel(dfTelemetry, 'solarRad')
    
    print("Training Outside Temp Model")
    mOutside = trainModel(dfTelemetry, 'outsideTemp')
    
    print("Training Energy Model")
    mEnergy = trainModel(dfResources, 'electricityPeak', limit=2000)

    # 3. PREDICTIONS
    print("\nGenerating predictions using prophet, please wait")
    now = datetime.datetime.now()
    futureDates = [now + datetime.timedelta(hours=i) for i in range(25)]
    futureFrame = pd.DataFrame({'ds': futureDates})
    
    # prophet used to predict
    predTemp = mTemp.predict(futureFrame) if mTemp else pd.DataFrame({'ds': futureDates, 'yhat': 22})
    predSolar = mSolar.predict(futureFrame) if mSolar else pd.DataFrame({'ds': futureDates, 'yhat': 0})
    predOutside = mOutside.predict(futureFrame) if mOutside else pd.DataFrame({'ds': futureDates, 'yhat': 25})
    predEnergy = mEnergy.predict(futureFrame) if mEnergy else pd.DataFrame({'ds': futureDates, 'yhat': 0})

    # 4. OPTIMIZATION LOGIC (This is where AI gets smart)
    print("\nGenerating insights using ALL variables")
    records = []
    
    # We iterate through hours
    for i in range(len(futureFrame)):
        timestamp = futureFrame.iloc[i]['ds']
        
        # We get values for this specific hour
        pIndoor = predTemp.iloc[i]['yhat']
        pSolar = max(0, predSolar.iloc[i]['yhat'])   # Solar can't be negative, same with energy
        pOutside = predOutside.iloc[i]['yhat']
        pEnergy = max(0, predEnergy.iloc[i]['yhat'])

        recommendation = "Normal operation"
        hints = []
        
        # A. Solar Logic: If sun is bright (>300), we don't need full lights
        if pSolar > 300:
            hints.append(f"High natural light ({int(pSolar)}W): Dim grow lights 50%")
            # But if it's also hot inside, this is urgent
            if pIndoor > 24:
                hints.append("Sunlight heating detected: Increase ventilation")
        
        # B. Outside Temp Logic : If it's hotter outside than inside, don't open vents!
        if pOutside > pIndoor + 5:
            hints.append("High external heat load: Keep the vents closed, use AC")
        elif pOutside < 15 and pIndoor > 20:
             hints.append("Free Cooling available: Open vents, disable AC")

        # C. Indoor Temp Safety
        if pIndoor > 28:
            recommendation = "Critical: Activate emergency cooling"
        elif pIndoor > 26:
            recommendation = "High heat warning"
            hints.append("Dim grow lights to 70%")

        # D. Peak Pricing Logic 
        hour = timestamp.hour
        isPeak = 17 <= hour <= 21 # 5PM - 9PM
        if isPeak and pEnergy > 1.0:
            hints.append("Peak Energy Pricing: Activate Eco Mode")

        fullRecommendation = {
            "status": recommendation,
            "optimizationHints": hints,
            "priority": "high" if "Critical" in recommendation else "medium"
        }
        
        records.append({
            "timestamp": timestamp,
            "predictedTemp": pIndoor,
            "predictedEnergy": pEnergy,
            "predictedSolar": pSolar,   # Storing this for future use
            "predictedOutside": pOutside,
            "recommendation": fullRecommendation
        })

    # 5. SAVE TO DATABASE
    if records:
        db.forecasts.delete_many({}) 
        db.forecasts.insert_many(records)
        print(f"Forecast has been updated with {len(records)} predictions.")

if __name__ == "__main__":
    print("-" * 60)
    print("Urban Farming Optimizer")
    print("-" * 60)
    
    if "--once" in sys.argv:
        generateForecast()
        sys.exit(0)

    while True:
        try:
            generateForecast()
            print(f"Next run is in {UPDATE_INTERVAL_MINUTES} minutes")
            time.sleep(UPDATE_INTERVAL_MINUTES * 60)
        except KeyboardInterrupt:
            break
        except Exception as e:
            print(f"Error: {e}")
            time.sleep(300)