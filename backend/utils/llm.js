import { GoogleGenerativeAI } from '@google/generative-ai';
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
    
    // Using standard @google/generative-ai
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: { temperature: 0.1 }
    });

    let fullPrompt = prompt;
    if (systemInstruction) {
      fullPrompt = `${systemInstruction}\n\nUser Question:\n${prompt}`;
    }
    
    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text().trim();
  }
};
