import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { API, USER_ID } from "../config";
import "./ChatBox.css";

function ChatBox({ trip }) {
  const [messages, setMessages] = useState([
    { sender: "ai", text: "Hi! Ask me anything about your trip ✈️" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Persistent user id from config (survives reloads)
  const userId = USER_ID;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Voice not supported in this browser. Try Chrome/Edge.");
      return;
    }
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.onresult = (e) => setInput(e.results[0][0].transcript);
    recognition.start();
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;

    setMessages((m) => [...m, { sender: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(API.chat(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, trip, user_id: userId }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { sender: "ai", text: data?.data || "⚠️ No response" }]);
    } catch (err) {
      console.error("CHAT ERROR:", err);
      setMessages((m) => [...m, { sender: "ai", text: "❌ Server error — is the backend running?" }]);
    } finally {
      setLoading(false);
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chatContainer">
      <div className="chatBox">
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.sender}`}>
            <div className="message-bubble">
              {msg.sender === "user" ? msg.text : <ReactMarkdown>{msg.text}</ReactMarkdown>}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message ai">
            <div className="message-bubble">
              <div className="typing"><span></span><span></span><span></span></div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="inputArea">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Ask about your trip..."
        />
        <button className="voice-btn" onClick={startVoice} title="Voice input">🎤</button>
        <button className="send-btn" onClick={sendMessage} disabled={loading || !input.trim()}>
          Send ➤
        </button>
      </div>
    </div>
  );
}

export default ChatBox;