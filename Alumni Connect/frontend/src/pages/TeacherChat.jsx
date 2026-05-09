import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function TeacherChat() {
  const navigate = useNavigate();
  const [alumni, setAlumni] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeChats, setActiveChats] = useState([]);
  const [showActive, setShowActive] = useState(false);
  const [message, setMessage] = useState('');

  const fetchAlumni = async () => {
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.append('query', query.trim());

      const response = await fetch(`http://localhost:5000/api/alumni?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      setAlumni(data.results || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveChats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/teacher/chats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      setActiveChats(data.chats || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchActiveChats();
  }, []);

  const handleSearch = () => {
    setHasSearched(true);
    setLoading(true);
    fetchAlumni();
  };

  const startChat = (alumniId, alumniName) => {
    navigate(`/chat?partnerId=${alumniId}&partnerName=${alumniName}&isTeacherChat=true`);
  };

  const openActiveChat = (alumniId, alumniName) => {
    navigate(`/chat?partnerId=${alumniId}&partnerName=${alumniName}&isTeacherChat=true`);
  };

  return (
    <div className="page-container">
      {showActive ? (
        <>
          <div className="card hero-section" style={{ marginBottom: 24 }}>
            <h1>Active Chats</h1>
            <p className="muted">Conversations with alumni</p>
            <button className="button" onClick={() => setShowActive(false)} style={{ marginTop: 16 }}>
              ← Back to Search
            </button>
          </div>
          {activeChats.length === 0 ? (
            <div className="card">
              <p className="muted">No active conversations yet. Start by searching for alumni.</p>
            </div>
          ) : (
            <div className="grid grid-2">
              {activeChats.map((chat) => (
                <div key={chat.userId} className="card">
                  <h3>{chat.userName}</h3>
                  <p className="muted">{chat.userProfession || 'N/A'}</p>
                  <p>Last message: {new Date(chat.lastMessageTime).toLocaleDateString()}</p>
                  <button
                    className="button"
                    onClick={() => openActiveChat(chat.userId, chat.userName)}
                    style={{ marginTop: 12 }}
                  >
                    Open Chat
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="card hero-section" style={{ marginBottom: 24 }}>
            <h1>Teacher Chat</h1>
            <p className="muted">Search alumni and start conversations.</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
              <input
                placeholder="Search by name, profession, department, or skills"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ flex: '1 1 360px', marginTop: 0 }}
              />
              <button className="button" onClick={handleSearch}>Search</button>
              <button className="button-outline" onClick={() => setShowActive(true)}>
                Active Chats {activeChats.length > 0 && `(${activeChats.length})`}
              </button>
            </div>
          </div>
          {message && <p className="message-info" style={{ marginBottom: 16 }}>{message}</p>}
          {loading ? (
            <div className="loading-spinner"></div>
          ) : hasSearched ? (
            <>
              {alumni.length === 0 ? (
                <div className="card">
                  <p className="muted">No alumni found matching your search.</p>
                </div>
              ) : (
                <div className="grid grid-3">
                  {alumni.map((alumnus) => (
                    <div key={alumnus.id} className="card">
                      <h3>{alumnus.name}</h3>
                      <p className="muted">{alumnus.currentProfession || alumnus.company || 'N/A'}</p>
                      <p>Branch: {alumnus.branch} | Year: {alumnus.passingYear}</p>
                      <p>Skills: {alumnus.skills?.join(', ') || 'N/A'}</p>
                      <button
                        className="button"
                        onClick={() => startChat(alumnus.id, alumnus.name)}
                        style={{ marginTop: 12 }}
                      >
                        Chat
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="card">
              <p className="muted">Search for alumni to start a conversation.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
