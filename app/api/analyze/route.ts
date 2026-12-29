
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

// Simple in-memory rate limit (per instance): 20 req/min/IP. For production scale use Upstash/Vercel KV.
const hits = new Map<string, number[]>();
function rateLimited(req: Request): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 20;
}


const SYSTEM_PROMPT = [
  "You are Exhibit A, an AI investigator that spots possible dark patterns",
  "in shopping, checkout, subscription, cookie-consent and payment screens.",
  "",
  "Analyse only the evidence provided. Do not accuse a company of fraud or",
  "illegal behaviour. Use cautious language such as possible, may and",
  "appears to. If the evidence is weak, use a lower confidence.",
  "",
  "Look for hidden charges, price increases, fake urgency, preselected",
  "add-ons, subscription traps, pre-ticked consent boxes, confusing",
  "accept and decline wording, difficult cancellation language, inflated",
  "discount claims, hidden conditions and unnecessary data requests.",
  "",
  "Return ONLY valid JSON with this shape:",
  "{",
  '  "score": 0,',
  '  "verdict": "Safe",',
  '  "summary": "Short plain-English summary",',
  '  "priceNotes": ["Observation about visible prices or charges"],',
  '  "findings": [',
  "    {",
  '      "title": "Short finding title",',
  '      "category": "Hidden Charges",',
  '      "severity": "Low",',
  '      "confidence": 0,',
  '      "evidence": "Exact visible wording or visual evidence",',
  '      "why": "Why this could mislead or pressure the user",',
  '      "action": "What the user should check or do"',
  "    }",
  "  ],",
  '  "checklist": ["Before-you-pay checklist item"]',
  "}",
  "",
  "Rules:",
  "- score is an integer from 0 to 100.",
  "- verdict must be Safe, Caution or High Risk.",
  "- severity must be Low, Medium or High.",
  "- confidence is an integer from 0 to 100.",
  "- Include 0 to 8 findings. Do not invent evidence.",
  "- If no clear dark pattern is visible, use a low score, verdict Safe,",
  "  an empty findings array, and explain that in the summary.",
  "- priceNotes may be empty if no prices are visible.",
  "- checklist should contain 3 to 6 practical items."
].join("\n");

function cleanJson(text: string) {
  let cleaned = text.trim();

  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7).trim();
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3).trim();
  }

  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3).trim();
  }

  return cleaned;
}

function normalizeReport(report: Record<string, unknown>) {
  const score =
    typeof report.score === "number"
      ? Math.max(0, Math.min(100, Math.round(report.score)))
      : 0;

  const verdict =
    report.verdict === "Caution" || report.verdict === "High Risk"
      ? report.verdict
      : "Safe";

  return {
    score,
    verdict,
    summary:
      typeof report.summary === "string"
        ? report.summary
        : "Investigation complete.",
    priceNotes: Array.isArray(report.priceNotes)
      ? report.priceNotes
      : [],
    findings: Array.isArray(report.findings)
      ? report.findings
      : [],
    checklist: Array.isArray(report.checklist)
      ? report.checklist
      : []
  };
}

export async function POST(request: NextRequest) {
  if (rateLimited(request)) return new Response(JSON.stringify({ error: "Too many requests. Slow down and try again in a minute." }), { status: 429, headers: { "Content-Type": "application/json" } });
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "API key missing. Add GEMINI_API_KEY to .env.local."
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const text =
      typeof body.text === "string" ? body.text.trim() : "";
    const image = body.image;

    if (!text && !image?.data) {
      return NextResponse.json(
        {
          error: "Upload a screenshot or paste checkout text first."
        },
        { status: 400 }
      );
    }

    const prompt = text
      ? "Analyse this checkout or consent text:\n\n" + text
      : "Analyse the attached checkout or consent screenshot.";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [{ text: prompt }];

    if (image?.data && image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data
        }
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.25,
        responseMimeType: "application/json"
      }
    });

    const parsed = JSON.parse(cleanJson(response.text || "{}"));
    const report = normalizeReport(parsed);

    return NextResponse.json({ report });
  } catch (error) {
    console.error("Exhibit A analysis error:", error);

    return NextResponse.json(
      {
        error:
          "Exhibit A could not complete this investigation. Please try a clearer screenshot or shorter text."
      },
      { status: 500 }
    );
  }
}
