import express from "express";
import axios from "axios";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    const apiKey = process.env.YOUTUBE_API_KEY;

    if (!q) {
      return res.status(400).json({ error: "Query parameter 'q' is required" });
    }

    if (!apiKey) {
      return res.status(500).json({ error: "YOUTUBE_API_KEY is missing in backend .env" });
    }

    const response = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params: {
        part: "snippet",
        q: q,
        key: apiKey,
        maxResults: 1,
        type: "video",
      },
    });

    if (response.data.items && response.data.items.length > 0) {
      const videoId = response.data.items[0].id.videoId;
      const autoplayUrl = `https://www.youtube.com/watch?v=${videoId}&autoplay=1`;
      return res.status(200).json({ videoId, autoplayUrl });
    } else {
      return res.status(404).json({ error: "No video found for your query" });
    }
  } catch (error) {
    console.error("YouTube Search Error:", error.response?.data || error.message);
    return res.status(500).json({ 
      error: "Internal server error searching YouTube",
      details: error.response?.data?.error?.message || error.message 
    });
  }
});

export default router;
