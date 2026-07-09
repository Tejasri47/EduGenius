import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3-flash-preview";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

async function callAI(system: string, user: string): Promise<Json> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");

  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("AI is busy right now — please try again in a moment.");
    if (res.status === 402)
      throw new Error("AI credits exhausted. Please add credits in workspace settings.");
    throw new Error(`AI request failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content) as Json;
  } catch {
    return { raw: content };
  }
}

/* ---------------- Question Answering ---------------- */
export const answerQuestion = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ question: z.string().trim().min(3).max(2000) }).parse(d),
  )
  .handler(async ({ data }) => {
    const system =
      "You are EduGenie, an expert educational tutor. Always respond with valid JSON matching the exact schema requested. Use simple, clear language suitable for students.";
    const user = `Answer this educational question. Return JSON with keys:
{
  "answer": "direct, concise answer",
  "explanation": "clear explanation in simple language",
  "fact": "one interesting related fact",
  "example": "a real-world example",
  "related_topics": ["topic1","topic2","topic3"],
  "difficulty": "Easy | Medium | Hard",
  "reading_time_min": 2
}

Question: ${data.question}`;
    return await callAI(system, user);
  });

/* ---------------- Concept Explanation ---------------- */
export const explainConcept = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ concept: z.string().trim().min(2).max(500) }).parse(d))
  .handler(async ({ data }) => {
    const system =
      "You are EduGenie, an expert teacher. Explain concepts like a patient teacher. Always return valid JSON matching the requested schema.";
    const user = `Explain the concept below. Return JSON:
{
  "definition": "1-2 sentence formal definition",
  "simple_explanation": "explain like I'm 15",
  "formula": "formula if applicable, else empty string",
  "example": "worked example",
  "real_life": "real-life application",
  "common_mistakes": ["mistake 1","mistake 2"],
  "summary": "one-paragraph summary"
}

Concept: ${data.concept}`;
    return await callAI(system, user);
  });

/* ---------------- Quiz Generator ---------------- */
export const generateQuiz = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        topic: z.string().trim().min(2).max(200),
        difficulty: z.enum(["Easy", "Medium", "Hard"]),
        count: z.union([z.literal(5), z.literal(10), z.literal(15)]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const system =
      "You are EduGenie, an expert quiz maker. Generate high-quality multiple-choice questions. Always return valid JSON in the exact requested schema.";
    const user = `Generate a ${data.difficulty} quiz on "${data.topic}" with exactly ${data.count} MCQs.
Return JSON:
{
  "topic": "${data.topic}",
  "difficulty": "${data.difficulty}",
  "questions": [
    {
      "question": "...",
      "options": ["A","B","C","D"],
      "correct_index": 0,
      "explanation": "why this option is correct"
    }
  ]
}
Ensure options has exactly 4 items and correct_index is 0-3.`;
    return await callAI(system, user);
  });

/* ---------------- Summarizer ---------------- */
export const summarize = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ text: z.string().trim().min(30).max(15000) }).parse(d))
  .handler(async ({ data }) => {
    const system =
      "You are EduGenie, an expert educational summarizer. Return valid JSON matching the schema.";
    const words = data.text.trim().split(/\s+/).length;
    const user = `Summarize the following educational content. Return JSON:
{
  "short_summary": "2-3 sentence summary",
  "key_points": ["point1","point2","point3","point4","point5"],
  "definitions": [{"term":"...","meaning":"..."}],
  "formulae": ["formula1"],
  "exam_tips": ["tip1","tip2"],
  "word_count": ${words},
  "reading_time_min": ${Math.max(1, Math.round(words / 200))}
}

Content:
${data.text}`;
    return await callAI(system, user);
  });

/* ---------------- Roadmap ---------------- */
export const generateRoadmap = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ topic: z.string().trim().min(2).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const system = "You are EduGenie, a learning-path designer. Return valid JSON matching the schema.";
    const user = `Create a comprehensive learning roadmap for: ${data.topic}
Return JSON:
{
  "topic": "${data.topic}",
  "estimated_duration": "e.g. 3-6 months",
  "beginner": ["topic1","topic2","topic3","topic4"],
  "intermediate": ["topic1","topic2","topic3","topic4"],
  "advanced": ["topic1","topic2","topic3","topic4"],
  "projects": ["project1","project2","project3"],
  "books": ["book1","book2"],
  "courses": ["course1","course2"],
  "practice_sites": ["site1","site2"],
  "careers": ["role1","role2","role3"]
}`;
    return await callAI(system, user);
  });
