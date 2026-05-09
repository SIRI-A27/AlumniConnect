export default function FAQs() {
  const faqs = [
    { question: 'How do I register as alumni?', answer: 'Use the registration page and select Alumni as your role. Provide your college, branch, year, and career details.' },
    { question: 'How can students search alumni?', answer: 'Students can use the Alumni Directory to filter by branch, year, company, and skills.' },
    { question: 'How do mentorship requests work?', answer: 'Students send requests to alumni. Alumni can accept or reject them, and accepted pairs can chat.' },
    { question: 'Can alumni donate to the college?', answer: 'Yes. Alumni can donate using the Donations page and view their donation history.' },
    { question: 'What does the admin dashboard show?', answer: 'The admin dashboard shows users, events, donations, mentorships, and messaging activity.' },
  ];

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>FAQs</h1>
        <p className="muted">Frequently asked questions about the Alumni Management System.</p>
      </div>
      <div className="grid grid-2">
        {faqs.map((item) => (
          <div key={item.question} className="card">
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
