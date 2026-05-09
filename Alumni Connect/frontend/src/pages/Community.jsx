import { useEffect, useState } from 'react';

const categoryOptions = ['Placement', 'Higher Studies', 'Startup', 'Government Job', 'Abroad'];

const initialStoryForm = {
  title: '',
  authorName: '',
  graduationYear: '',
  currentRoleCompany: '',
  profilePhoto: '',
  shortSummary: '',
  background: '',
  turningPoints: '',
  challenges: '',
  overcomingChallenges: '',
  internships: '',
  certifications: '',
  awards: '',
  projects: '',
  technicalSkills: '',
  softSkills: '',
  preparationStrategy: '',
  mistakesToAvoid: '',
  resourcesUsed: '',
  motivationalMessage: '',
  mediaImages: [],
  videoLink: '',
  categories: [],
  availableForMentorship: true,
  openToContact: true,
};

export default function Community() {
  const [tab, setTab] = useState('feed');
  const [leaderboard, setLeaderboard] = useState([]);
  const [stories, setStories] = useState([]);
  const [selectedStoryId, setSelectedStoryId] = useState(null);
  const [selectedStory, setSelectedStory] = useState(null);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [feed, setFeed] = useState([]);
  const [postType, setPostType] = useState('update');
  const [postContent, setPostContent] = useState('');
  const [showPostPanel, setShowPostPanel] = useState(false);
  const [communityMessage, setCommunityMessage] = useState('');
  const [feedStatus, setFeedStatus] = useState('');
  const [activeFeedPost, setActiveFeedPost] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [storyForm, setStoryForm] = useState(initialStoryForm);
  const [storyMessage, setStoryMessage] = useState('');
  const [storyComment, setStoryComment] = useState('');
  const role = localStorage.getItem('alumni_connect_user_role');
  const token = localStorage.getItem('alumni_connect_token');
  const isMentor = role === 'alumni';
  const currentUserName = localStorage.getItem('alumni_connect_user') || '';
  const currentUserId = parseInt(localStorage.getItem('alumni_connect_user_id') || '0', 10);

  const loadCommunity = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/community', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
      setStories(data.successStories || []);
      setFeed(data.feed || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadStoryDetail = async (storyId) => {
    if (!storyId) return;
    try {
      const response = await fetch(`http://localhost:5000/api/stories/${storyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) setSelectedStory(data.story);
    } catch (error) {
      console.error(error);
    }
  };

  const closeStoryModal = () => {
    setShowStoryModal(false);
    setSelectedStoryId(null);
    setSelectedStory(null);
  };

  useEffect(() => {
    loadCommunity();
  }, []);

  useEffect(() => {
    if (selectedStoryId) {
      loadStoryDetail(selectedStoryId);
      setShowStoryModal(true);
    }
  }, [selectedStoryId]);

  useEffect(() => {
    if (tab !== 'feed') {
      setShowPostPanel(false);
    }
  }, [tab]);

  const handlePost = async (event) => {
    event.preventDefault();
    setCommunityMessage('');
    setFeedStatus('');
    if (!postContent.trim()) {
      setCommunityMessage('Please write something to share.');
      return;
    }
    try {
      const response = await fetch('http://localhost:5000/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: postContent.trim(), type: postType }),
      });
      const data = await response.json();
      if (response.ok) {
        setCommunityMessage('Your update was shared successfully.');
        setPostContent('');
        setFeedStatus('Post shared to the community.');
        setShowPostPanel(false);
        loadCommunity();
      } else {
        setCommunityMessage(data.message || 'Failed to share update.');
        setFeedStatus('Failed to share update.');
      }
    } catch (error) {
      console.error(error);
      setCommunityMessage('Unable to publish post right now.');
      setFeedStatus('Unable to publish post right now.');
    }
  };

  const toggleFeedLike = async (postId) => {
    try {
      await fetch(`http://localhost:5000/api/community/posts/${postId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      loadCommunity();
    } catch (error) {
      console.error(error);
    }
  };

  const updateCommentInput = (postId, value) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: value }));
  };

  const submitFeedComment = async (postId) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    try {
      await fetch(`http://localhost:5000/api/community/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setActiveFeedPost(postId);
      loadCommunity();
    } catch (error) {
      console.error(error);
    }
  };

  const uploadSingleImage = (file, onDone) => {
    const reader = new FileReader();
    reader.onload = () => onDone(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    uploadSingleImage(file, (encoded) => setStoryForm((prev) => ({ ...prev, profilePhoto: encoded })));
  };

  const handleStoryImages = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            uploadSingleImage(file, resolve);
          })
      )
    ).then((images) => {
      setStoryForm((prev) => ({ ...prev, mediaImages: images }));
    });
  };

  const toggleCategory = (category) => {
    setStoryForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((item) => item !== category)
        : [...prev.categories, category],
    }));
  };

  const handleStorySubmit = async (event) => {
    event.preventDefault();
    setStoryMessage('');
    if (!storyForm.title || !storyForm.shortSummary || !storyForm.background || !storyForm.motivationalMessage) {
      setStoryMessage('Please complete all required fields.');
      return;
    }
    try {
      const response = await fetch('http://localhost:5000/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...storyForm,
          authorName: storyForm.authorName || currentUserName,
          technicalSkills: storyForm.technicalSkills.split(',').map((s) => s.trim()).filter(Boolean),
          softSkills: storyForm.softSkills.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setStoryMessage('Success story published.');
        setStoryForm({ ...initialStoryForm, authorName: currentUserName });
        loadCommunity();
        setSelectedStoryId(data.story.id);
        setTab('stories');
      } else {
        setStoryMessage(data.message || 'Failed to publish success story.');
      }
    } catch (error) {
      console.error(error);
      setStoryMessage('Unable to publish success story right now.');
    }
  };

  const likeStory = async () => {
    if (!selectedStory) return;
    await fetch(`http://localhost:5000/api/stories/${selectedStory.id}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadStoryDetail(selectedStory.id);
    loadCommunity();
  };

  const postStoryComment = async () => {
    if (!selectedStory || !storyComment.trim()) return;
    await fetch(`http://localhost:5000/api/stories/${selectedStory.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: storyComment }),
    });
    setStoryComment('');
    loadStoryDetail(selectedStory.id);
    loadCommunity();
  };

  const requestMentorshipForStory = async () => {
    if (!selectedStory || role !== 'student') return;
    const message = prompt('Enter mentorship request message');
    if (!message) return;
    await fetch('http://localhost:5000/api/alumni/mentorship', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mentorId: selectedStory.userId, studentId: currentUserId, message }),
    });
    alert('Mentorship request sent');
  };

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Community Hub</h1>
        <p className="muted">Connect, celebrate, and learn together with mentors and mentees across the alumni network.</p>
        <div className="tabs-row">
          <button className={tab === 'feed' ? 'button' : 'button-outline'} onClick={() => setTab('feed')}>Community Feed</button>
          <button className={tab === 'leaderboard' ? 'button' : 'button-outline'} onClick={() => setTab('leaderboard')}>Leader Board</button>
          <button className={tab === 'stories' ? 'button' : 'button-outline'} onClick={() => setTab('stories')}>Success Stories</button>
          {role === 'alumni' && <button className={tab === 'postStory' ? 'button' : 'button-outline'} onClick={() => setTab('postStory')}>Post Success Story</button>}
        </div>
      </div>

      {tab === 'feed' && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="split-row" style={{ alignItems: 'flex-end', gap: 16, marginBottom: 16 }}>
            <div>
              <h2>Community Feed</h2>
              <p className="muted">Everyone can now post updates and interact with shared community posts.</p>
            </div>
            {feedStatus && <div className="message-success" style={{ marginBottom: 0 }}>{feedStatus}</div>}
          </div>

          {feed.length === 0 ? (
            <p className="muted">No posts yet. Click the post button below to start the conversation.</p>
          ) : (
            feed.map((post) => {
              const isOpen = activeFeedPost === post.id;
              return (
                <div key={post.id} className="list-item" style={{ marginBottom: 18, padding: 22, borderRadius: 18, border: '1px solid var(--border)', boxShadow: '0 6px 24px rgba(0,0,0,0.06)' }}>
                  <div className="split-row" style={{ marginBottom: 12, gap: 12 }}>
                    <div>
                      <strong>{post.authorName || 'Community Member'}</strong>
                      <p className="muted" style={{ margin: '6px 0 0' }}>{new Date(post.createdAt).toLocaleString()}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="pill">{post.type || 'update'}</span>
                      <span className="pill" style={{ background: 'rgba(0, 123, 255, 0.08)', color: 'var(--primary)' }}>{post.authorRole || 'member'}</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>{post.title}</h3>
                    <p className="muted" style={{ margin: '0 0 12px' }}>Topic: {post.topic}</p>
                  </div>

                  <p style={{ margin: '0 0 16px', lineHeight: 1.75, whiteSpace: 'pre-line' }}>{post.content}</p>

                  {(post.type === 'event-update' || post.eventId) && (
                    <div style={{ marginBottom: 14 }}>
                      <div className="tabs-row" style={{ gap: 10, flexWrap: 'wrap' }}>
                        {post.eventDate && <span className="pill">Date: {post.eventDate}</span>}
                        {post.winners?.first && <span className="pill" style={{ background: 'rgba(34,197,94,0.12)', borderColor: 'rgba(34,197,94,0.25)' }}>1st: {post.winners.first}</span>}
                        {post.winners?.second && <span className="pill" style={{ background: 'rgba(59,130,246,0.12)', borderColor: 'rgba(59,130,246,0.25)' }}>2nd: {post.winners.second}</span>}
                        {post.winners?.third && <span className="pill" style={{ background: 'rgba(168,85,247,0.12)', borderColor: 'rgba(168,85,247,0.25)' }}>3rd: {post.winners.third}</span>}
                      </div>
                    </div>
                  )}

                  {Array.isArray(post.images) && post.images.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10, marginBottom: 16 }}>
                      {post.images.slice(0, 9).map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`event-img-${idx}`}
                          style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 14, border: '1px solid var(--border)' }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="split-row" style={{ gap: 12, flexWrap: 'wrap' }}>
                    <button type="button" className={post.likedByCurrentUser ? 'button' : 'button-outline'} onClick={() => toggleFeedLike(post.id)}>
                      {post.likedByCurrentUser ? 'Liked' : 'Like'} • {post.likesCount}
                    </button>
                    <button type="button" className="button-outline" onClick={() => setActiveFeedPost(isOpen ? null : post.id)}>
                      Comment • {post.commentsCount}
                    </button>
                    <span className="muted" style={{ marginLeft: 'auto' }}>{post.commentsCount} comments</span>
                  </div>

                  {isOpen && (
                    <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                      <div style={{ display: 'grid', gap: 12 }}>
                        {(post.comments || []).map((comment) => (
                          <div key={comment.id} style={{ padding: 14, borderRadius: 14, background: 'var(--surface-2)' }}>
                            <div className="split-row" style={{ marginBottom: 8 }}>
                              <strong>{comment.userName}</strong>
                              <span className="muted" style={{ fontSize: 12 }}>{new Date(comment.createdAt).toLocaleString()}</span>
                            </div>
                            <p style={{ margin: 0, lineHeight: 1.6 }}>{comment.text}</p>
                          </div>
                        ))}
                        <div style={{ display: 'grid', gap: 10 }}>
                          <textarea
                            rows="2"
                            value={commentInputs[post.id] || ''}
                            onChange={(e) => updateCommentInput(post.id, e.target.value)}
                            placeholder="Write a comment..."
                            style={{ width: '100%', borderRadius: 14, border: '1px solid var(--border)', padding: 12, resize: 'vertical' }}
                          />
                          <button type="button" className="button" onClick={() => submitFeedComment(post.id)}>Post Comment</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2>Leaderboard</h2>
          {leaderboard.map((mentor, index) => (
            <div key={mentor.name} className="list-item" style={{ marginTop: 10 }}>
              <div className="split-row">
                <div><strong>#{index + 1} {mentor.name}</strong></div>
                <div className="pill">{mentor.points} pts</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'stories' && (
        <div className="card">
          <h2>Success Stories</h2>
          {stories.length === 0 ? (
            <p className="muted">No stories yet.</p>
          ) : (
            <div className="list-stack" style={{ display: 'grid', gap: 20 }}>
              {stories.map((story) => (
                <div 
                  key={story.id} 
                  className="card story-preview-card" 
                  style={{ 
                    padding: 24, 
                    borderRadius: 20, 
                    border: '1px solid var(--border)', 
                    background: 'var(--surface-2)', 
                    boxShadow: '0 4px 20px rgba(0,0,0,0.03)', 
                    transition: 'all 0.3s ease', 
                    cursor: 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.08)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.03)'; }}
                >
                  <div className="split-row" style={{ alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                      {story.profilePhoto ? (
                        <img src={story.profilePhoto} alt={story.authorName} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(0,123,255,0.2)' }} />
                      ) : (
                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--accent)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
                          {story.authorName ? story.authorName.charAt(0) : 'A'}
                        </div>
                      )}
                      <div>
                        <h3 style={{ margin: '0 0 4px', fontSize: '1.25rem', color: 'var(--text-color)' }}>{story.title}</h3>
                        <p className="muted" style={{ margin: 0, fontSize: '0.95rem' }}>
                          <strong style={{ color: 'var(--text-color)' }}>{story.authorName}</strong> • {story.currentRoleCompany || 'Alumni'}
                        </p>
                      </div>
                    </div>
                    <span className="pill" style={{ background: 'var(--surface)', fontWeight: 600 }}>Class of {story.graduationYear || 'N/A'}</span>
                  </div>
                  
                  <p style={{ margin: 0, fontSize: '1.05rem', lineHeight: 1.6, color: 'var(--text-color)', opacity: 0.9 }}>
                    {story.shortSummary}
                  </p>
                  
                  <div className="split-row" style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <div className="tabs-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      {story.categories?.map((cat) => <span key={cat} className="pill" style={{ fontSize: '0.8rem', padding: '4px 10px' }}>{cat}</span>)}
                    </div>
                    <button 
                      type="button" 
                      className="button" 
                      style={{ padding: '8px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: 8 }}
                      onClick={() => setSelectedStoryId(story.id)}
                    >
                      Read Full Story
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showStoryModal && selectedStory && (
        <div className="overlay-panel" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <div className="card" style={{ width: 'min(1100px, 100%)', maxHeight: '92vh', overflowY: 'auto', overflowX: 'hidden', padding: 0, borderRadius: 24, position: 'relative', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)' }}>
            
            <div style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #2563eb 100%)', color: '#fff', padding: '40px 40px 60px', position: 'relative' }}>
              <button 
                className="button-outline" 
                type="button" 
                style={{ position: 'absolute', top: 24, left: 24, background: 'rgba(255,255,255,0.22)', color: '#fff', border: 'none', borderRadius: '14px', padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem', fontWeight: 700, cursor: 'pointer', transition: 'background 0.2s, transform 0.2s' }} 
                onClick={closeStoryModal}
                onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.35)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.22)'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                Back to Stories
              </button>
              <div className="split-row" style={{ alignItems: 'flex-start', gap: 24, marginTop: 40 }}>
                {selectedStory.profilePhoto ? (
                  <img src={selectedStory.profilePhoto} alt={selectedStory.authorName} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '4px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }} />
                ) : (
                  <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', fontWeight: 'bold' }}>
                    {selectedStory.authorName ? selectedStory.authorName.charAt(0) : 'A'}
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <h2 style={{ margin: '0 0 10px', fontSize: '2.5rem', lineHeight: 1.2, textShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>{selectedStory.title}</h2>
                  <p style={{ margin: 0, fontSize: '1.15rem', opacity: 0.9 }}>
                    <strong>{selectedStory.authorName}</strong> • {selectedStory.currentRoleCompany || 'Alumni network'}
                  </p>
                  <div className="tabs-row" style={{ marginTop: 16, gap: 10 }}>
                    <span className="pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none' }}>Class of {selectedStory.graduationYear || 'N/A'}</span>
                    {selectedStory.categories?.map((cat) => (
                      <span key={cat} className="pill" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>{cat}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '0 40px 40px', marginTop: -30 }}>
              <div className="grid grid-3" style={{ gap: 24, alignItems: 'start' }}>
                
                <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h3 style={{ borderBottom: '2px solid var(--border)', paddingBottom: 12, marginBottom: 16, color: 'var(--text-color)' }}>Overview</h3>
                    <p style={{ fontSize: '1.1rem', lineHeight: 1.7, margin: 0 }}>{selectedStory.shortSummary}</p>
                    {selectedStory.motivationalMessage && (
                      <div style={{ marginTop: 20, padding: 16, background: 'linear-gradient(to right, rgba(0,123,255,0.05), transparent)', borderLeft: '4px solid var(--primary)', borderRadius: '0 8px 8px 0', fontStyle: 'italic', color: 'var(--text-color)' }}>
                        "{selectedStory.motivationalMessage}"
                      </div>
                    )}
                  </div>

                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h3 style={{ borderBottom: '2px solid var(--border)', paddingBottom: 12, marginBottom: 16, color: 'var(--text-color)' }}>The Journey</h3>
                    <div style={{ display: 'grid', gap: 20 }}>
                      {selectedStory.journey?.background && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Background</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.journey.background}</p></div>
                      )}
                      {selectedStory.journey?.turningPoints && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Turning Points</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.journey.turningPoints}</p></div>
                      )}
                      {selectedStory.journey?.challenges && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Challenges Faced</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.journey.challenges}</p></div>
                      )}
                      {selectedStory.journey?.overcomingChallenges && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Overcoming Obstacles</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.journey.overcomingChallenges}</p></div>
                      )}
                    </div>
                  </div>

                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h3 style={{ borderBottom: '2px solid var(--border)', paddingBottom: 12, marginBottom: 16, color: 'var(--text-color)' }}>Advice & Strategy</h3>
                    <div style={{ display: 'grid', gap: 20 }}>
                      {selectedStory.advice?.preparationStrategy && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Preparation Strategy</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.advice.preparationStrategy}</p></div>
                      )}
                      {selectedStory.advice?.mistakesToAvoid && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Mistakes to Avoid</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.advice.mistakesToAvoid}</p></div>
                      )}
                      {selectedStory.advice?.resourcesUsed && (
                        <div><strong style={{ color: 'var(--primary)', marginBottom: 6, display: 'block' }}>Recommended Resources</strong><p style={{ margin: 0, lineHeight: 1.6 }}>{selectedStory.advice.resourcesUsed}</p></div>
                      )}
                    </div>
                  </div>

                  {selectedStory.media?.images?.length > 0 && (
                    <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                      <h3 style={{ borderBottom: '2px solid var(--border)', paddingBottom: 12, marginBottom: 16, color: 'var(--text-color)' }}>Gallery</h3>
                      <div className="tabs-row" style={{ gap: 12, flexWrap: 'wrap' }}>
                        {selectedStory.media.images.map((img, idx) => (
                          <img key={idx} src={img} alt={`media-${idx}`} style={{ width: 140, height: 100, objectFit: 'cover', borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', cursor: 'pointer', transition: 'transform 0.2s ease' }} onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'} />
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)', background: 'var(--surface-2)' }}>
                    <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                      <button className="button" type="button" style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 8 }} onClick={likeStory}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
                        {selectedStory.likes?.length || 0}
                      </button>
                      <button className="button-outline" type="button" style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 8 }} onClick={() => navigator.clipboard.writeText(window.location.href)}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
                      </button>
                    </div>
                    {role === 'student' && selectedStory.availableForMentorship && (
                      <button className="button" type="button" style={{ width: '100%', background: 'var(--accent)' }} onClick={requestMentorshipForStory}>
                        Request Mentorship
                      </button>
                    )}
                    <div style={{ marginTop: 16, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      <p style={{ margin: '0 0 8px', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Open to Contact:</span> <strong>{selectedStory.openToContact ? 'Yes' : 'No'}</strong>
                      </p>
                      <p style={{ margin: 0, display: 'flex', justifyContent: 'space-between' }}>
                        <span>Mentorship:</span> <strong>{selectedStory.availableForMentorship ? 'Available' : 'No'}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h4 style={{ margin: '0 0 16px' }}>Skills & Technologies</h4>
                    <div className="tabs-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      {(selectedStory.skills?.technicalSkills || []).map((skill) => <span key={`t-${skill}`} className="pill">{skill}</span>)}
                      {(selectedStory.skills?.softSkills || []).map((skill) => <span key={`s-${skill}`} className="pill" style={{ background: 'var(--surface-2)' }}>{skill}</span>)}
                    </div>
                  </div>

                  {(selectedStory.achievements?.internships || selectedStory.achievements?.certifications || selectedStory.achievements?.awards || selectedStory.achievements?.projects) && (
                    <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                      <h4 style={{ margin: '0 0 16px' }}>Achievements</h4>
                      <div style={{ display: 'grid', gap: 12 }}>
                        {selectedStory.achievements?.internships && <div><strong>Internships</strong><p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>{selectedStory.achievements.internships}</p></div>}
                        {selectedStory.achievements?.certifications && <div><strong>Certifications</strong><p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>{selectedStory.achievements.certifications}</p></div>}
                        {selectedStory.achievements?.awards && <div><strong>Awards</strong><p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>{selectedStory.achievements.awards}</p></div>}
                        {selectedStory.achievements?.projects && <div><strong>Projects</strong><p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>{selectedStory.achievements.projects}</p></div>}
                      </div>
                    </div>
                  )}

                  <div className="card" style={{ padding: 24, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h4 style={{ margin: '0 0 16px' }}>Comments</h4>
                    <div className="list-stack" style={{ marginBottom: 16 }}>
                      {(selectedStory.comments || []).length === 0 ? (
                        <p className="muted" style={{ fontSize: '0.9rem' }}>No comments yet. Be the first!</p>
                      ) : (
                        (selectedStory.comments || []).map((comment) => (
                          <div key={comment.id} style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 12 }}>
                            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>{comment.userName}</strong>
                            <p style={{ margin: 0, fontSize: '0.95rem' }}>{comment.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <div style={{ display: 'grid', gap: 10 }}>
                      <textarea rows="2" value={storyComment} onChange={(e) => setStoryComment(e.target.value)} placeholder="Add a comment..." style={{ width: '100%', borderRadius: 12, border: '1px solid var(--border)', padding: '10px 14px' }} />
                      <button className="button" type="button" onClick={postStoryComment}>Post</button>
                    </div>
                  </div>

                  <button 
                    className="button-outline" 
                    type="button" 
                    style={{ width: '100%', marginTop: 8, borderRadius: 14, padding: '12px 16px' }} 
                    onClick={closeStoryModal}
                  >
                    Back to Success Stories
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {showPostPanel && tab === 'feed' && (
        <div
          className="card"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: 'min(560px, calc(100vw - 48px))',
            minWidth: 420,
            maxWidth: 'calc(100vw - 48px)',
            minHeight: 420,
            zIndex: 1000,
            padding: 28,
            boxShadow: '0 18px 40px rgba(0,0,0,0.15)',
            borderRadius: 24,
            background: 'var(--surface)',
          }}
        >
          <div className="split-row" style={{ marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0 }}>Create Post</h3>
              <p className="muted" style={{ margin: '6px 0 0' }}>Share an update with the community.</p>
            </div>
            <button className="button-outline" type="button" onClick={() => setShowPostPanel(false)}>Close</button>
          </div>
          <form onSubmit={handlePost}>
            <label>Post Type</label>
            <select value={postType} onChange={(e) => setPostType(e.target.value)}>
              <option value="update">Update</option>
              <option value="tip">Tip</option>
              <option value="event">Event</option>
              <option value="question">Question</option>
            </select>
            <label>What do you want to share?</label>
            <textarea
              rows="4"
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="Write your update, tip, question or event announcement..."
              style={{ minHeight: 120 }}
            />
            {communityMessage && <p className="message-info">{communityMessage}</p>}
            <button className="button" type="submit" style={{ width: '100%', marginTop: 16 }}>Post Now</button>
          </form>
        </div>
      )}

      {tab === 'feed' && (
        <button
          className="button"
          type="button"
          onClick={() => setShowPostPanel(true)}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            borderRadius: '999px',
            padding: '14px 22px',
            boxShadow: '0 12px 24px rgba(0,0,0,0.16)',
            zIndex: 999,
          }}
        >
          Post
        </button>
      )}

      {tab === 'postStory' && role === 'alumni' && (
        <div className="card">
          <h2>Post Success Story</h2>
          <form onSubmit={handleStorySubmit} className="form-grid">
            <label>Title*<input value={storyForm.title} onChange={(e) => setStoryForm((p) => ({ ...p, title: e.target.value }))} required /></label>
            <label>Author Name<input value={storyForm.authorName || currentUserName} onChange={(e) => setStoryForm((p) => ({ ...p, authorName: e.target.value }))} /></label>
            <label>Graduation Year<input type="number" value={storyForm.graduationYear} onChange={(e) => setStoryForm((p) => ({ ...p, graduationYear: e.target.value }))} /></label>
            <label>Current Role & Company<input value={storyForm.currentRoleCompany} onChange={(e) => setStoryForm((p) => ({ ...p, currentRoleCompany: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Profile Photo<input type="file" accept="image/*" onChange={handleProfilePhoto} /></label>
            {storyForm.profilePhoto && <img src={storyForm.profilePhoto} alt="preview" style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 8 }} />}
            <label style={{ gridColumn: '1 / -1' }}>Short Summary*<textarea rows="2" value={storyForm.shortSummary} onChange={(e) => setStoryForm((p) => ({ ...p, shortSummary: e.target.value }))} required /></label>
            <label style={{ gridColumn: '1 / -1' }}>Background*<textarea rows="2" value={storyForm.background} onChange={(e) => setStoryForm((p) => ({ ...p, background: e.target.value }))} required /></label>
            <label style={{ gridColumn: '1 / -1' }}>Key Turning Points<textarea rows="2" value={storyForm.turningPoints} onChange={(e) => setStoryForm((p) => ({ ...p, turningPoints: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Challenges Faced<textarea rows="2" value={storyForm.challenges} onChange={(e) => setStoryForm((p) => ({ ...p, challenges: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>How You Overcame<textarea rows="2" value={storyForm.overcomingChallenges} onChange={(e) => setStoryForm((p) => ({ ...p, overcomingChallenges: e.target.value }))} /></label>
            <label>Internships<textarea rows="2" value={storyForm.internships} onChange={(e) => setStoryForm((p) => ({ ...p, internships: e.target.value }))} /></label>
            <label>Certifications<textarea rows="2" value={storyForm.certifications} onChange={(e) => setStoryForm((p) => ({ ...p, certifications: e.target.value }))} /></label>
            <label>Awards<textarea rows="2" value={storyForm.awards} onChange={(e) => setStoryForm((p) => ({ ...p, awards: e.target.value }))} /></label>
            <label>Projects<textarea rows="2" value={storyForm.projects} onChange={(e) => setStoryForm((p) => ({ ...p, projects: e.target.value }))} /></label>
            <label>Technical Skills (comma separated)<input value={storyForm.technicalSkills} onChange={(e) => setStoryForm((p) => ({ ...p, technicalSkills: e.target.value }))} /></label>
            <label>Soft Skills (comma separated)<input value={storyForm.softSkills} onChange={(e) => setStoryForm((p) => ({ ...p, softSkills: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Preparation Strategy<textarea rows="2" value={storyForm.preparationStrategy} onChange={(e) => setStoryForm((p) => ({ ...p, preparationStrategy: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Mistakes to Avoid<textarea rows="2" value={storyForm.mistakesToAvoid} onChange={(e) => setStoryForm((p) => ({ ...p, mistakesToAvoid: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Resources Used<textarea rows="2" value={storyForm.resourcesUsed} onChange={(e) => setStoryForm((p) => ({ ...p, resourcesUsed: e.target.value }))} /></label>
            <label style={{ gridColumn: '1 / -1' }}>Motivational Message*<textarea rows="2" value={storyForm.motivationalMessage} onChange={(e) => setStoryForm((p) => ({ ...p, motivationalMessage: e.target.value }))} required /></label>
            <label style={{ gridColumn: '1 / -1' }}>Upload Images<input type="file" accept="image/*" multiple onChange={handleStoryImages} /></label>
            <label>Video Link<input type="url" value={storyForm.videoLink} onChange={(e) => setStoryForm((p) => ({ ...p, videoLink: e.target.value }))} /></label>
            <div style={{ gridColumn: '1 / -1' }}>
              <p className="muted">Categories / Tags</p>
              <div className="tabs-row">
                {categoryOptions.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className={storyForm.categories.includes(category) ? 'button' : 'button-outline'}
                    onClick={() => toggleCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
            <label className="inline-check"><input type="checkbox" checked={storyForm.availableForMentorship} onChange={(e) => setStoryForm((p) => ({ ...p, availableForMentorship: e.target.checked }))} /> Available for Mentorship</label>
            <label className="inline-check"><input type="checkbox" checked={storyForm.openToContact} onChange={(e) => setStoryForm((p) => ({ ...p, openToContact: e.target.checked }))} /> Open to Contact</label>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className="button" type="submit">Publish Story</button>
              {storyMessage && <p className="message-info" style={{ marginTop: 10 }}>{storyMessage}</p>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
