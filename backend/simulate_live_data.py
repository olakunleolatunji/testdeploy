import pandas as pd
from pymongo import MongoClient
import os
import time
from datetime import datetime
import random

MONGO_URI = "mongodb://localhost:27017/"
DB_NAME = "vertical_farm"
UPDATE_INTERVAL = 5  # This update every 5 seconds

BASE_DIR = os.path.dirname(os.path.abspath(__file__)) 
DATA_DIR = os.path.join(BASE_DIR, '..', 'data')

def loadAndPrepData():
    print("Source data for simulation is loading, please wait")
    
    climatePath = os.path.join(DATA_DIR, 'GreenhouseClimate.csv')
    if not os.path.exists(climatePath):
        print(f"We could not find {climatePath}.")
        return None, None

    climate = pd.read_csv(climatePath, low_memory=False)
    
    numericCols = ['Tair', 'Rhair', 'CO2air', 'AssimLight', 'Tout', 'Iglob']
    for col in numericCols:
        if col in climate.columns:
            climate[col] = pd.to_numeric(climate[col], errors='coerce')
    climate.ffill(inplace=True)
    climate.bfill(inplace=True)
    
    if '%time' in climate.columns:
        climate['timestamp'] = pd.to_datetime(climate['%time'], unit='D', origin='1899-12-30')
    
    weatherPath = os.path.join(DATA_DIR, 'Weather.csv')
    weather = pd.read_csv(weatherPath)
    
    minLen = min(len(climate), len(weather))
    climate = climate.iloc[:minLen]
    weather = weather.iloc[:minLen]
    
    mergedDf = pd.concat([climate.reset_index(drop=True), weather.reset_index(drop=True)], axis=1)
    
    mergedDf = mergedDf.rename(columns={
        'Tair': 'indoorTemp',
        'Rhair': 'indoorHumidity',
        'CO2air': 'co2Level',
        'AssimLight': 'lightsOn',
        'Tout': 'outsideTemp',
        'Iglob': 'solarRad'
    })

    resourcesPath = os.path.join(DATA_DIR, 'Resources.csv')
    resources = pd.read_csv(resourcesPath)
    resources.rename(columns=lambda x: x.strip(), inplace=True)
    
    resources = resources.rename(columns={
        'ElecHigh': 'electricityPeak',
        'ElecLow': 'electricityOffpeak',
        'Irr': 'waterUsage',
        'Heat_cons': 'heatingEnergy'
    })
    
    for col in ['electricityPeak', 'electricityOffpeak', 'waterUsage', 'heatingEnergy']:
        resources[col] = pd.to_numeric(resources[col], errors='coerce')
        
    for col in ['electricityPeak', 'electricityOffpeak']:
        resources[col] = resources[col].replace(0.0, float('nan'))
        resources[col] = resources[col].ffill().bfill()
    resources = resources.fillna(0)

    return mergedDf, resources

def simulate():
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    
    telemetryDf, resourcesDf = loadAndPrepData()
    if telemetryDf is None:
        return

    # Here we are using the same data window as seed.py
    telemetryDf = telemetryDf.tail(5000).reset_index(drop=True)
    resourcesDf = resourcesDf.tail(5000).reset_index(drop=True) 

    print("\nSimulation has started already. To stop, press Ctrl+C.")
    print(f"this is now broadcasting new data every {UPDATE_INTERVAL} seconds")

    now = datetime.now()
    currentMinutes = now.hour * 60 + now.minute
    
    bestIdx = 0
    minDiff = float('inf')
    
    scanLimit = min(len(telemetryDf), 500)
    
    # We want to match the simulator to the wall clock time as closely as possible
    
    print("\nSimulation has started already. To stop, press Ctrl+C.")
    print(f"this is now broadcasting new data every {UPDATE_INTERVAL} seconds")

    while True:
        try:
            currentTime = datetime.now()
            currentMinutes = currentTime.hour * 60 + currentTime.minute
            
            # We are finding the row in telemetryDf that has the closest time of day
            # This looks inefficient (O(N)) but it is fine for 5000 rows.
            # And to make it faster, we could pre-calculate 'minutes_from_midnight' column
            
            bestIdx = 0
            minDiff = float('inf')
            
            recentWindow = telemetryDf.tail(288)
            
            for i in range(len(recentWindow)):
                row = recentWindow.iloc[i]
                ts = row.get('timestamp')
                if pd.isna(ts):
                    continue
                
                rowMinutes = ts.hour * 60 + ts.minute
                diff = abs(rowMinutes - currentMinutes)
                
                if diff > 720:
                    diff = 1440 - diff
                    
                if diff < minDiff:
                    minDiff = diff
                    bestIdx = i
            
            row = recentWindow.iloc[bestIdx].to_dict()
            
            row['timestamp'] = currentTime

            if 'indoorTemp' in row:
                row['indoorTemp'] += random.uniform(-0.05, 0.05) # Very subtle jitter
                row['indoorTemp'] = round(row['indoorTemp'], 2)
            if 'co2Level' in row:
                row['co2Level'] += random.uniform(-2, 2)
                row['co2Level'] = int(row['co2Level'])

            db.telemetry.insert_one(row)
            print(f"[{currentTime.strftime('%H:%M:%S')}] Telemetry: Temp={row.get('indoorTemp', 0)}°C, CO2={row.get('co2Level', 0)}ppm")
            
            resRow = resourcesDf.iloc[-1].to_dict()
            resRow['timestamp'] = currentTime
            
            if 'electricityPeak' in resRow:
                resRow['electricityPeak'] += random.uniform(-0.001, 0.001) # Extremely small variation
                resRow['electricityPeak'] = round(resRow['electricityPeak'], 3)
                
            db.resources.insert_one(resRow)

            time.sleep(UPDATE_INTERVAL)
            
        except KeyboardInterrupt:
            print("\nSimulation has stopped")
            break
        except Exception as e:
            print(f"Error: {e}")
            time.sleep(5)

if __name__ == "__main__":
    simulate()
