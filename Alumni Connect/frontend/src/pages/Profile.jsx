import { useEffect, useState } from 'react';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:5000/api/profile/me', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load profile');
        setProfile(data.profile);
        setForm(data.profile || {});
      })
      .catch((error) => {
        console.error(error);
        setMessage(error.message || 'Unable to load profile.');
        setProfile({});
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-container"><div className="card">Loading profile...</div></div>;

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, profileImage: String(reader.result) }));
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const res = await fetch('http://localhost:5000/api/profile/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
      },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage('Profile updated successfully.');
      setProfile(data.profile);
      setForm(data.profile || {});
    } else {
      setMessage(data.message || 'Update failed');
    }
  };

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Profile</h1>
        <p className="muted">Update your personal and professional details here.</p>
      </div>
      <div className="card" style={{ maxWidth: 760 }}>
        <form onSubmit={saveProfile}>
          <label htmlFor="profileImage">Profile Image</label>
          <input id="profileImage" type="file" accept="image/*" onChange={handleImageUpload} />
          {form.profileImage && (
            <div style={{ marginTop: 12 }}>
              <img
                src={form.profileImage}
                alt="Profile preview"
                style={{ width: 110, height: 110, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)' }}
              />
            </div>
          )}

          <label htmlFor="name">Name</label>
          <input id="name" name="name" value={form.name || ''} onChange={handleChange} required />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={form.email || ''} onChange={handleChange} required />

          {profile.role === 'admin' && (
            <>
              <label htmlFor="age">Age</label>
              <input id="age" name="age" type="number" value={form.age || ''} onChange={handleChange} />

              <label htmlFor="gender">Gender</label>
              <select id="gender" name="gender" value={form.gender || ''} onChange={handleChange}>
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>

              <label htmlFor="joiningYear">Joining Year</label>
              <input id="joiningYear" name="joiningYear" type="number" value={form.joiningYear || ''} onChange={handleChange} />

              <label htmlFor="designation">Designation</label>
              <input id="designation" name="designation" value={form.designation || ''} onChange={handleChange} />
            </>
          )}

          {profile.role !== 'admin' && (
            <>
              <label htmlFor="college">College</label>
              <input id="college" name="college" value={form.college || ''} onChange={handleChange} />

              <label htmlFor="branch">Department</label>
              <input id="branch" name="branch" value={form.branch || ''} onChange={handleChange} />

              <label htmlFor="passingYear">Passing Year</label>
              <input id="passingYear" name="passingYear" type="number" value={form.passingYear || ''} onChange={handleChange} />

              <label htmlFor="gender">Gender</label>
              <select id="gender" name="gender" value={form.gender || ''} onChange={handleChange}>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>

              {profile.role === 'alumni' && (
                <>
                  <label htmlFor="company">Company</label>
                  <input id="company" name="company" value={form.company || ''} onChange={handleChange} />

                  <label htmlFor="skills">Skills</label>
                  <input
                    id="skills"
                    name="skills"
                    value={Array.isArray(form.skills) ? form.skills.join(', ') : form.skills || ''}
                    onChange={(e) => setForm({ ...form, skills: e.target.value.split(',').map((skill) => skill.trim()).filter(Boolean) })}
                  />

                  <label htmlFor="about">About</label>
                  <textarea id="about" name="about" rows="4" value={form.about || ''} onChange={handleChange} />
                </>
              )}

              {profile.role === 'alumni' && (
                <label style={{ display: 'flex', alignItems: 'center', marginTop: 10 }} htmlFor="mentorshipAvailable">
                  <input
                    id="mentorshipAvailable"
                    name="mentorshipAvailable"
                    type="checkbox"
                    checked={Boolean(form.mentorshipAvailable)}
                    onChange={(e) => setForm({ ...form, mentorshipAvailable: e.target.checked })}
                    style={{ marginRight: 10 }}
                  />
                  Available for Mentorship
                </label>
              )}
            </>
          )}

          {message && <p className="message-info" style={{ marginTop: 16 }}>{message}</p>}
          <button className="button" type="submit" style={{ marginTop: 24 }}>
            Save Profile
          </button>
        </form>
      </div>
    </div>
  );
}
