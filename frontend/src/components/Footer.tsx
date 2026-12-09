import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="footer_part">
      <div className="footer_iner">
        <div className="container">
          <div className="row justify-content-between align-items-center">
            <div className="col-lg-8">
              <div className="footer_menu">
                <div className="footer_logo">
                  <Link to="/" className="flex items-center gap-2">
                    <img
                      src="/img/favicon.png"
                      alt="PillowWorld"
                      className="w-8 h-8 object-contain"
                    />
                    <span className="font-heading text-2xl font-bold tracking-tight text-[#4B3049]">
                      Pillow<span className="text-[#B08EAD]">World</span>
                    </span>
                  </Link>
                </div>
                <div className="footer_menu_item">
                  <Link to="/">Home</Link>
                  <Link to="/about">About</Link>
                  <Link to="/products">Products</Link>
                  <Link to="/cart">Cart</Link>
                  <Link to="/orders">Orders</Link>
                  <Link to="/contact">Contact</Link>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="social_icon flex lg:justify-end gap-2">
                <a href="#facebook" onClick={(e) => e.preventDefault()} aria-label="Facebook">
                  <i className="fab fa-facebook-f" />
                </a>
                <a href="#instagram" onClick={(e) => e.preventDefault()} aria-label="Instagram">
                  <i className="fab fa-instagram" />
                </a>
                <a href="#twitter" onClick={(e) => e.preventDefault()} aria-label="Twitter">
                  <i className="fab fa-twitter" />
                </a>
                <a href="#linkedin" onClick={(e) => e.preventDefault()} aria-label="LinkedIn">
                  <i className="fab fa-linkedin-in" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="copyright_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="copyright_text">
                <p className="flex items-center gap-1.5 flex-wrap">
                  <span>
                    Copyright &copy; {new Date().getFullYear()} PillowWorld. All rights reserved |
                    Crafted with
                  </span>
                  <Heart className="w-4 h-4 text-[#B08EAD] fill-[#B08EAD]" />
                  <span>for curated everyday living.</span>
                </p>
                <div className="copyright_link">
                  <Link to="/about">Terms &amp; Conditions</Link>
                  <Link to="/contact">Support &amp; FAQ</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
