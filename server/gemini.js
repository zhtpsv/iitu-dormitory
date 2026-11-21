
import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];
    cb(null, allowed.includes(file.mimetype));
  }
});

app.post("/api/analyze-document", (req, res) => {
  upload.single("document")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: err.message
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: "Upload a PDF, JPG or PNG file."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Gemini API key is missing."
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
      });

      
const applicationData = (() => {
  try {
    return JSON.parse(req.body.applicationData || "{}");
  } catch {
    return {};
  }
})();

const prompt = `
You are an AI document screening assistant for the
IITU Dormitory Management System in Kazakhstan.

Your task is to analyze an uploaded student document
and identify evidence of potential priority for
dormitory accommodation.

CURRENT DATE: ${new Date().toISOString().slice(0, 10)}

IMPORTANT:
You are NOT authorized to approve or reject students,
verify document authenticity, or grant dormitory places.

The following categories are proposed screening categories
for this educational prototype. They are NOT a verified
official IITU eligibility policy.
STUDENT APPLICATION DATA:
${JSON.stringify(applicationData, null, 2)}

IMPORTANT CROSS-CHECK:
- Compare the claimed priority category with the uploaded document.
- Treat student-entered information as an unverified claim.
- Determine whether the document actually supports the claimed category.
- If the student claims Altyn Belgi but uploads an unrelated certificate,
  report insufficient evidence.
- If the document does not mention the claimed category, do not confirm it.
- If the student selects no preferential category, do not invent one.
- Identify discrepancies between the application and document.
- Never automatically approve or reject dormitory accommodation.
POTENTIAL PRIORITY CATEGORIES:

1. Disability
   Students with disabilities.
   Russian: инвалидность, лицо с инвалидностью.
   Kazakh: мүгедектігі бар студент.

2. Orphan / Without parental care
   Orphans and students without parental care.
   Russian: сирота, оставшийся без попечения родителей.
   Kazakh: жетім, ата-анасының қамқорлығынсыз қалған.

3. Parent with disability
   Students whose parent has a documented disability.
   Russian: родитель с инвалидностью.
   Kazakh: ата-анасының мүгедектігі.

4. Kandas
   Students with documented kandas status.
   Russian: кандас.
   Kazakh: қандас.

5. Serpin Program
   Students participating in the Serpin educational program.
   Russian: программа Серпін.
   Kazakh: Серпін бағдарламасы.

6. Altyn Belgi
   Students with documented Altyn Belgi distinction.
   Russian: Алтын белгі.
   Kazakh: Алтын белгі.

7. Rural Youth
   Students from rural areas participating in a qualifying
   educational program.
   Rural origin alone is insufficient to establish eligibility.

8. Social Support
   Other documented social circumstances that may be
   relevant to dormitory priority, subject to policy review.

GENERAL APPLICANTS:
If no priority category is supported by the document,
return "None / General applicant".

REGISTRATION:
If the document contains a permanent registration city,
extract it.

- Almaty registration does NOT automatically mean rejection.
- Registration outside Almaty does NOT automatically mean approval.
- If registration is not mentioned, return "Not found".
- Registration restrictions require administrator review
  against the current university policy.

DOCUMENT VALIDATION RULES:

1. Extract only information actually present.
2. Do not invent names, dates, organizations or categories.
3. Do not infer disability, orphan status or other sensitive
   circumstances from unrelated information.
4. Distinguish an explicitly stated category from evidence
   that supports that category.
5. A claim of priority without supporting evidence must
   be marked as insufficient evidence.
6. If the document says "Категория: нет" or explicitly
   states that no preferential category applies,
   do not assign a priority category.
7. A document marked as a test or sample must not be
   treated as official evidence.
8. Missing stamps, signatures or issuer information may
   require review, but do not prove forgery.
9. Interpret dates in DD.MM.YYYY format correctly.
10. Flag a future issue date only when it is later
    than CURRENT DATE.
11. Never declare a document authentic or fraudulent.
12. Never make a final dormitory eligibility decision.

SCREENING STATUS:
Use exactly one of:
- "Potentially supported"
- "Insufficient evidence"
- "Potential inconsistencies detected"

Return ONLY a valid JSON object with this structure:

{
  "documentType": "string",
  "studentName": "string",
  "issuer": "string",
  "issueDate": "string",
  "category": "string",
  "status": "string",
  "explanation": "string",
  "evidence": ["string"],
  "missingInformation": ["string"],
  "suspiciousDetails": ["string"],
  "registrationCity": "string",
  "priorityGroup": "string",
  "requiresHumanReview": true
}

FIELD RULES:

- Use "Not found" for missing text fields.
- category must contain the supported potential
  priority category, or "None / General applicant".
- priorityGroup must be one of:
  "Priority review",
  "General queue",
  "Registration review",
  "Manual review".

PRIORITY GROUP RULES:

- If a priority category is supported by evidence,
  use "Priority review".
- If no priority category is established and the
  registration city is outside Almaty, use "General queue".
- If no priority category is established and the
  permanent registration city is Almaty,
  use "Registration review".
- If essential information is missing, contradictory,
  or unclear, use "Manual review".

These priority groups are preliminary workflow labels,
not final eligibility decisions.

Write the explanation in Russian.
Return valid JSON only.
`;


console.log(
  "Gemini model:",
  process.env.GEMINI_MODEL || "gemini-3.8-flash"
);
      



const models = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite"
];

let response = null;
let lastError = null;

for (const model of models) {
  try {
    console.log(`Trying Gemini model: ${model}`);

    response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: req.file.buffer.toString("base64")
          }
        },
        { text: prompt }
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.1
      }
    });

    console.log(`Success with model: ${model}`);
    break;

  } catch (error) {
    lastError = error;

    const message = String(error.message || error);
    const status = error.status || error.code;

    console.error(`${model} failed:`, message);

    const retryable =
      status === 503 ||
      status === 429 ||
      /"code"\s*:\s*(503|429)/.test(message);

    if (!retryable) {
      throw error;
    }
  }
}

if (!response) {
  throw lastError || new Error(
    "All Gemini models are unavailable."
  );
}


      const result = JSON.parse(response.text);

      res.json({
        success: true,
        result: {
          ...result,
          requiresHumanReview: true
        }
      });
    } catch (error) {
      console.error("Gemini error:", error.message);
      res.status(500).json({
        error: "Document analysis failed. Check server logs."
      });
    }
  });
});
app.get("/", (req, res) => {
  res.json({
    status: "online",
    service: "IITU Dormitory Gemini AI",
    message: "AI document analysis server is running"
  });
});

app.listen(3001, () => {
  console.log("Gemini API running on http://localhost:3001");
});
