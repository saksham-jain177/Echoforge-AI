import sqlite3
import hashlib
import json
import os
from datetime import datetime, timedelta

DB_PATH = 'echoforge.db'

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS responses (
            hash TEXT PRIMARY KEY,
            prompt TEXT,
            response TEXT,
            model TEXT,
            created_at TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def get_cached_response(prompt, model):
    # Simple hash of prompt + model
    prompt_hash = hashlib.sha256((prompt + model).encode()).hexdigest()
    
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('SELECT response, created_at FROM responses WHERE hash = ?', (prompt_hash,))
    row = c.fetchone()
    conn.close()
    
    if row:
        response, created_at = row
        # Check expiry (e.g., 24 hours)
        created_at_dt = datetime.fromisoformat(created_at)
        if datetime.now() - created_at_dt < timedelta(hours=24):
            return response
    return None

def cache_response(prompt, model, response):
    prompt_hash = hashlib.sha256((prompt + model).encode()).hexdigest()
    created_at = datetime.now().isoformat()
    
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        INSERT OR REPLACE INTO responses (hash, prompt, response, model, created_at)
        VALUES (?, ?, ?, ?, ?)
    ''', (prompt_hash, prompt, response, model, created_at))
    conn.commit()
    conn.close()

# Initialize on module load
init_db()
