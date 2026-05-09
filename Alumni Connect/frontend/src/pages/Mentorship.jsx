import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Mentorship() {
  const role = localStorage.getItem('alumni_connect_user_role');
  const userId = parseInt(localStorage.getItem('alumni_connect_user_id'), 10);
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [feedback, setFeedback] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [mentorships, setMentorships] = useState([]);
  const [availableMentors, setAvailableMentors] = useState([]);
  const [showRequests, setShowRequests] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedMentorForRequest, setSelectedMentorForRequest] = useState(null);
  const [showMyRequestsModal, setShowMyRequestsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  const loadMentorships = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/alumni/mentorship', {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      setMentorships(data.mentorships || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadAvailableMentors = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/alumni', {
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      const data = await response.json();
      setAvailableMentors(data.results.filter(alumni => alumni.mentorshipAvailable) || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadMentorships();
    if (role === 'student') {
      loadAvailableMentors();
    }
  }, []);

  const requestMentor = async () => {
    if (!selectedId || !message.trim()) {
      setFeedback('Select a mentor and write a message.');
      return;
    }
    const response = await fetch('http://localhost:5000/api/alumni/mentorship', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
      },
      body: JSON.stringify({ mentorId: selectedId, studentId: userId, message }),
    });
    const data = await response.json();
    if (response.ok) {
      setStatus('Request sent successfully.');
      setMessage('');
      setFeedback('');
      setShowRequestModal(false);
      setSelectedMentorForRequest(null);
      loadMentorships();
    } else {
      setFeedback(data.message || 'Unable to send request.');
    }
  };

  const cancelRequest = async (id) => {
    // Assuming cancel by deleting the request
    try {
      const response = await fetch(`http://localhost:5000/api/alumni/mentorship/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
      });
      if (response.ok) {
        setMentorships(prev => prev.filter(m => m.id !== id));
      } else {
        setFeedback('Unable to cancel request.');
      }
    } catch (error) {
      setFeedback('Unable to cancel request.');
    }
  };

  const handleResponse = async (id, statusChoice) => {
    try {
      const response = await fetch(`http://localhost:5000/api/alumni/mentorship/${id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
        },
        body: JSON.stringify({ status: statusChoice }),
      });
      const data = await response.json();
      if (response.ok) {
        setStatus(`Request ${statusChoice} successfully.`);
        setFeedback('');
        loadMentorships();
      } else {
        setFeedback(data.message || 'Unable to update request.');
      }
    } catch (error) {
      console.error(error);
      setFeedback('Unable to update request.');
    }
  };

  const activeMentorships = mentorships.filter((item) => item.status === 'accepted');
  const pendingMentorships = mentorships.filter((item) => item.status === 'pending');

  const filteredMentors = searchTerm.trim()
    ? availableMentors.filter((mentor) => {
        const normalized = searchTerm.toLowerCase();
        return (
          mentor.name.toLowerCase().includes(normalized) ||
          mentor.company.toLowerCase().includes(normalized) ||
          mentor.skills?.some((skill) => skill.toLowerCase().includes(normalized))
        );
      })
    : [];

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24, textAlign: 'center' }}>
        <h1>Mentorship Hub</h1>
        <p className="muted">
          {role === 'student'
            ? 'Mentorship and chat work together: once an alumni accepts a request, you can chat directly here.'
            : 'Manage requests and guide your mentees'
          }
        </p>
      </div>

      {role === 'student' && (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <h2>Find the right mentor</h2>
            <div style={{ position: 'relative', marginBottom: 16 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#666' }}>🔍</span>
              <input
                id="mentor-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search mentors by name, company, or skills"
                style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '20px', border: '1px solid #ccc' }}
              />
            </div>
            <button
              type="button"
              className="button"
              onClick={() => setShowMyRequestsModal(true)}
            >
              My Mentorship Requests
            </button>
          </div>

          <div className="grid grid-3">
            {searchTerm.trim() && filteredMentors.length > 0 && (
              filteredMentors.map((mentor) => (
                <div
                  key={mentor.id}
                  className="card"
                  style={{
                    transition: 'transform 0.2s, boxShadow 0.2s',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                    <div
                      style={{
                        width: 50,
                        height: 50,
                        borderRadius: '50%',
                        background: '#007bff',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px',
                        fontWeight: 'bold',
                        marginRight: 12
                      }}
                    >
                      {mentor.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontWeight: 'bold' }}>{mentor.name}</h3>
                      <p className="muted" style={{ margin: 0 }}>{mentor.company}</p>
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    {mentor.skills?.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        style={{
                          display: 'inline-block',
                          background: '#f0f0f0',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          marginRight: 8,
                          marginBottom: 4,
                          fontSize: '12px'
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <button
                    className="button"
                    onClick={() => {
                      setSelectedMentorForRequest(mentor);
                      setSelectedId(mentor.id);
                      setShowRequestModal(true);
                    }}
                  >
                    Request Mentorship
                  </button>
                </div>
              ))
            )}
            {searchTerm.trim() && filteredMentors.length === 0 && (
              <div className="card">
                <p className="muted">No mentors match that search. Try another keyword.</p>
              </div>
            )}
          </div>

          {showRequestModal && selectedMentorForRequest && (
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}
            >
              <div className="card" style={{ maxWidth: 500, width: '90%' }}>
                <h2>Request Mentorship from {selectedMentorForRequest.name}</h2>
                <p><strong>Company:</strong> {selectedMentorForRequest.company}</p>
                <p><strong>Skills:</strong> {selectedMentorForRequest.skills?.join(', ')}</p>
                <label htmlFor="request-message">Write a message to the mentor</label>
                <textarea
                  id="request-message"
                  rows="4"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ width: '100%', marginTop: 8 }}
                />
                <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                  <button className="button" onClick={requestMentor}>Send Request</button>
                  <button
                    className="button-outline"
                    onClick={() => {
                      setShowRequestModal(false);
                      setSelectedMentorForRequest(null);
                      setMessage('');
                      setFeedback('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
                {status && <p className="message-info" style={{ marginTop: 16 }}>{status}</p>}
                {feedback && <p className="message-error" style={{ marginTop: 16 }}>{feedback}</p>}
              </div>
            </div>
          )}

          {showMyRequestsModal && (
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}
            >
              <div className="card" style={{ maxWidth: 600, width: '90%', maxHeight: '80%', overflowY: 'auto' }}>
                <h2>My Mentorship Requests</h2>
                <div style={{ display: 'flex', marginBottom: 16, gap: 8 }}>
                  <button
                    className={activeTab === 'pending' ? 'button' : 'button-outline'}
                    onClick={() => setActiveTab('pending')}
                  >
                    Pending
                  </button>
                  <button
                    className={activeTab === 'accepted' ? 'button' : 'button-outline'}
                    onClick={() => setActiveTab('accepted')}
                  >
                    Accepted
                  </button>
                  <button
                    className={activeTab === 'rejected' ? 'button' : 'button-outline'}
                    onClick={() => setActiveTab('rejected')}
                  >
                    Rejected
                  </button>
                </div>
                {activeTab === 'pending' && (
                  <div>
                    {mentorships.filter((m) => m.status === 'pending').length === 0 ? (
                      <p className="muted">No pending requests.</p>
                    ) : (
                      mentorships
                        .filter((m) => m.status === 'pending')
                        .map((item) => (
                          <div key={item.id} className="list-item" style={{ marginBottom: 12 }}>
                            <strong>{item.mentorName}</strong>
                            <p>{item.message}</p>
                            <span
                              style={{
                                background: 'yellow',
                                color: 'black',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '12px'
                              }}
                            >
                              Pending
                            </span>
                            <button
                              className="button-outline"
                              style={{ marginLeft: 12 }}
                              onClick={() => cancelRequest(item.id)}
                            >
                              Cancel
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                )}
                {activeTab === 'accepted' && (
                  <div>
                    {mentorships.filter((m) => m.status === 'accepted').length === 0 ? (
                      <p className="muted">No accepted requests.</p>
                    ) : (
                      mentorships
                        .filter((m) => m.status === 'accepted')
                        .map((item) => (
                          <div key={item.id} className="list-item" style={{ marginBottom: 12 }}>
                            <strong>{item.mentorName}</strong>
                            <span
                              style={{
                                background: 'green',
                                color: 'white',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '12px'
                              }}
                            >
                              Accepted
                            </span>
                            <button
                              className="button"
                              style={{ marginLeft: 12 }}
                              onClick={() =>
                                navigate(
                                  `/chat?partnerId=${item.mentorId}&partnerName=${encodeURIComponent(
                                    item.mentorName
                                  )}&mentorshipId=${item.id}`
                                )
                              }
                            >
                              Start Chat
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                )}
                {activeTab === 'rejected' && (
                  <div>
                    {mentorships.filter((m) => m.status === 'rejected').length === 0 ? (
                      <p className="muted">No rejected requests.</p>
                    ) : (
                      mentorships
                        .filter((m) => m.status === 'rejected')
                        .map((item) => (
                          <div key={item.id} className="list-item" style={{ marginBottom: 12 }}>
                            <strong>{item.mentorName}</strong>
                            <span
                              style={{
                                background: 'red',
                                color: 'white',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '12px'
                              }}
                            >
                              Rejected
                            </span>
                          </div>
                        ))
                    )}
                  </div>
                )}
                <button
                  className="button-outline"
                  style={{ marginTop: 16 }}
                  onClick={() => setShowMyRequestsModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {role === 'alumni' && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>Incoming Requests</h2>
          {pendingMentorships.filter((item) => item.mentorId === userId).length === 0 ? (
            <p className="muted">No new requests right now.</p>
          ) : (
            <div className="grid grid-1">
              {pendingMentorships
                .filter((item) => item.mentorId === userId)
                .map((item) => (
                  <div
                    key={item.id}
                    className="card"
                    style={{
                      transition: 'transform 0.2s, boxShadow 0.2s',
                      cursor: 'default'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '';
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h3 style={{ margin: 0, fontWeight: 'bold' }}>{item.studentName}</h3>
                        <p className="muted" style={{ margin: '4px 0' }}>Student ID: {item.studentId}</p>
                        <p style={{ margin: '8px 0' }}>{item.message}</p>
                        <span
                          style={{
                            background: 'yellow',
                            color: 'black',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}
                        >
                          Pending
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="button"
                          style={{ background: 'green' }}
                          onClick={() => handleResponse(item.id, 'accepted')}
                        >
                          Accept
                        </button>
                        <button
                          className="button"
                          style={{ background: '#ef4444' }}
                          onClick={() => handleResponse(item.id, 'rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {role === 'alumni' && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>My Mentees</h2>
          {activeMentorships.filter((item) => item.mentorId === userId).length === 0 ? (
            <p className="muted">You have no active mentees yet.</p>
          ) : (
            <div className="grid grid-2">
              {activeMentorships
                .filter((item) => item.mentorId === userId)
                .map((item) => (
                  <div
                    key={item.id}
                    className="card"
                    style={{
                      transition: 'transform 0.2s, boxShadow 0.2s',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '';
                    }}
                  >
                    <h3>{item.studentName}</h3>
                    <p className="muted">Mentee since: {new Date(item.createdAt).toLocaleDateString()}</p>
                    <p style={{ fontSize: '14px', color: '#666' }}>Original request: {item.message}</p>
                    <button
                      className="button"
                      onClick={() => navigate(`/chat?partnerId=${item.studentId}&partnerName=${encodeURIComponent(item.studentName)}&mentorshipId=${item.id}`)}
                    >
                      Chat with Mentee
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <h2>Active Chats</h2>
        {activeMentorships.length === 0 ? (
          <p className="muted">No accepted mentorship connections yet. Once accepted, you can chat with your mentor/mentee.</p>
        ) : (
          <div style={{ marginBottom: 16 }} className="tabs-row">
            {activeMentorships.map((item) => {
              const partnerId = item.mentorId === userId ? item.studentId : item.mentorId;
              const partnerName = item.mentorId === userId ? item.studentName : item.mentorName;
              const buttonLabel = `Open Chat with ${partnerName}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="button"
                  onClick={() => navigate(`/chat?partnerId=${partnerId}&partnerName=${encodeURIComponent(partnerName)}&mentorshipId=${item.id}`)}
                >
                  {buttonLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
