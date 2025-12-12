import pandas as pd
from pymongo import MongoClient
import os
from datetime import datetime
import json
import sys
import random 

# MongoDB Configuration
MONGO_URI = "mongodb://localhost:27017/"
DB_NAME = "vertical_farm"

# We locate the path to the CSVs
BASE_DIR = os.path.dirname(os.path.abspath(__file__)) 
DATA_DIR = os.path.join(BASE_DIR, '..', 'data')

def seedDb():
    print(f"We are looking for data in {DATA_DIR}")
    
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    
    # We first clear all existing data to avoid duplicates
    db.telemetry.drop() 
    db.resources.drop()
    db.production.drop()
    db.forecasts.drop()

    # 1. CLIMATE DATA
    climatePath = os.path.join(DATA_DIR, 'GreenhouseClimate.csv')
    if not os.path.exists(climatePath):
        print(f"We could not find {climatePath}")
        return
    print("\nClimate Data is loading, please wait")
    climate = pd.read_csv(climatePath, low_memory=False)
    
    numeric_cols = ['Tair', 'Rhair', 'CO2air', 'AssimLight', 'Tout', 'Iglob']
    for col in numeric_cols:
        if col in climate.columns:
            climate[col] = pd.to_numeric(climate[col], errors='coerce')
            
    climate.ffill(inplace=True)
    climate.bfill(inplace=True)
    
    climate['timestamp'] = pd.to_datetime(climate['%time'], unit='D', origin='1899-12-30')
    
    nowLocal = datetime.now()
    maxDate = climate['timestamp'].max()
    daysDiff = (nowLocal.date() - maxDate.date()).days
    timeShift = pd.Timedelta(days=daysDiff)
    print(f"Shifting data by {daysDiff} days to align dates.")
    climate['timestamp'] = climate['timestamp'] + timeShift

    # 2. WEATHER DATA
    weatherPath = os.path.join(DATA_DIR, 'Weather.csv')
    print("\nWeather Data is loading, please wait")
    weather = pd.read_csv(weatherPath)
    weather['timestamp'] = pd.to_datetime(weather['%time'], unit='D', origin='1899-12-30')
    weather['timestamp'] = weather['timestamp'] + timeShift 

    mergedDf = pd.merge_asof(
        climate.sort_values('timestamp'),
        weather.sort_values('timestamp'),
        on='timestamp',
        direction='nearest'
    )

    mergedDf = mergedDf.rename(columns={
        'Tair': 'indoorTemp',
        'Rhair': 'indoorHumidity',
        'CO2air': 'co2Level',
        'AssimLight': 'lightsOn',
        'Tout': 'outsideTemp',
        'Iglob': 'solarRad'
    })

    print("We are now inserting telemetry data into MongoDB")
    records = mergedDf.tail(5000).to_dict('records')  
    db.telemetry.insert_many(records)
    print(f"We successfully inserted {len(records)} records into 'telemetry' collection.")

    # 3. RESOURCES DATA 
    resourcesPath = os.path.join(DATA_DIR, 'Resources.csv')
    if os.path.exists(resourcesPath):
        print("\nResources Data is loading, please wait")
        resources = pd.read_csv(resourcesPath)
        resources.rename(columns=lambda x: x.strip(), inplace=True)
        resources['timestamp'] = pd.to_datetime(resources['%Time'], unit='D', origin='1899-12-30')
        
        maxResDate = resources['timestamp'].max()
        resDaysDiff = (nowLocal.date() - maxResDate.date()).days
        resTimeShift = pd.Timedelta(days=resDaysDiff)
        resources['timestamp'] = resources['timestamp'] + resTimeShift
        
        resources = resources.rename(columns={
            'ElecHigh': 'electricityPeak',
            'ElecLow': 'electricityOffpeak',
            'Irr': 'waterUsage',
            'Heat_cons': 'heatingEnergy'
        })
        
        for col in ['electricityPeak', 'electricityOffpeak', 'waterUsage', 'heatingEnergy']:
            resources[col] = pd.to_numeric(resources[col], errors='coerce')

        # Fix zero values
        for col in ['electricityPeak', 'electricityOffpeak']:
            resources[col] = resources[col].replace(0.0, float('nan'))
            resources[col] = resources[col].ffill().bfill()
            
        resources = resources.fillna(0)

        # We add Jitter or simulated variance to make weekly charts look real
        print("Applying simulated variance to historical resource data...")
        for index, row in resources.iterrows():
            # Vary Electricity by +/- 15%
            jitterElec = random.uniform(0.85, 1.15)
            resources.at[index, 'electricityPeak'] = row['electricityPeak'] * jitterElec
            resources.at[index, 'electricityOffpeak'] = row['electricityOffpeak'] * jitterElec
            
            # Vary Water by +/- 30% (since Water usage fluctuates more)
            jitterWater = random.uniform(0.70, 1.30)
            resources.at[index, 'waterUsage'] = row['waterUsage'] * jitterWater
        
        resourceRecords = resources.to_dict('records')
        db.resources.insert_many(resourceRecords)
        print(f"We have successfully inserted {len(resourceRecords)} records into 'resources' collection.")
    else:
        print(f"We could not find {resourcesPath}")

    # 4. PRODUCTION DATA (we are graying this out for now for future use (Group suggestion))
    #productionPath = os.path.join(DATA_DIR, 'Production.csv')
    #if os.path.exists(productionPath):
        #print("\nProduction Data is loading, please wait")
        #production = pd.read_csv(productionPath)
        #production['timestamp'] = pd.to_datetime(production['%time'], unit='D', origin='1899-12-30')
        #production['timestamp'] = production['timestamp'] + timeShift
        
        #productionRecords = production.to_dict('records')
        #db.production.insert_many(productionRecords)
        #print(f"We have successfully inserted {len(productionRecords)} records into 'production' collection.")
    #else:
        #print(f"We could not find {productionPath}")

if __name__ == "__main__":
    seedDb()