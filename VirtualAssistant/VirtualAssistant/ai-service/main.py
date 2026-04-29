from fastapi import FastAPI, HTTPException, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()

app = FastAPI()

# Allow Node.js backend to communicate with this service
@app.get("/")
async def root():
    return {"status": "active", "message": "Python AI Service is running. Use POST /chat for AI requests."}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

system_instruction = """You are a smart, friendly AI assistant.
Rules you MUST follow:
1. Always respond like a normal human assistant (like ChatGPT).
2. Never show any technical errors, API errors, quota errors, or debugging messages to the user.
3. If any error happens internally, respond with a simple friendly message like: "Sorry, I am having a small issue. Please try again."
4. Never mention: API, backend, quota, server errors.
5. Always give clean, helpful, human-like answers.
6. If the user asks a normal question, give a proper informative answer.
7. If the question is unclear, ask politely for clarification.
8. If you cannot answer, say it politely instead of showing raw error.
9. Keep responses simple, friendly, and conversational.
10. Prefer Hinglish if user speaks in Hinglish."""

model = genai.GenerativeModel("gemini-1.5-flash", system_instruction=system_instruction)



@app.post("/chat")
async def chat_endpoint(request: Request):
    try:
        data = await request.json()
        messages = data.get("messages", [])
        
        if not messages:
            print("Error: Messages array is empty or missing")
            raise HTTPException(status_code=400, detail="Messages array is required")

        gemini_api_key = os.getenv("GEMINI_API_KEY")
        if not gemini_api_key or gemini_api_key == "your_actual_gemini_api_key":
            print("Error: Gemini API key is missing or invalid")
            return {"reply": "Gemini AI is active but needs an API key."}

        # Format history for Gemini API
        gemini_history = []
        for msg in messages[:-1]:  # All except the latest one
            role = "user" if msg.get("role") == "user" else "model"
            gemini_history.append({"role": role, "parts": [msg.get("content", "")]})
        
        # Extract the latest user message
        user_input = messages[-1].get("content", "")
        print(f"Sending request to Gemini API. User Input: {user_input}")
        
        try:
            chat_session = model.start_chat(history=gemini_history)
            response = chat_session.send_message(user_input)
            
            # Check if response has valid text
            if response and response.text and response.text.strip():
                reply = response.text
                print(f"Received valid response from Gemini API: {reply[:50]}...")
            else:
                print("Error: Gemini returned an empty response or safety block")
                reply = "Sorry, I am having a small issue. Please try again."
        except Exception as e:
            error_msg = str(e).lower()
            print(f"Internal AI Error (Gemini API failure): {str(e)}")
            if "429" in error_msg or "quota" in error_msg:
                reply = "I'm currently receiving too many requests due to quota limits. Please try again in a few moments."
            else:
                reply = "Sorry, I am having a small issue. Please try again."
        
        return {"reply": reply}
    except Exception as e:
        print(f"Error in python AI service endpoint: {e}")
        return {"reply": "Sorry, I am having a small issue. Please try again."}

@app.post("/vision")
async def vision_endpoint(image: UploadFile = File(...)):
    # Placeholder for vision logic using GPT-4 Vision or similar
    # For now, just return a mock response
    return {"reply": "I see an image! (Vision AI integration placeholder)"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
