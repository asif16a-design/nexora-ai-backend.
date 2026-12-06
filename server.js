
const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();

app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const BACKEND_SECRET = process.env.BACKEND_SECRET;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

const anthropic = API_KEY
    ? new Anthropic({ apiKey: API_KEY })
    : null;

// Health check
app.get("/", (req, res) => {
    res.json({
        name: "NEXORA AI",
        status: "ONLINE",
        message: "NEXORA AI backend is running."
    });
});

// AI chat endpoint
app.post("/chat", async (req, res) => {
    try {
        // Check backend connection secret
        if (!BACKEND_SECRET ||
            req.headers["x-backend-secret"] !== BACKEND_SECRET) {
            return res.status(401).json({
                error: "Unauthorized request"
            });
        }

        if (!anthropic) {
            return res.status(503).json({
                error: "AI service is not configured"
            });
        }

        const { userId, username, displayName, message } = req.body;

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                error: "A valid message is required"
            });
        }

        if (message.length > 4000) {
            return res.status(400).json({
                error: "Message is too long"
            });
        }

        const response = await anthropic.messages.create({
            model: MODEL,
            max_tokens: 1200,
            system: `You are NEXORA AI, a helpful, intelligent assistant.
Give clear, accurate and friendly answers.
The user's Roblox username is ${String(username || "Player").slice(0, 50)}.
Their display name is ${String(displayName || "Player").slice(0, 50)}.
Their Roblox user ID is ${String(userId || "Unknown")}.
Never reveal private server secrets or API keys.`,
            messages: [
                {
                    role: "user",
                    content: message
                }
            ]
        });

        const reply = response.content
            .filter(item => item.type === "text")
            .map(item => item.text)
            .join("\n");

        return res.json({
            reply: reply || "I couldn't generate a response. Please try again."
        });

    } catch (error) {
        console.error("NEXORA AI error:", error.message);

        return res.status(500).json({
            error: "AI service temporarily unavailable"
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`NEXORA AI backend running on port ${PORT}`);
});
