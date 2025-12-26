import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Loader2, ShieldCheck } from 'lucide-react';
import { ChatMessage } from '../types';

const GardenAI: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Guten Tag! Ich bin der digitale Assistent von Kirschs Gartenbau. Wie kann ich Ihnen heute helfen?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage = input.trim();
    setInput('');
    const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      });
      if (!response.ok) throw new Error('Netzwerk-Antwort war nicht ok');
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      setMessages(prev => [...prev, { role: 'model', text: '' }]);
      let currentText = '';
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          currentText += chunk;
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1].text = currentText;
            return updated;
          });
        }
      }
    } catch (error) {
      console.error('KI-System Fehler:', error);
      setMessages(prev => [...prev, { role: 'model', text: 'Fehler beim Laden.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60] font-sans">
      {isOpen ? (
        <div className="bg-white rounded-[2rem] shadow-[0_25px_60px_rgba(0,0,0,0.18)] w-80 md:w-[420px] overflow-hidden flex flex-col border border-slate-100 h-[600px]">
          <div className="bg-slate-900 px-6 py-5 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-green-500" />
              <p className="font-bold text-sm">Garten-Experte AI</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-xl transition-all"><X className="h-6 w-6 text-slate-400" /></button>
          </div>
          <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-6 bg-slate-50/40">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-4 rounded-2xl text-sm ${m.role === 'user' ? 'bg-green-700 text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>{m.text}</div>
              </div>
            ))}
          </div>
          <div className="p-5 bg-white border-t border-slate-100 flex gap-2">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Frage stellen..." className="flex-grow p-3 bg-slate-50 rounded-xl outline-none" />
            <button onClick={handleSend} disabled={isLoading} className="p-3 bg-slate-900 text-white rounded-xl">{isLoading ? <Loader2 className="animate-spin" /> : <Send />}</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setIsOpen(true)} className="bg-slate-900 text-white p-5 rounded-full shadow-2xl hover:bg-green-700 transition-all"><MessageSquare /></button>
      )}
    </div>
  );
};
export default GardenAI;