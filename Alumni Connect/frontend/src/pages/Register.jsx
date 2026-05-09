import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'alumni',
    branch: '',
    college: '',
    passingYear: '',
    rollNo: '',
    gender: '',
    currentProfession: '',
    skills: '',
    about: '',
    mentorshipAvailable: true,
    designation: '',
    joiningYear: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    const response = await fetch('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (response.ok) {
      setMessage('Registration complete! Please login.');
      setTimeout(() => navigate('/login'), 1200);
    } else {
      setMessage(data.message || 'Registration failed');
    }
  };

  const showProfileFields = form.role === 'student' || form.role === 'alumni';

  return (
    <div className="page-container">
      <div className="card auth-panel hero-section">
        <h1>Create your account</h1>
        <form onSubmit={handleSubmit}>
          <label htmlFor="name">Full Name</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} required />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange} required />
          <label className="inline-check" htmlFor="showPassword">
            <input
              id="showPassword"
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Show password
          </label>

          <label htmlFor="role">Role</label>
          <select id="role" name="role" value={form.role} onChange={handleChange}>
            <option value="student">Student</option>
            <option value="alumni">Alumni</option>
            <option value="teacher">Teacher</option>
            <option value="admin">Admin</option>
          </select>

          {showProfileFields && (
            <>
              <label htmlFor="college">College / Institution</label>
              <input id="college" name="college" value={form.college} onChange={handleChange} required />

              <label htmlFor="branch">Department</label>
              <select id="branch" name="branch" value={form.branch} onChange={handleChange} required>
                <option value="">Select department</option>
                <option value="CSE">CSE</option>
                <option value="CSM">CSM</option>
                <option value="IT">IT</option>
                <option value="ECE">ECE</option>
                <option value="EEE">EEE</option>
                <option value="MECH">MECH</option>
                <option value="CIVIL">CIVIL</option>
              </select>

              <label htmlFor="passingYear">Passing Year</label>
              <input id="passingYear" name="passingYear" value={form.passingYear} onChange={handleChange} required />

              <label htmlFor="rollNo">Roll No</label>
              <input id="rollNo" name="rollNo" value={form.rollNo} onChange={handleChange} required />

              <label htmlFor="gender">Gender</label>
              <select id="gender" name="gender" value={form.gender} onChange={handleChange} required>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>

              {form.role === 'alumni' && (
                <>
                  <label htmlFor="currentProfession">Current Profession</label>
                  <input id="currentProfession" name="currentProfession" value={form.currentProfession} onChange={handleChange} required />

                  <label htmlFor="skills">Skills / Expertise</label>
                  <input
                    id="skills"
                    name="skills"
                    value={form.skills}
                    onChange={handleChange}
                    placeholder="React, Node.js, Data Science"
                  />

                  <label htmlFor="about">About</label>
                  <textarea id="about" name="about" rows="4" value={form.about} onChange={handleChange} />

                  <label style={{ display: 'flex', alignItems: 'center', marginTop: 10 }} htmlFor="mentorshipAvailable">
                    <input
                      id="mentorshipAvailable"
                      name="mentorshipAvailable"
                      type="checkbox"
                      checked={form.mentorshipAvailable}
                      onChange={(e) => setForm({ ...form, mentorshipAvailable: e.target.checked })}
                      style={{ marginRight: 10 }}
                    />
                    Available for Mentorship
                  </label>
                </>
              )}
            </>
          )}

          {form.role === 'teacher' && (
            <>
              <label htmlFor="college">College / Institution</label>
              <input id="college" name="college" value={form.college} onChange={handleChange} required />

              <label htmlFor="designation">Designation</label>
              <input id="designation" name="designation" value={form.designation} onChange={handleChange} required />

              <label htmlFor="joiningYear">Joining Year</label>
              <input id="joiningYear" name="joiningYear" type="number" value={form.joiningYear} onChange={handleChange} required />
            </>
          )}

          {message && <p className="message-info" style={{ marginTop: 16 }}>{message}</p>}
          <button className="button" type="submit" style={{ marginTop: 24, width: '100%' }}>
            Register
          </button>
        </form>
        <p className="auth-footer-link">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
