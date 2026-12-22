import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';
import { BRAND_ASSETS } from '../../data/allureData';
import { InstagramIcon, FacebookIcon } from '../common/SocialIcons';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#702044]/10 bg-[#FDF0F6] text-[#702044]">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-16 pb-12">
        {/* Main 4 columns */}
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
          {/* Col 1 & 2: Brand Lockup + Mission + Contact */}
          <div className="lg:col-span-2 space-y-6">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src={BRAND_ASSETS.monogram}
                alt="Allure"
                className="h-11 w-11 object-contain"
              />
              <img
                src={BRAND_ASSETS.wordmark}
                alt="ALLURE"
                className="h-[34px] object-contain"
              />
            </Link>

            <p className="font-body text-[14.5px] leading-relaxed text-[#702044]/75 max-w-[380px]">
              A curated house of skincare, colour and self-care rituals — authentic formulas,
              chosen with care, wrapped in plum.
            </p>

            <div className="space-y-2.5 font-body text-[13.5px] text-[#702044]/80">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#E86A9B] shrink-0" />
                <span>Iloilo City, Philippines</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#E86A9B] shrink-0" />
                <span>+63 917 000 0000</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#E86A9B] shrink-0" />
                <span>hello@allure.ph</span>
              </div>
            </div>

            {/* Social icon circles */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#702044]/20 bg-white/60 text-[#702044] transition-all hover:bg-[#702044] hover:text-[#FFF7FB]"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#702044]/20 bg-white/60 text-[#702044] transition-all hover:bg-[#702044] hover:text-[#FFF7FB]"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Col 3: Shop */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-[#702044] mb-4">
              Shop
            </h4>
            <ul className="space-y-2.5 font-body text-sm text-[#702044]/75">
              <li>
                <Link to="/shop" className="hover:text-[#E86A9B] transition-colors">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Skincare" className="hover:text-[#E86A9B] transition-colors">
                  Skincare
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Makeup" className="hover:text-[#E86A9B] transition-colors">
                  Makeup
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Bath%2C+Body+%26+Personal+Care&sub=Fragrance" className="hover:text-[#E86A9B] transition-colors">
                  Fragrance
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Bath%2C+Body+%26+Personal+Care" className="hover:text-[#E86A9B] transition-colors">
                  Body & Personal Care
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Customer Service */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-[#702044] mb-4">
              Customer Service
            </h4>
            <ul className="space-y-2.5 font-body text-sm text-[#702044]/75">
              <li>
                <Link to="/help" className="hover:text-[#E86A9B] transition-colors">
                  Help Center & FAQ
                </Link>
              </li>
              <li>
                <Link to="/help#contact" className="hover:text-[#E86A9B] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-[#E86A9B] transition-colors">
                  Track My Order
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="hover:text-[#E86A9B] transition-colors">
                  Shipping Information
                </Link>
              </li>
              <li>
                <Link to="/terms#payment" className="hover:text-[#E86A9B] transition-colors">
                  Payment Methods
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 5: Policies */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-[#702044] mb-4">
              Policies
            </h4>
            <ul className="space-y-2.5 font-body text-sm text-[#702044]/75">
              <li>
                <Link to="/returns" className="hover:text-[#E86A9B] transition-colors">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#E86A9B] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/terms#privacy" className="hover:text-[#E86A9B] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#E86A9B] transition-colors">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Gradient hairline */}
        <div className="mt-14 h-[1px] w-full bg-gradient-to-r from-transparent via-[#702044]/15 to-transparent" />

        {/* Bottom row: Copyright */}
        <div className="mt-8 flex items-center justify-center sm:justify-end">
          <p className="font-body text-xs text-[#702044]/60">
            © 2026 She's That Girl Co. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
