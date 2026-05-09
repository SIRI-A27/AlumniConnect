import React from 'react';
import './SuccessStoriesCarousel.css';

const stories = [
  {
    name: 'Aarav Mehta',
    company: 'Google',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg',
    message: 'Alumni Connect helped me land my dream job at Google by connecting me with the right mentors.',
    quote: 'Dream big, work hard, and stay humble.'
  },
  {
    name: 'Priya Sharma',
    company: 'Microsoft',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
    message: 'The mentorship program gave me the confidence to ace my interviews.',
    quote: 'Success is not the key to happiness. Happiness is the key to success.'
  },
  {
    name: 'Rahul Verma',
    company: 'Amazon',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
    message: 'I found lifelong friends and professional guidance through this platform.',
    quote: 'Opportunities don’t happen. You create them.'
  },
  {
    name: 'Sneha Patel',
    company: 'Apple',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg',
    message: 'Workshops and alumni talks inspired me to pursue my passion in tech.',
    quote: 'Stay hungry, stay foolish.'
  },
  {
    name: 'Vikram Singh',
    company: 'Tesla',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/b/bd/Tesla_Motors.svg',
    message: 'The community support was invaluable during my career transition.',
    quote: 'The best way to predict the future is to invent it.'
  }
];

export default function SuccessStoriesCarousel() {
  const [current, setCurrent] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % stories.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const story = stories[current];

  return (
    <div className="success-carousel-card">
      <div className="carousel-logo-wrap">
        <img src={story.logo} alt={story.company + ' logo'} className="carousel-logo" />
      </div>
      <div className="carousel-content">
        <h3 style={{ marginBottom: 4 }}>{story.name}</h3>
        <p className="muted" style={{ marginBottom: 8 }}>{story.company}</p>
        <blockquote className="carousel-quote">“{story.quote}”</blockquote>
        <p style={{ marginTop: 12 }}>{story.message}</p>
      </div>
      <div className="carousel-dots">
        {stories.map((_, idx) => (
          <span
            key={idx}
            className={idx === current ? 'carousel-dot active' : 'carousel-dot'}
            onClick={() => setCurrent(idx)}
          />
        ))}
      </div>
    </div>
  );
}
