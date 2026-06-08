import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import './App.css'

const UPLOAD_MSG = 'Upload File to Chat'

function App() {
  const [sessionId] = useState(() => crypto.randomUUID())
  const [hasFiles, setHasFiles] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: UPLOAD_MSG },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const fileInputRef = useRef(null)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleUpload(e) {
    const files = Array.from(e.target.files || [])
    if (!files.length || uploading) return

    const formData = new FormData()
    formData.append('session_id', sessionId)
    files.forEach((file) => formData.append('files', file))

    setUploading(true)
    try {
      const { data } = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setHasFiles(true)
      setUploadedFiles(data.files)
      setMessages([
        { role: 'assistant', text: UPLOAD_MSG },
        { role: 'assistant', text: `${data.message}\nFiles: ${data.files.join(', ')}` },
      ])
    } catch (err) {
      const errorText = err.response?.data?.detail || 'File upload failed.'
      setMessages((prev) => [...prev, { role: 'assistant', text: errorText }])
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSend(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    if (!hasFiles) {
      setMessages((prev) => [...prev, { role: 'assistant', text: UPLOAD_MSG }])
      return
    }

    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text }])
    setLoading(true)

    try {
      const { data } = await axios.post('/api/chat', {
        message: text,
        session_id: sessionId,
      })
      setMessages((prev) => [...prev, { role: 'assistant', text: data.response }])
    } catch (err) {
      const errorText =
        err.response?.data?.detail ||
        'Something went wrong. Check that the backend is running and GROQ_API_KEY is set.'
      setMessages((prev) => [...prev, { role: 'assistant', text: errorText }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-app">
      <header className="chat-header">
        <h1>NoteBook LLM</h1>
        <div className="upload-section">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.txt"
            onChange={handleUpload}
            disabled={uploading}
            className="file-input"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="upload-btn">
            {uploading ? 'Uploading...' : 'Upload Files'}
          </label>
          {uploadedFiles.length > 0 && (
            <p className="uploaded-list">Uploaded: {uploadedFiles.join(', ')}</p>
          )}
        </div>
      </header>

      <main className="chat-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role}`}>
            <span className="message-label">{msg.role === 'user' ? 'You' : 'AI'}</span>
            <p>{msg.text}</p>
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <span className="message-label">AI</span>
            <p className="typing">Thinking...</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <form className="chat-input" onSubmit={handleSend}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={hasFiles ? 'Ask about your uploaded files...' : UPLOAD_MSG}
          disabled={loading || !hasFiles}
        />
        <button type="submit" disabled={loading || !input.trim() || !hasFiles}>
          Send
        </button>
      </form>
    </div>
  )
}

export default App
