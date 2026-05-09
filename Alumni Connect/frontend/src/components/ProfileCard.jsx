export default function ProfileCard({ alumnus }) {
  return (
    <div className="card">
      <h3>{alumnus.name}</h3>
      <p className="muted">{alumnus.branch} • Class of {alumnus.year}</p>
      <p>{alumnus.company}</p>
      <div style={{ marginTop: 16 }}>
        {alumnus.skills.map((skill) => (
          <span key={skill} style={{ marginRight: 10, color: '#38bdf8' }}>
            #{skill}
          </span>
        ))}
      </div>
      <button className="button" style={{ marginTop: 18 }}>View Profile</button>
    </div>
  );
}
