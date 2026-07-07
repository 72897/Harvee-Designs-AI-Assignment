import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, User, AlertCircle } from 'lucide-react';

export default function Task1Chat({ API_URL }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I am your University Allocation Assistant. Ask me anything about student registries, seat statistics, allocation outcomes, or category-wise summaries!'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const chatEndRef = useRef(null);

  const quickPrompts = [
    'How many students were allocated to each course?',
    'Which students did not receive their first preference?',
    'Which course had the highest rejection rate?',
    'Show category-wise allocation summary.'
  ];

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!textToSend) setInput('');
    setErrorMsg('');

    // Append user message
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/ai/allocation-chat`, { question: text });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.answer }]);
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.error || 'Failed to communicate with AI Assistant. Ensure API keys are set in backend/.env';
      setErrorMsg(errMsg);
      setMessages(prev => [...prev, { role: 'assistant', content: `Sorry, I encountered an error: ${errMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel p-6 flex flex-col h-[650px] relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center space-x-2 pb-4 border-b border-slate-800">
        <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-bold text-white text-base">AI Allocation Advisory Assistant</h3>
          <p className="text-xs text-slate-400">Natural language insights into registrations, seat limits, and priorities.</p>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-2">
        {messages.map((msg, idx) => {
          const isAssistant = msg.role === 'assistant';
          return (
            <div key={idx} className={`flex ${isAssistant ? 'justify-start' : 'justify-end'} items-start space-x-2.5`}>
              {isAssistant && (
                <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white flex-shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div className={`p-4 rounded-xl max-w-[85%] text-sm leading-relaxed border ${
                isAssistant 
                  ? 'bg-dark-900/60 border-slate-800/80 text-slate-100' 
                  : 'bg-indigo-600/15 border-indigo-500/20 text-white'
              }`}>
                {/* Parse simple markdown or render plain text */}
                <div className="whitespace-pre-line prose prose-invert max-w-none">
                  {msg.content}
                </div>
              </div>
              {!isAssistant && (
                <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 flex-shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white flex-shrink-0 animate-pulse">
              <Bot className="h-4 w-4" />
            </div>
            <div className="p-4 rounded-xl bg-dark-900/60 border border-slate-800/80 text-slate-400 text-sm flex items-center space-x-2">
              <span className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Prompts Panel */}
      {messages.length === 1 && (
        <div className="py-2 border-t border-slate-800/50">
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSendMessage(prompt)}
                className="text-xs px-3 py-1.5 rounded-full border border-slate-800 bg-dark-950/50 hover:bg-slate-900 text-slate-300 hover:text-white transition-all text-left"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input box */}
      <div className="pt-4 border-t border-slate-800 flex items-center space-x-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
          placeholder="Ask about allocation percentages, course fill rate, or specific candidate status..."
          className="flex-1 bg-dark-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={loading || !input.trim()}
          className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white disabled:opacity-50 transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
