import { useState, useEffect, useRef } from "react";
import socket from "./socket";
import "./App.css";

function App() {
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [mediaRecorder, setMediaRecorder] = useState(null);

  const fileInputRef = useRef();

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    return () => socket.off("receive_message");
  }, []);

  const joinChat = () => {
    if (username.trim() !== "") setJoined(true);
  };

  const sendMessage = () => {
    if (!message.trim()) return;

    socket.emit("send_message", {
      sender: username,
      text: message,
      type: "text",
    });

    setMessage("");
  };

  const sendImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      socket.emit("send_message", {
        sender: username,
        file: reader.result,
        type: "image",
      });
    };

    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const recorder = new MediaRecorder(stream);
    let chunks = [];

    recorder.ondataavailable = (e) => {
      chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "audio/webm" });

      const reader = new FileReader();
      reader.onload = () => {
        socket.emit("send_message", {
          sender: username,
          file: reader.result,
          type: "audio",
        });
      };

      reader.readAsDataURL(blob);
      chunks = [];
    };

    recorder.start();
    setMediaRecorder(recorder);
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setMediaRecorder(null);
    }
  };

  if (!joined) {
    return (
      <div className="join-container">
        <h2>ادخل اسمك</h2>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="اسمك..."
        />
        <button onClick={joinChat}>دخول</button>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="header">Chat - {username}</div>

      <div className="messages">
  {messages.map((msg, i) => {
    const isMine = msg.sender === username;

    return (
      <div
        key={i}
        style={{
          display: "flex",
          justifyContent: isMine ? "flex-end" : "flex-start",
          width: "100%",
          marginBottom: "10px",
        }}
      >
        <div
          style={{
            background: isMine ? "#dcf8c6" : "white",
            padding: "10px",
            borderRadius: "10px",
            maxWidth: "250px",
          }}
        >
          <div style={{ fontSize: "11px", opacity: 0.6 }}>
            {msg.sender}
          </div>

          {msg.type === "text" && <div>{msg.text}</div>}

          {msg.type === "image" && (
            <img
              src={msg.file}
              style={{ width: "150px", borderRadius: "8px" }}
            />
          )}

          {msg.type === "audio" && (
            <audio controls src={msg.file}></audio>
          )}
        </div>
      </div>
    );
  })}
</div>

      <div className="input-area">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب رسالة..."
        />

        <button onClick={sendMessage}>إرسال</button>

        <button onClick={() => fileInputRef.current.click()}>📷</button>
        <input
          type="file"
          hidden
          ref={fileInputRef}
          onChange={sendImage}
        />

        {!mediaRecorder ? (
          <button onClick={startRecording}>🎤</button>
        ) : (
          <button onClick={stopRecording}>⏹</button>
        )}
      </div>
    </div>
  );
}

export default App;