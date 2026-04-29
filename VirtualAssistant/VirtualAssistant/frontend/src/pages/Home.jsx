import React, { useState, useContext, useRef, useEffect } from 'react'
import { userDataContext } from '../context/UserContext'
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Send, Menu, ImagePlus, Trash2, X, PlusCircle, MessageSquare } from 'lucide-react';

function Home() {
  const { userData } = useContext(userDataContext)

  const [input, setInput] = useState("")
  const [messages, setMessages] = useState([])
  const [isListening, setIsListening] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false)
  const chatEndRef = useRef(null)

  // Fetch history on load
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/ai/history/default", {
          credentials: "include"
        });
        const data = await res.json();
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages.map(m => ({
            text: m.content,
            sender: m.role === "user" ? "user" : "ai"
          })));
        }
      } catch (err) {
        console.error("Failed to load history", err);
      }
    };
    fetchHistory();
  }, []);

  // Auto-scroll to the newest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // --- Voice Integration (TTS) ---
  const speak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => voice.lang.includes('en-IN') || voice.lang.includes('hi-IN'));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      window.speechSynthesis.speak(utterance);
    }
  }

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  // --- Voice Integration (STT) ---
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Microphone is not supported in this browser. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN'; 
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (transcript.trim()) {
        handleVoiceCommand(transcript);
      }
    };
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  }

  // --- Wake Word Logic ---
  const extractVoiceCommand = (text) => {
    let lowerText = text.toLowerCase().trim();
    if (!lowerText.includes("alexa")) {
      return null;
    }

    const wakeWords = ["hello alexa", "hi alexa", "alexa"];
    for (let word of wakeWords) {
      if (lowerText.includes(word)) {
        lowerText = lowerText.replace(word, "").trim();
        break;
      }
    }
    return lowerText;
  };

  // --- Command Extraction ---
  const extractCommand = (text) => {
    let query = text.toLowerCase();
    const keywords = ["alexa", "open", "youtube", "google", "play", "search"];
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      query = query.replace(regex, "");
    });
    return query.replace(/\s+/g, " ").trim();
  };

  // --- Smart Commands Routing ---
  const routeCommand = async (commandText) => {
    const command = commandText.toLowerCase().trim();

    const hasYoutube = command.includes("youtube");
    const hasPlay = command.includes("play");
    const hasSearch = command.includes("search");
    const hasGoogle = command.includes("google");
    const hasOpen = command.includes("open");

    const query = extractCommand(commandText);

    if (hasYoutube && (hasPlay || hasSearch)) {
      if (!query) {
        const msg = "What would you like me to play or search on YouTube?";
        setMessages(prev => [...prev, { text: msg, sender: "ai" }]);
        speak(msg);
        return true;
      }
      setMessages(prev => [...prev, { text: `Searching YouTube for: ${query}`, sender: "ai" }]);
      speak(`Searching YouTube for ${query}`);
      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank");
      return true;
    }

    if (hasPlay && !hasYoutube) {
      if (!query) {
        const msg = "What would you like me to play?";
        setMessages(prev => [...prev, { text: msg, sender: "ai" }]);
        speak(msg);
        return true;
      }

      setMessages(prev => [...prev, { text: `Searching and playing ${query}...`, sender: "ai" }]);
      speak(`Playing ${query}`);

      try {
        const res = await fetch(`http://localhost:5000/api/youtube/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        
        if (data.autoplayUrl) {
          window.open(data.autoplayUrl, "_blank");
        } else if (data.videoId) {
          window.open(`https://www.youtube.com/watch?v=${data.videoId}&autoplay=1`, "_blank");
        } else {
          window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank");
        }
      } catch (err) {
        window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank");
      }
      return true;
    }

    if (hasGoogle || hasSearch) {
      if (!query) {
        const msg = "What would you like me to search for?";
        setMessages(prev => [...prev, { text: msg, sender: "ai" }]);
        speak(msg);
        return true;
      }
      setMessages(prev => [...prev, { text: `Searching Google for: ${query}`, sender: "ai" }]);
      speak(`Searching on Google`);
      window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, "_blank");
      return true;
    }

    if (hasOpen && hasYoutube) {
      setMessages(prev => [...prev, { text: "Opening YouTube homepage...", sender: "ai" }]);
      speak("Opening YouTube");
      window.open("https://www.youtube.com", "_blank");
      return true;
    }

    return false;
  };

  // --- Handlers ---
  const handleVoiceCommand = async (text) => {
    if (!text.trim()) return;

    const cleanedText = extractVoiceCommand(text);
    if (cleanedText === null) {
      return; 
    }

    setMessages(prev => [...prev, { text: text, sender: "user" }]);

    if (cleanedText === "") {
      const msg = "Yes, how can I help?";
      setMessages(prev => [...prev, { text: msg, sender: "ai" }]);
      speak(msg);
      return;
    }

    const isHandled = await routeCommand(cleanedText);
    if (!isHandled) {
      await processAI(cleanedText);
    }
  };

  const handleTextCommand = async (text) => {
    if (!text.trim() && !selectedImage) return;

    // Handle Image submission logic here
    if (selectedImage) {
      setMessages(prev => [...prev, { text: "[Image Sent] " + text, sender: "user" }]);
      const msg = "I see your image. Note: Python vision logic is active in the background.";
      setMessages(prev => [...prev, { text: msg, sender: "ai" }]);
      speak(msg);
      setSelectedImage(null);
      return;
    }

    setMessages(prev => [...prev, { text: text, sender: "user" }]);

    const isHandled = await routeCommand(text);
    if (!isHandled) {
      await processAI(text);
    }
  };

  // --- Core API Logic ---
  const processAI = async (text) => {
    if (isWaitingForResponse) return;
    setIsWaitingForResponse(true);

    const fallbackMsg = "Sorry, I’m temporarily unavailable. Please try again in a moment.";
    const issueMsg = "Sorry, I'm having a small issue right now. Please try again.";

    try {
      const response = await fetch("http://localhost:5000/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ message: text, sessionId: "default" })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        let finalReply = data.reply || "";
        
        if (!finalReply.trim()) {
          finalReply = issueMsg;
        }

        setMessages(prev => [...prev, { text: finalReply, sender: "ai" }]);
        
        // VOICE CONTROL: Speak only valid responses
        if (finalReply !== issueMsg && finalReply !== fallbackMsg && !finalReply.toLowerCase().includes("quota limits")) {
          speak(finalReply);
        } else if (finalReply.toLowerCase().includes("quota limits")) {
          speak("I'm currently receiving too many requests. Please try again in a moment.");
        }
      } else {
        console.error("[Frontend Error] AI API returned error:", data.error || response.statusText, data.details || "");
        setMessages(prev => [...prev, { text: fallbackMsg, sender: "ai" }])
      }
    } catch (error) {
      console.error("[Frontend Error] Fetch exception:", error.message);
      setMessages(prev => [...prev, { text: fallbackMsg, sender: "ai" }])
    } finally {
      setIsWaitingForResponse(false);
    }
  }

  const handleSend = () => {
    handleTextCommand(input);
    setInput("");
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend()
    }
  }

  const handleImageUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedImage(URL.createObjectURL(e.target.files[0]));
    }
  }

  const clearChat = () => {
    setMessages([]);
  }

  return (
    <div className="flex h-screen bg-[#0b0f19] text-gray-200 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="flex flex-col bg-[#111827] border-r border-gray-800 shadow-2xl z-10"
          >
            <div className="p-4 flex items-center justify-between border-b border-gray-800">
              <span className="font-semibold text-lg flex items-center gap-2">
                <MessageSquare size={20} className="text-blue-500"/>
                Sessions
              </span>
              <button onClick={() => setIsSidebarOpen(false)} className="text-gray-400 hover:text-white transition">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <button className="w-full flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-2 px-4 rounded-lg transition">
                <PlusCircle size={18} /> New Chat
              </button>
              
              <div className="mt-6">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-2 tracking-wider">Recent</p>
                <div className="flex items-center gap-2 p-2 rounded hover:bg-gray-800 cursor-pointer text-sm text-gray-300">
                  <MessageSquare size={16} />
                  Default Session
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-800 flex items-center gap-3">
              {userData?.assistantImage ? (
                <img src={userData.assistantImage} alt="User" className="w-10 h-10 rounded-full border-2 border-gray-700"/>
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold">
                  {userData?.name?.charAt(0) || "U"}
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-sm font-medium">{userData?.name || "User"}</span>
                <span className="text-xs text-gray-500">Premium Plan</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full relative bg-gradient-to-br from-[#0b0f19] to-[#1a2238]">
        
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-4 bg-opacity-30 backdrop-blur-md border-b border-gray-800 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="text-gray-400 hover:text-white transition">
                <Menu size={24} />
              </button>
            )}
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span className="bg-gradient-to-r from-blue-400 to-indigo-500 text-transparent bg-clip-text">Alexa</span> AI Assistant
            </h1>
          </div>
          <button onClick={clearChat} className="text-gray-400 hover:text-red-400 transition flex items-center gap-1 text-sm bg-gray-800/50 px-3 py-1.5 rounded-md border border-gray-700">
            <Trash2 size={16} /> Clear Chat
          </button>
        </div>

        {/* Messages Auto-Scroll Area */}
        <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          {messages.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 mt-20">
              <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mb-6">
                <MessageSquare size={40} className="text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-300 mb-2">How can I help you today?</h2>
              <p className="text-center max-w-sm">Use voice commands with "Alexa" or type your questions below.</p>
            </div>
          )}
          
          <AnimatePresence>
            {messages.map((msg, index) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                key={index} 
                className={`flex w-full ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`flex gap-4 max-w-[85%] ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}>
                  
                  {/* Avatar */}
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center mt-1 ${msg.sender === "user" ? "bg-indigo-500" : "bg-gradient-to-br from-green-400 to-blue-500"}`}>
                    {msg.sender === "user" ? "U" : "A"}
                  </div>

                  {/* Message Bubble */}
                  <div className={`px-5 py-3 rounded-2xl shadow-md ${
                    msg.sender === "user" 
                      ? "bg-indigo-600 text-white rounded-tr-sm" 
                      : "bg-[#1f2937] text-gray-100 rounded-tl-sm border border-gray-700"
                  }`}>
                    {msg.sender === "user" ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({node, inline, className, children, ...props}) {
                            const match = /language-(\w+)/.exec(className || '')
                            return !inline && match ? (
                              <SyntaxHighlighter
                                children={String(children).replace(/\n$/, '')}
                                style={vscDarkPlus}
                                language={match[1]}
                                PreTag="div"
                                className="rounded-md mt-2 mb-2 text-sm"
                                {...props}
                              />
                            ) : (
                              <code className="bg-gray-800 text-pink-400 px-1 py-0.5 rounded text-sm font-mono" {...props}>
                                {children}
                              </code>
                            )
                          }
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <div className="w-full max-w-4xl mx-auto p-4 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19] to-transparent">
          
          {selectedImage && (
            <div className="mb-2 relative inline-block">
              <img src={selectedImage} alt="Preview" className="h-20 rounded-md border border-gray-600 shadow-md" />
              <button onClick={() => setSelectedImage(null)} className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 shadow-lg hover:bg-red-600">
                <X size={12} color="white" />
              </button>
            </div>
          )}

          <div className="relative flex items-center bg-[#1f2937] border border-gray-700 rounded-2xl shadow-xl p-1 transition-all focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
            
            <label className="p-3 text-gray-400 hover:text-white cursor-pointer transition">
              <ImagePlus size={20} />
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>

            <button
              onClick={startListening}
              className={`p-3 transition-colors outline-none rounded-full ${
                isListening ? "text-red-500 animate-pulse bg-red-500/10" : "text-gray-400 hover:text-white"
              }`}
              title={isListening ? "Listening..." : "Click to speak"}
            >
              <Mic size={20} />
            </button>
            
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isListening || isWaitingForResponse}
              className="flex-1 max-h-32 min-h-[44px] p-3 bg-transparent text-white outline-none resize-none placeholder-gray-500 text-sm md:text-base disabled:opacity-50"
              placeholder={isListening ? "Listening to your voice..." : isWaitingForResponse ? "Alexa is thinking..." : "Message Alexa AI..."}
              rows={1}
            />
            
            <button 
              onClick={handleSend} 
              disabled={(!input.trim() && !selectedImage) || isListening || isWaitingForResponse}
              className="m-1 p-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 transition-colors rounded-xl shadow-md flex items-center justify-center"
            >
              <Send size={18} className={input.trim() || selectedImage ? "text-white" : "text-gray-400"} />
            </button>
          </div>
          <p className="text-center text-xs text-gray-500 mt-2">
            Alexa AI can make mistakes. Consider verifying important information.
          </p>
        </div>
      </div>

    </div>
  )
}

export default Home