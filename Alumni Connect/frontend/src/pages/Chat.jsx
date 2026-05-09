import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export default function Chat() {
  const [searchParams] = useSearchParams();
  const partnerId = searchParams.get('partnerId');
  const partnerName = searchParams.get('partnerName');
  const mentorshipId = searchParams.get('mentorshipId');
  const isTeacherChat = searchParams.get('isTeacherChat') === 'true';
  const userRole = localStorage.getItem('alumni_connect_user_role');
  const userId = parseInt(localStorage.getItem('alumni_connect_user_id'), 10);
  const [chat, setChat] = useState([]);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isAccepted, setIsAccepted] = useState(!isTeacherChat);

  const loadChat = async () => {
    if (!partnerId) return;
    try {
      const response = await fetch(`http://localhost:5000/api/messages?withUserId=${partnerId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      setChat(data.chat || []);
    } catch (error) {
      console.error(error);
    }
  };

  const checkMentorship = async () => {
    if (!mentorshipId) return;
    try {
      const response = await fetch('http://localhost:5000/api/alumni/mentorship', {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      const mentorship = data.mentorships.find(m => m.id === parseInt(mentorshipId, 10));
      setIsAccepted(mentorship?.status === 'accepted');
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (partnerId) {
      loadChat();
    }
    if (mentorshipId) {
      checkMentorship();
    }
  }, [partnerId, mentorshipId]);

  const sendChat = async () => {
    if (!draft.trim() || !partnerId) return;
    try {
      const response = await fetch('http://localhost:5000/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
        },
        body: JSON.stringify({ recipientId: parseInt(partnerId, 10), text: draft, isTeacherChat }),
      });
      const data = await response.json();
      if (response.ok) {
        setDraft('');
        loadChat();
      } else {
        setFeedback(data.message || 'Unable to send message.');
      }
    } catch (error) {
      console.error(error);
      setFeedback('Unable to send message.');
    }
  };

  if (!partnerId || !partnerName) {
    return (
      <div className="page-container">
        <div className="card" style={{ marginBottom: 24 }}>
          <h1>Chat</h1>
          <p className="muted">No active conversation selected. Please go back and select a chat.</p>
        </div>
      </div>
    );
  }

  if (!isTeacherChat && mentorshipId && !isAccepted) {
    return (
      <div className="page-container">
        <div className="card" style={{ marginBottom: 24 }}>
          <h1>Chat Unavailable</h1>
          <p className="muted">Chat is only available for accepted mentorship requests.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container chat-panel">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Chat with {partnerName}</h1>
        <p className="muted">{isTeacherChat ? 'Teacher Chat' : 'Mentorship Conversation'}</p>
        {mentorshipId && <span className="pill">Mentorship #{mentorshipId}</span>}
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>Conversation History</h3>
        <div className="chat-scroll">
        {chat.length === 0 && <p className="muted">No messages yet. Start the conversation.</p>}
        {chat.map((msg) => (
          <div key={msg.id} className={`chat-bubble ${msg.senderId === userId ? 'mine' : ''}`}>
            <div className="split-row" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
              <strong style={{ color: msg.senderId === userId ? 'var(--accent)' : 'var(--text)', fontSize: '0.98rem' }}>
                {msg.senderName}
              </strong>
              <small className="muted" style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                {new Date(msg.createdAt).toLocaleTimeString()}
              </small>
            </div>
            <p style={{ margin: 0, color: 'var(--text)', lineHeight: 1.6 }}>{msg.text}</p>
          </div>
        ))}
        </div>
      </div>

      <div className="card">
        <textarea
          rows="4"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type your message..."
          style={{ marginBottom: 8 }}
        />
        <button className="button" type="button" onClick={sendChat} style={{ marginTop: 16 }}>
          Send Message
        </button>
        {feedback && <p className="message-error" style={{ marginTop: 16 }}>{feedback}</p>}
      </div>
    </div>
  );
}
