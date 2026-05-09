export default function Teacher() {
  const cards = [
    {
      title: 'Events',
      text: 'Participate in sessions, webinars, and campus meetups with alumni.',
      tag: 'Engagement',
    },
    {
      title: 'Alumni Directory',
      text: 'View verified alumni profiles and identify experts for student guidance.',
      tag: 'Networking',
    },
    {
      title: 'Success Stories',
      text: 'Explore achievements and mentorship journeys to inspire students.',
      tag: 'Inspiration',
    },
    {
      title: 'Mentorship Insights',
      text: 'Track mentorship trends and discover areas where faculty can support.',
      tag: 'Guidance',
    },
  ];

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Teacher Portal</h1>
        <p className="muted">View events, alumni directory, and success stories for academic guidance.</p>
      </div>
      <div className="grid grid-2">
        {cards.map((card) => (
          <div key={card.title} className="card">
            <span className="pill">{card.tag}</span>
            <h3>{card.title}</h3>
            <p>{card.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
