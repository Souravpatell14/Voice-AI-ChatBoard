import express from "express";
import axios from "axios";
import Chat from "../modals/chat.model.js";
import isAuth from "../middlewares/isAuth.js";

const router = express.Router();

// Get chat history for a session
router.get("/history/:sessionId", isAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ userId: req.userId, sessionId: req.params.sessionId });
    if (!chat) return res.status(200).json({ messages: [] });
    return res.status(200).json({ messages: chat.messages });
  } catch (error) {
    console.error("Error fetching chat history:", error);
    return res.status(500).json({ error: "Failed to fetch chat history" });
  }
});

router.post("/", isAuth, async (req, res) => {
  try {
    const { message, sessionId = "default" } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Retrieve or create chat session
    let chat = await Chat.findOne({ userId: req.userId, sessionId });
    if (!chat) {
      chat = new Chat({ userId: req.userId, sessionId, messages: [] });
    }

    // Add user message to history
    chat.messages.push({ role: "user", content: message });
    
    // Format messages for Python AI Service
    // Only send the last 10 messages for context window management
    const contextMessages = chat.messages.slice(-10).map(msg => ({
      role: msg.role === "ai" ? "assistant" : msg.role,
      content: msg.content
    }));

    // Call Python AI Service
    const pythonServiceUrl = process.env.PYTHON_AI_SERVICE_URL || "http://127.0.0.1:8000";
    
    console.log(`[AI Request] Sending to Python AI Service: ${pythonServiceUrl}/chat`);
    console.log(`[AI Request] User Input: "${message}"`);
    
    let reply = "";
    try {
      const response = await axios.post(`${pythonServiceUrl}/chat`, {
        messages: contextMessages
      });

      console.log("[AI Response] Received status:", response.status);
      
      reply = response.data?.reply;
      
      if (!reply || reply.trim() === "") {
        console.error("[AI Error] Empty response received from Python AI Service.");
        return res.status(500).json({ error: "Empty response from AI Service" });
      } else {
        console.log(`[AI Response] Valid reply received: "${reply.substring(0, 50)}..."`);
      }
      
    } catch (apiError) {
      console.error("[AI Error] API Call Failed:");
      let errorDetails = "Unknown AI API Error";
      if (apiError.response) {
        console.error("- Status:", apiError.response.status);
        console.error("- Data:", apiError.response.data);
        errorDetails = JSON.stringify(apiError.response.data);
      } else if (apiError.request) {
        console.error("- No response received (Python service might be down)");
        errorDetails = "Python AI service is down or unreachable.";
      } else {
        console.error("- Error Message:", apiError.message);
        errorDetails = apiError.message;
      }
      return res.status(500).json({ error: "AI Service Failure", details: errorDetails });
    }

    // Add AI response to history
    chat.messages.push({ role: "ai", content: reply });
    await chat.save();

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("[AI Error] General Error in AI Chat route:", error.message);
    return res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

export default router;
