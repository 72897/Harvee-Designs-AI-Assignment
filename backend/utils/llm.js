import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Utility to interact with LLMs (Gemini and OpenAI)
 */
export const callLLM = async (prompt, systemInstruction = '') => {
  const provider = process.env.AI_PROVIDER || 'gemini';
  
  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OpenAI API Key is missing. Please add OPENAI_API_KEY to backend/.env');
    }
    const openai = new OpenAI({ apiKey });
    const messages = [];
    if (systemInstruction) {
      messages.push({ role: 'system', content: systemInstruction });
    }
    messages.push({ role: 'user', content: prompt });
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.1
    });
    return response.choices[0].message.content.trim();
  } else {
    // Default to Gemini
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API Key is missing. Please add GEMINI_API_KEY to backend/.env');
    }
    
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { temperature: 0.1, ...(systemInstruction && { systemInstruction }) }
    });
    return response.text.trim();
  }
};
