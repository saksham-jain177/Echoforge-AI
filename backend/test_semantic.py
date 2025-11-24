import os
import requests
import json
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY_V2 = os.getenv("OPENROUTER_API_KEY_V2")
SEMANTIC_MODEL = "google/gemini-2.0-flash-001"

CANONICAL_ANSWERS = {
    "1": {
        "question": "What should we know about your life story in a few sentences?",
    },
    "2": {
        "question": "What's your number one superpower?",
    },
    "3": {
        "question": "What are the top 3 areas you'd like to grow in?",
    },
    "4": {
        "question": "What misconception do your coworkers have about you?",
    },
    "5": {
        "question": "How do you push your boundaries and limits?",
    }
}

def check_semantic_match(user_query):
    if not OPENROUTER_API_KEY_V2:
        print("Error: OPENROUTER_API_KEY_V2 not found in .env")
        return

    options = "\n".join([f"{k}. {v['question']}" for k, v in CANONICAL_ANSWERS.items()])
    prompt = f"""
    Role: Strict Semantic Intent Classifier.
    Task: Map the USER QUERY to exactly one of the Canonical Question IDs below based on intent.
    
    CANONICAL QUESTIONS (ID: Question):
    {options}
    
    USER QUERY: "{user_query}"
    
    RULES:
    1. Ignore spelling mistakes, grammatical errors, and conversational filler (e.g., "hey", "can you tell me").
    2. Focus purely on the *information requested*.
    3. If the query asks for the same information as a Canonical Question, return its ID.
    4. If the query is unrelated, ambiguous, or asks for something else, return "0".
    5. OUTPUT FORMAT: Return ONLY the integer ID (e.g., 1). Do not write "ID: 1" or any explanation.
    """
    
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY_V2}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:test",
        "X-Title": "Semantic Test",
    }
    
    payload = {
        "model": SEMANTIC_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0
    }
    
    print(f"Testing Query: '{user_query}'")
    print(f"Using Model: {SEMANTIC_MODEL}")
    
    try:
        response = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers=headers,
            data=json.dumps(payload),
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            content = result['choices'][0]['message']['content'].strip()
            print(f"Result: {content}")
        else:
            print(f"Error: {response.status_code} - {response.text}")
            
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    # Test the specific failed query
    check_semantic_match("what are the top three areas you would like to absolutely grow or evolve in ?")
