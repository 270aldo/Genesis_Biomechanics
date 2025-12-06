import React, { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import type { ChatMessage } from '../types';
import { CHAT_HISTORY_INIT } from '../utils/constants';

interface ChatInterfaceProps {
  onClose: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>(CHAT_HISTORY_INIT);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    
    // Simulate AI Latency
    setTimeout(() => {
       const aiMsg: ChatMessage = { 
           role: 'system', 
           content: 'Processing query... based on the velocity loss of 0.1m/s, I recommend increasing rest periods by 30s.', 
           timestamp: Date.now() 
       };
       setMessages(prev => [...prev, aiMsg]);
    }, 1500);
  };

  return (
    <div className="h-[450px] flex flex-col bg-[#050505] border border-white/10 rounded-3xl overflow-hidden animate-in slide-in-from-bottom-5 shadow-2xl">
       {/* Header */}
       <div className="p-4 border-b border-white/5 bg-neutral-900/50 flex justify-between items-center backdrop-blur-md">
          <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-ngx-500 animate-pulse"></div>
              <span className="text-xs font-bold text-white uppercase tracking-wider">Blaze <span className="text-neutral-500">Live</span></span>
          </div>
          <button onClick={onClose} className="hover:bg-white/10 p-1 rounded-full transition-colors"><X size={16} className="text-neutral-500" /></button>
       </div>

       {/* Message List */}
       <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {messages.map((m, i) => (
             <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed ${
                    m.role === 'user' 
                        ? 'bg-neutral-800 text-white rounded-br-none' 
                        : 'bg-gradient-to-br from-ngx-900 to-indigo-950 border border-ngx-500/20 text-indigo-50 rounded-bl-none'
                }`}>
                    {m.content}
                </div>
             </div>
          ))}
          <div ref={messagesEndRef} />
       </div>

       {/* Input Area */}
       <div className="p-3 bg-neutral-900/50 border-t border-white/5 flex gap-2 backdrop-blur-md">
          <input 
              value={input} 
              onChange={e => setInput(e.target.value)} 
              placeholder="Ask Blaze about your form..." 
              className="flex-1 bg-black border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-ngx-500 placeholder:text-neutral-600 transition-colors" 
              onKeyDown={e => e.key === 'Enter' && handleSend()} 
          />
          <button 
              onClick={handleSend} 
              disabled={!input.trim()}
              className="w-12 h-12 rounded-xl bg-ngx-600 flex items-center justify-center text-white hover:bg-ngx-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
              <Send size={18}/>
          </button>
       </div>
    </div>
  );
};

export default ChatInterface;