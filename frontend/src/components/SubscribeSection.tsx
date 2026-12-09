import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';

export const SubscribeSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const { showToast } = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    showToast(`Subscribed ${email.trim()} to PillowWorld promotions & updates!`, 'success');
    setEmail('');
  };

  return (
    <section className="subscribe_part section_padding">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="subscribe_part_content">
              <h2>Get promotions &amp; updates!</h2>
              <p>
                Be the first to discover seasonal drops, curated collections, and exclusive
                PillowWorld member offers delivered straight to your inbox.
              </p>
              <form className="subscribe_form" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  placeholder="Enter your mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit" className="btn_1 cursor-pointer">
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
