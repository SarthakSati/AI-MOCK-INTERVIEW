import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const AIChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<Message[]>([
    {
      role: 'assistant',
      content: "👋 Hello! I am your AI Prep Coach. Ask me anything about coding algorithms, database design, HR interview questions, or career planning!"
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [securityReason, setSecurityReason] = useState('');
  const [error, setError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    "🔍 Explain Binary Search",
    "💼 HR Interview Tips",
    "📝 Resume Summary Advice",
    "🏆 Top Coding Topics"
  ];

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    setError('');
    setSecurityReason('');
    
    const userMsg: Message = { role: 'user', content: textToSend };
    setHistory((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Exclude initial greeting from backend history parameter
      const chatHistoryForBackend = history.slice(1);

      const res = await api.post('/chat', {
        message: textToSend,
        history: chatHistoryForBackend
      });

      if (res.data.success) {
        const assistantMsg: Message = {
          role: 'assistant',
          content: res.data.data.response
        };
        setHistory((prev) => [...prev, assistantMsg]);
      } else {
        setError('Could not reach the coach. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setSecurityReason(err.response.data.reason || 'Input violates safety guidelines.');
        const blockMsg: Message = {
          role: 'assistant',
          content: '⚠️ Message blocked: The input matches prompt injection or instructions override threat parameters.'
        };
        setHistory((prev) => [...prev, blockMsg]);
      } else {
        setError('Failed to send message. Check server connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  const handleQuickPromptClick = (prompt: string) => {
    // Strip emoji if present
    const cleanPrompt = prompt.replace(/^[\u00a0-\u9fa5\ud800-\udbff\udf00-\udfff\ud83c\ud83d\ud83e\u2000-\u3000\u2010-\u2199\u25a0-\u27bf\u2900-\u297f\u2b00-\u2bff\u2100-\u214f\u2300-\u23ff\u2b50\u2b55\u3030\u303d\u309b\u309c\u2600-\u27ef]\s*/, '');
    handleSendMessage(cleanPrompt);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* CHAT WINDOW */}
      {isOpen && (
        <div className="w-[380px] h-[520px] bg-[#0b0c16]/95 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col mb-4 backdrop-blur-md animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xl">🤖</span>
              <div>
                <h3 className="text-sm font-bold text-slate-200">Prep Coach AI</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[10px] text-slate-400">Online Mentor</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white text-lg font-bold p-1 transition-all"
            >
              &times;
            </button>
          </div>

          {/* Messages Section */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-black/45 scrollbar-thin">
            {history.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-in`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : msg.content.startsWith('⚠️')
                        ? 'bg-rose-950/20 border border-rose-500/20 text-rose-300 rounded-bl-none'
                        : 'bg-slate-800/60 border border-slate-700/40 text-slate-200 rounded-bl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {/* Quick Prompts - show if only initial message is present */}
            {history.length === 1 && (
              <div className="grid grid-cols-2 gap-2 pt-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleQuickPromptClick(prompt)}
                    className="p-3 bg-slate-900/40 hover:bg-indigo-600/10 border border-slate-800 hover:border-indigo-500/30 text-left text-[11px] text-slate-300 rounded-2xl transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Typing Indicator */}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-800/40 border border-slate-700/40 px-4 py-3 rounded-2xl rounded-bl-none flex items-center gap-1">
                  <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Warning Message */}
          {(securityReason || error) && (
            <div className="px-4 py-2 bg-rose-950/30 border-t border-rose-500/20 text-[10px] text-rose-400 font-semibold">
              {securityReason ? `⚠️ Guardrail Blocked: ${securityReason}` : `⚠️ Error: ${error}`}
            </div>
          )}

          {/* Footer Input */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 bg-slate-950/40 border-t border-slate-800 flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask coach (e.g. explain dynamic programming)..."
              className="flex-1 px-4 py-2 bg-slate-900 border border-slate-800 focus:border-indigo-500/80 rounded-xl text-xs text-white focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center shrink-0"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* FLOAT TOGGLE BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 bg-grad-primary text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all duration-150 relative"
      >
        {isOpen ? (
          <span className="text-xl font-bold">&times;</span>
        ) : (
          <span className="text-2xl">💬</span>
        )}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-emerald-500 border-2 border-[#0a0b14] rounded-full"></span>
        )}
      </button>
    </div>
  );
};

export default AIChatbot;
