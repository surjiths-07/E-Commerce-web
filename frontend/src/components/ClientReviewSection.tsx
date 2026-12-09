import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const REVIEWS = [
  {
    id: 1,
    image: '/img/client.png',
    quote:
      '"PillowWorld transformed how I shop for everyday essentials. Every item arrived carefully packaged and matched the craftsmanship promised."',
    author: 'Clara Bennett',
  },
  {
    id: 2,
    image: '/img/client_1.png',
    quote:
      '"Cash on Delivery checkout was effortless and transparent. Being able to track my order status in real time gave complete peace of mind."',
    author: 'Daniel Brooks',
  },
  {
    id: 3,
    image: '/img/client_2.png',
    quote:
      '"The curated catalog makes finding quality pieces effortless. Outstanding attention to detail from browsing to doorstep delivery."',
    author: 'Elena Morales',
  },
];

export const ClientReviewSection: React.FC = () => {
  const [index, setIndex] = useState(0);
  const current = REVIEWS[index];

  const prev = () => setIndex((i) => (i - 1 + REVIEWS.length) % REVIEWS.length);
  const next = () => setIndex((i) => (i + 1) % REVIEWS.length);

  return (
    <section className="client_review">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8 relative">
            <div className="single_client_review">
              <div className="client_img">
                <img src={current.image} alt={current.author} />
              </div>
              <p>{current.quote}</p>
              <h5>- {current.author}</h5>
            </div>

            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                type="button"
                onClick={prev}
                className="ss-carousel-btn bg-transparent border border-[#4B3049]/40 text-white hover:bg-[#4B3049] hover:border-[#4B3049]"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex gap-2">
                {REVIEWS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className={`h-2.5 rounded-full border-0 cursor-pointer transition-all ${
                      idx === index ? 'w-7 bg-white' : 'w-2.5 bg-white/40'
                    }`}
                    aria-label={`View review ${idx + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={next}
                className="ss-carousel-btn bg-transparent border border-[#4B3049]/40 text-white hover:bg-[#4B3049] hover:border-[#4B3049]"
                aria-label="Next testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
