/**
 * analyzer.js — Uses OpenAI to analyze commits and return structured report data
 */

const OpenAI = require("openai");
require("dotenv").config();

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Analyze today's commits and return structured report objects
 * @param {Array}  commits  - Array of commit objects from github.js
 * @param {string} username - GitHub username
 * @returns {Promise<Array>} - Array of report objects ready for formatter
 */
async function analyzeCommits(commits, username) {
  // Read config for client name, wing, repo URL, live link
  const clientName = process.env.CLIENT_NAME || username;
  const wing = process.env.RELATED_WING || "Frontend";
  const repoUrl = process.env.REPO_URL || "";
  const liveLink = process.env.LIVE_LINK || "";

  // No commits today
  if (commits.length === 0) {
    return [
      {
        clientName,
        wing,
        progress: "0%",
        summary: ["No commits pushed today."],
        repoUrl,
        liveLink,
      },
    ];
  }

  // Build commit list for prompt
  const commitLines = commits.map((c) => `[${c.repo}] ${c.message}`).join("\n");

  const prompt = `You are summarizing a developer's work for a daily client status report.

Based on these GitHub commits, generate a progress summary.

COMMITS:
${commitLines}

Respond ONLY with valid JSON in this exact format, no other text:
{
  "progress": "70%",
  "summary": [
    "Short bullet point about what was done",
    "Another bullet point",
    "Another bullet point"
  ]
}

Rules:
- progress: estimate completion percentage based on the nature of commits (fixes/tweaks = lower, new features = higher). If commits look like final delivery write "delivered".
- summary: 2-5 bullet points, each a short plain sentence describing what was done. No dashes, no markdown. Start each with a capital letter.
- Be specific — mention the actual UI elements, pages, or features from the commit messages.
- No emojis, no markdown formatting in the text.`;

  try {
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant. Respond only with valid JSON.",
        },
        { role: "user", content: prompt },
      ],
    });

    let raw = response.choices[0].message.content.trim();
    // Strip markdown code fences if present
    raw = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    const parsed = JSON.parse(raw);

    return [
      {
        clientName,
        wing,
        progress: parsed.progress || `${commits.length} commits`,
        summary: parsed.summary || commits.slice(0, 5).map((c) => c.message),
        repoUrl,
        liveLink,
      },
    ];
  } catch (err) {
    console.error("OpenAI error:", err.message);
    // Fallback: use raw commit messages
    return [
      {
        clientName,
        wing,
        progress: `${commits.length} commits`,
        summary: commits.slice(0, 5).map((c) => c.message),
        repoUrl,
        liveLink,
      },
    ];
  }
}

module.exports = { analyzeCommits };
