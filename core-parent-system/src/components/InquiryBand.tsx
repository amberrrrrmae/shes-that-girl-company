import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowRight } from 'lucide-react';

export const InquiryBand: React.FC = () => {
  return (
    <section className="bg-[#AF1718] text-[#FFF1EC] grain-light border-t border-[#8E1213]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl border border-[#FFDCE8]/25 bg-[#8E1213]/45 p-8 sm:p-10 text-center"
        >
          <div className="mx-auto max-w-3xl flex flex-col items-center space-y-4">
            <span className="font-subheading text-[11px] tracking-[0.24em] text-[#FFDCE8]">
              Direct inquiry
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-white leading-tight">
              Tell us what you are looking for.
              <br />
              We answer as people.
            </h2>
            <p className="text-sm sm:text-base text-[#FFF1EC]/85 max-w-2xl leading-relaxed">
              Send one note — a question about a piece, a request for a house, a thought we should hear — and a person from the company writes back.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-[#FFDCE8] px-6 py-2.5 text-xs font-subheading tracking-widest text-[#AF1718] font-semibold hover:bg-white transition shadow"
              >
                <span>Write to the house</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href="mailto:she'sthatgirlco.@gmail.com"
                className="inline-flex items-center gap-2 rounded-full border border-[#FFDCE8]/40 px-5 py-2.5 text-xs text-[#FFF1EC] hover:bg-[#FFDCE8]/15 transition"
              >
                <Mail className="w-3.5 h-3.5 text-[#FFDCE8]" />
                <span>she'sthatgirlco.@gmail.com</span>
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
