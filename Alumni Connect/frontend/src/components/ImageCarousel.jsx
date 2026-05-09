import { useState, useEffect } from 'react';

const images = [
  '/vce-1.jpeg',
  '/vce-2.jpeg',
  '/vce-3.jpeg',
  '/vce-4.jpeg'
];

export default function ImageCarousel({ className = '' }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', display: 'flex', padding: 0, aspectRatio: '4/3' }}>
      {images.map((src, index) => (
        <img
          key={src}
          src={src}
          alt={`Slide ${index + 1}`}
          style={{
            flex: '0 0 100%',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translateX(-${currentIndex * 100}%)`,
            transition: 'transform 0.8s ease-in-out'
          }}
        />
      ))}
    </div>
  );
}
