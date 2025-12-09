from flask import Flask, request, jsonify, Response, stream_with_context, send_file
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from dotenv import load_dotenv
import os
import re
import requests
import hashlib
import json
from llm import generate_response

# Load .env from parent directory
dotenv_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(dotenv_path)

app = Flask(__name__)
CORS(app)

# Rate Limiting
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://"
)

# TTS Cache Directory
TTS_CACHE_DIR = os.path.join(os.getcwd(), "tts_cache")
os.makedirs(TTS_CACHE_DIR, exist_ok=True)

# Semantic Caching Configuration
OPENROUTER_API_KEY_V2 = os.getenv("OPENROUTER_API_KEY_V2")
SEMANTIC_MODEL = "google/gemini-2.0-flash-001"

CANONICAL_ANSWERS = {
    "1": {
        "question": "What should we know about your life story in a few sentences?",
        "answer": "I am Saksham Jain, a Computer Science graduate based in New Delhi who obsesses over automation. I built and shipped production systems early, and I keep removing manual friction anywhere I work. Curiosity and persistence drive every decision."
    },
    "2": {
        "question": "What's your number one superpower?",
        "answer": "My edge is rapid adaptation under pressure. As a fresher I jumped straight into a US production team with no ramp and matched the pace immediately."
    },
    "3": {
        "question": "What are the top 3 areas you'd like to grow in?",
        "answer": "Deepening architectural judgment for large AI systems. Sharpening long-horizon project discipline. Expanding my ability to translate ambiguous business requirements into precise technical execution."
    },
    "4": {
        "question": "What misconception do your coworkers have about you?",
        "answer": "People assume I am overly serious or rigid because I move fast and cut noise. In practice I am collaborative, transparent, and easy to work with once expectations are aligned."
    },
    "5": {
        "question": "How do you push your boundaries and limits?",
        "answer": "I force skill expansion through uncomfortable execution cycles. I pick problems that exceed my current ceiling, build until failure points appear, correct them, then repeat until the ceiling breaks."
    }
}

def sanitize_input(text):
    """Sanitize input to remove potential HTML/Script tags."""
    if not text:
        return ""
    # Remove HTML tags
    clean = re.sub(r'<[^>]*>', '', text)
    # Limit length
    return clean[:1000]

def check_semantic_match(user_query):
    """
    Uses a secondary, free model to check if the user query matches a canonical question.
    Returns the Answer text if matched, else None.
    """
    if not OPENROUTER_API_KEY_V2:
        print("Warning: OPENROUTER_API_KEY_V2 not set. Skipping semantic cache.")
        return None

    try:
        # Construct a prompt for the classifier
        options = "\n".join([f"{k}. {v['question']}" for k, v in CANONICAL_ANSWERS.items()])
        prompt = f"""
        You are a strict semantic classifier for a job interview voicebot.
        
        CANONICAL RECRUITER QUESTIONS:
        {options}
        
        USER QUERY: "{user_query}"
        
        CRITICAL RULES:
        1. Match if the user asks for the SAME INFORMATION, even with different wording.
        2. Question 1: "life story in a few sentences" - matches: background/bio/about yourself IN A FEW SENTENCES. DOES NOT match: resume, CV, detailed history.
        3. Question 2: "#1 superpower" - matches: strongest trait/skill, best quality, top strength, what makes you valuable. DOES NOT match: list all skills.
        4. Question 3: "top 3 areas to grow" - matches: areas to improve, weaknesses, what you want to learn. DOES NOT match: general career goals.
        5. Question 4: "misconception coworkers have" - matches: what people misunderstand about you, wrong assumptions about you.
        6. Question 5: "how you push boundaries/limits" - matches: how you challenge yourself, how you grow, how you stretch yourself.
        
        EXAMPLES:
        ✅ "what would you say is your strongest trait" → 2 (asking for superpower)
        ✅ "tell me about yourself in brief" → 1 (asking for life story)
        ✅ "what do you want to improve on" → 3 (growth areas)
        ❌ "show me your resume" → 0 (not asking for brief life story)
        ❌ "what programming languages do you know" → 0 (specific skills, not superpower)
        
        OUTPUT: Return ONLY the number (1-5) if it matches, or "0" if it doesn't. No explanation.
        """
        
        headers = {
            "Authorization": f"Bearer {OPENROUTER_API_KEY_V2}",
            "Content-Type": "application/json",
            "HTTP-Referer": os.getenv("YOUR_SITE_URL", "http://localhost:5173"),
            "X-Title": os.getenv("YOUR_SITE_NAME", "Echoforge AI"),
        }
        
        payload = {
            "model": SEMANTIC_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0  # Deterministic
        }
        
        response = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers=headers,
            data=json.dumps(payload),
            timeout=10 # Increased timeout
        )
        
        if response.status_code == 200:
            result = response.json()
            content = result['choices'][0]['message']['content'].strip()
            print(f"DEBUG: Semantic Classifier Output: {content}")
            
            if content in CANONICAL_ANSWERS:
                print(f"DEBUG: Semantic Match Found! ID: {content}")
                return CANONICAL_ANSWERS[content]['answer']
        
        return None

    except Exception as e:
        print(f"Semantic Cache Error: {e}")
        return None

# Debug: Check if V2 Key is loaded
if OPENROUTER_API_KEY_V2:
    print("DEBUG: OPENROUTER_API_KEY_V2 loaded successfully.")
else:
    print("WARNING: OPENROUTER_API_KEY_V2 NOT FOUND.")

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"}), 200

@app.route('/models', methods=['GET'])
def get_models():
    try:
        response = requests.get("https://openrouter.ai/api/v1/models")
        response.raise_for_status()
        data = response.json()
        
        # Filter for free models (pricing.prompt == "0" and pricing.completion == "0")
        free_models = []
        for model in data.get('data', []):
            pricing = model.get('pricing', {})
            if pricing.get('prompt') == "0" and pricing.get('completion') == "0":
                free_models.append({
                    "id": model['id'],
                    "name": model['name'],
                    "premium": False
                })
        
        # Sort by name
        free_models.sort(key=lambda x: x['name'])
        
        return jsonify({"models": free_models})
    except Exception as e:
        print(f"Error fetching models: {e}")
        return jsonify({"error": "Failed to fetch models"}), 500

@app.route('/chat', methods=['POST'])
@limiter.limit("10 per minute") # Stricter limit for chat
def chat():
    data = request.json
    if not data or 'message' not in data:
        return jsonify({"error": "Message is required"}), 400
    
    raw_message = data['message']
    user_message = sanitize_input(raw_message)
    
    if not user_message.strip():
        return jsonify({"error": "Invalid message content"}), 400

    # Optional: Get model from request if we want to support switching
    model = data.get('model', 'openrouter/auto') 
    api_key = data.get('api_key')
    
    # 1. Check Semantic Cache (V2 API Key)
    semantic_answer = check_semantic_match(user_message)
    if semantic_answer:
        return jsonify({"response": semantic_answer, "cached": True, "source": "semantic_cache"})

    # 2. Check Database Cache (Exact Match)
    if os.environ.get('ENABLE_CACHING', 'true').lower() == 'true':
        from database import get_cached_response, cache_response
        cached = get_cached_response(user_message, model)
        if cached:
            return jsonify({"response": cached, "cached": True})
    
    try:
        # 3. Generate New Response (Primary API Key)
        response_text = generate_response(user_message, model, api_key)
        
        # Cache the response
        if os.environ.get('ENABLE_CACHING', 'true').lower() == 'true':
            cache_response(user_message, model, response_text)
            
        return jsonify({"response": response_text, "cached": False})
    except Exception as e:
        print(f"Error generating response: {e}")
        return jsonify({"error": "Failed to generate response"}), 500

@app.route('/tts', methods=['POST'])
@limiter.limit("20 per minute")
def tts():
    data = request.json
    text = data.get('text')
    
    # Use provided keys or fallback to env vars
    # Use provided keys or fallback to env vars
    api_key = (data.get('api_key') or os.getenv("ELEVENLABS_API_KEY") or "").strip()
    voice_id = (data.get('voice_id') or os.getenv("ELEVENLABS_VOICE_ID") or "").strip()

    if not text or not api_key or not voice_id:
        print("ERROR: Missing text, api_key, or voice_id")
        return jsonify({"error": "Missing text, api_key, or voice_id"}), 400

    # Check Cache
    text_hash = hashlib.md5(f"{text}-{voice_id}".encode('utf-8')).hexdigest()
    cache_path = os.path.join(TTS_CACHE_DIR, f"{text_hash}.mp3")

    if os.path.exists(cache_path):
        print(f"Serving cached TTS for: {text[:20]}...")
        return send_file(cache_path, mimetype="audio/mpeg")

    # Call ElevenLabs
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    
    headers = {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": api_key
    }
    
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.5
        }
    }

    try:
        print(f"Generating new TTS for: {text[:20]}...")
        response = requests.post(url, json=payload, headers=headers)
        
        # Handle Render Shared IP Ban (Unusual Activity)
        if response.status_code == 401 and "Unusual activity" in response.text:
            print("WARNING: ElevenLabs blocked Render IP. Triggering fallback to WebSpeech.")
            return jsonify({"error": "ElevenLabs IP Block", "fallback": True}), 429

        if not response.ok:
            print(f"ElevenLabs API Error: {response.status_code} - {response.text}")
        response.raise_for_status()

        # Save to Cache
        with open(cache_path, "wb") as f:
            f.write(response.content)

        return send_file(cache_path, mimetype="audio/mpeg")

    except Exception as e:
        print(f"ElevenLabs Exception: {str(e)}")
        # If it's the IP block (caught above but raised separately?) no, returns 429.
        # For other exceptions, return 429 to trigger fallback safely
        return jsonify({"error": str(e), "fallback": True}), 429

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
