from pymongo import MongoClient

MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "vertical_farm"

client = MongoClient(MONGO_URI)
db = client[DB_NAME]

def getDb():
    return db