const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

function hasGemini() {
  return !!genAI;
}

async function generateDrawingPrompts(count = 2) {
  if (!hasGemini()) {
    return [
      'Object/Still life: Bottle, cup, shoes, simple background. Focus on light-shadow, volume.',
      'Figure/Anatomy: Standing pose with shoulder–hip balance, gesture flow, correct proportions.'
    ].slice(0, count);
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const prompt = `You are a BFA tutor. Generate ${count} concise drawing tasks for daily practice.
  Constraints:
  - Options include: Object/Still life, Figure/Anatomy, Composition (village life, market, festival, daily life).
  - Each task one sentence under 25 words, with explicit focus on observation, proportion, composition or light-shadow.
  - Avoid style; emphasize volume/depth, balanced space.`;
  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, count);
}

async function generateInterviewQuestions(count = 5) {
  if (!hasGemini()) {
    return [
      'Why BFA? Explain your learning goals in composition and anatomy.',
      'Why Rabindra Bharati University? Mention curriculum and heritage.',
      'Name a favourite Indian artist and why their work inspires you.',
      'Name a favourite foreign artist and your interpretation of their visual language.',
      'Which specialization do you prefer and why? Outline future plan after BFA.'
    ].slice(0, count);
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const prompt = `Generate ${count} interview questions for BFA entrance.
  Must include: Why BFA? Why Rabindra Bharati University? Favourite Indian artist? Favourite foreign artist? Specialization and future plan.
  Keep each question under 22 words.`;
  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, count);
}

async function suggestInterviewAnswer(question, profile) {
  if (!hasGemini()) {
    return `Draft: I observe daily life and convert it into visual form. I seek formal training in composition, anatomy, and visual language to grow.`;
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const prompt = `Question: ${question}
  Candidate profile: ${JSON.stringify(profile || {})}
  Write a concise, authentic answer in first person (80–120 words), calm and respectful, avoiding fake names or over-smart tone.`;
  const r = await model.generateContent(prompt);
  return r.response.text();
}

async function analyzeDrawingImage(imagePath, promptText) {
  if (!hasGemini()) {
    return {
      observation: 6,
      proportion: 6,
      composition: 6,
      lightShadow: 6,
      handmadeLikelihood: 0.6,
      comments: 'Good start. Improve volume and balanced space. Clarify light direction and edge softness.'
    };
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
  const mimeType = inferMimeType(imagePath);
  const data = fs.readFileSync(imagePath);
  const base64Data = data.toString('base64');
  const instructions = `You are a strict BFA tutor.
  Evaluate the submitted handmade drawing for: observation, proportion, composition, light-shadow (scores 1–10).
  Detect if image appears handmade vs photo/digital (0–1 likelihood).
  Give 3 crisp bullet comments focusing on volume/depth, gesture flow, and balanced space. Return JSON only.`;
  const r = await model.generateContent([
    { text: instructions },
    { text: `Task: ${promptText}` },
    {
      inlineData: {
        mimeType,
        data: base64Data
      }
    }
  ]);
  const text = r.response.text();
  const parsed = safeParseJSON(text);
  return parsed || {
    observation: 5, proportion: 5, composition: 5, lightShadow: 5,
    handmadeLikelihood: 0.5, comments: 'Feedback parsing fallback.'
  };
}

async function evaluateInterviewAnswer(question, answerText) {
  if (!hasGemini()) {
    return {
      clarity: 7,
      authenticity: 7,
      relevance: 7,
      suggestions: 'Tighten the link between observation and visual language. Avoid generic claims; add one concrete example.'
    };
  }
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const prompt = `Evaluate the answer for an interview question.
  Question: ${question}
  Answer: ${answerText}
  Score clarity, authenticity, relevance (1–10) and provide 2 improvement suggestions. Return JSON only.`;
  const r = await model.generateContent(prompt);
  const text = r.response.text();
  return safeParseJSON(text) || { clarity: 6, authenticity: 6, relevance: 6, suggestions: 'General improvement suggested.' };
}

function inferMimeType(p) {
  const ext = path.extname(p).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

function safeParseJSON(s) {
  try {
    const clean = s.trim().replace(/^```json/i, '').replace(/```$/i, '').trim();
    return JSON.parse(clean);
  } catch {
    return null;
  }
}

module.exports = {
  hasGemini,
  generateDrawingPrompts,
  generateInterviewQuestions,
  suggestInterviewAnswer,
  analyzeDrawingImage,
  evaluateInterviewAnswer
};

