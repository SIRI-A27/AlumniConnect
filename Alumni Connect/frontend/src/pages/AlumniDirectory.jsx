import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export default function AlumniDirectory() {
  const role = localStorage.getItem('alumni_connect_user_role');
  if (role === 'student') {
    return <Navigate to="/dashboard" replace />;
  }
  const isStudent = role === 'student';
  const isAlumni = role === 'alumni';
  const requireSearchFirst = isStudent || isAlumni || role === 'admin';
  const [alumni, setAlumni] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(!requireSearchFirst);
  const [hasSearched, setHasSearched] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');

  useEffect(() => {
    if (!requireSearchFirst) {
      fetchAlumni();
    }
  }, []);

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

  const handleSearch = () => {
    setHasSearched(true);
    setLoading(true);
    fetchAlumni();
  };

  const sendMentorshipRequest = async (alumniId) => {
    const message = prompt('Enter your message:');
    if (!message) return;

    const studentId = parseInt(localStorage.getItem('alumni_connect_user_id'), 10);
    try {
      const response = await fetch('http://localhost:5000/api/alumni/mentorship', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
        },
        body: JSON.stringify({ mentorId: alumniId, studentId, message }),
      });
      const data = await response.json();
      if (response.ok) {
        setRequestMessage('Chat initiated successfully.');
      } else {
        setRequestMessage(data.message || 'Failed to start chat.');
      }
    } catch (error) {
      setRequestMessage('Failed to start chat.');
    }
  };

  const startDirectChat = (alumniId, alumniName) => {
    // Navigate to chat with teacher (direct chat without mentorship request)
    const { useNavigate } = require('react-router-dom');
    const navigate = useNavigate();
    navigate(`/chat?partnerId=${alumniId}&partnerName=${alumniName}&isTeacherChat=true`);
  };

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Alumni Directory</h1>
        <p className="muted">Search alumni by name, company, roll number, department, passout year, or skills.</p>
        <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
          <input
            placeholder="Type any keyword (name, company, roll no, branch, year, skill)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: '1 1 360px', marginTop: 0 }}
          />
          <button className="button" onClick={handleSearch}>Search</button>
        </div>
      </div>
      {requestMessage && <p className="message-info" style={{ marginBottom: 16 }}>{requestMessage}</p>}
      {loading ? (
        <div className="loading-spinner"></div>
      ) : requireSearchFirst && !hasSearched ? null : (
        <div className="grid grid-3">
          {alumni.map((alumnus) => (
            <div key={alumnus.id} className="card">
              <h3>{alumnus.name}</h3>
              <p className="muted">{alumnus.currentProfession || alumnus.company || 'N/A'}</p>
              <p>Roll No: {alumnus.rollNo || 'N/A'}</p>
              <p>Branch: {alumnus.branch} | Year: {alumnus.passingYear}</p>
              <p>Skills: {alumnus.skills?.join(', ') || 'N/A'}</p>
              <p>Mentorship Available: {alumnus.mentorshipAvailable ? 'Yes' : 'No'}</p>
              {alumnus.mentorshipAvailable && !isAlumni && (
                <button className="button" onClick={() => sendMentorshipRequest(alumnus.id)}>
                  Chat
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
