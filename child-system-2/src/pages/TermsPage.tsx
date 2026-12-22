import React from 'react';

export const TermsPage: React.FC = () => {
  const sections = [
    { id: 'orders', title: '1. Orders & Authenticity' },
    { id: 'payment', title: '2. Pricing & Payment Methods' },
    { id: 'shipping', title: '3. Shipping & Fulfilment' },
    { id: 'returns', title: '4. Returns & Refunds' },
    { id: 'privacy', title: '5. Privacy Policy & Data' },
    { id: 'ip', title: '6. Intellectual Property' },
    { id: 'contact', title: '7. Contact & Jurisdiction' },
  ];

  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="border-b border-[#702044]/10 pb-8 max-w-3xl">
          <span className="label-caps text-[#E86A9B]">Legal & Transparency</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            Terms of Service & Privacy
          </h1>
          <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/75">
            Effective as of January 2026. She's That Girl Co. operating ALLURE by She's That Girl Co.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[240px_1fr]">
          {/* Sticky In-page Contents List on Desktop */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-2 font-body text-xs">
              <p className="font-heading font-semibold text-[#702044] mb-3 text-sm">
                Contents
              </p>
              {sections.map(s => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block py-1 text-[#702044]/65 hover:text-[#E86A9B] transition-colors"
                >
                  {s.title}
                </a>
              ))}
            </div>
          </aside>

          {/* 15px plum/70 prose in a max-72ch column */}
          <article className="max-w-[72ch] font-body text-[15px] leading-[1.8] text-[#702044]/75 space-y-12">
            <section id="orders" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                1. Orders & Authenticity
              </h2>
              <p>
                By placing an order through ALLURE by She's That Girl Co., you agree to purchase authentic, legally imported beauty and self-care formulations. All orders are subject to stock availability and server-side verification. An order confirmation email constitutes receipt of your request but does not signify binding acceptance until our warehouse team dispatches your items.
              </p>
            </section>

            <section id="payment" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                2. Pricing & Payment Methods
              </h2>
              <p>
                All prices are stated in Philippine pesos (₱) and inclusive of applicable Philippine sales taxes. We compute all subtotals, promotional coupon codes, and Allure Points deductions server-side. Payment channels include GCash, Maya, Cash on Delivery, credit/debit cards, and direct bank deposits. We do not store raw card numbers on our servers; transactions are encrypted via industry-standard payment gateways.
              </p>
            </section>

            <section id="shipping" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                3. Shipping & Fulfilment
              </h2>
              <p>
                We dispatch packages from our Manila hub Monday through Saturday. Standard delivery is complimentary for cart subtotals of ₱1,500 or greater. Courier delivery timelines are estimates provided by regional freight handlers. Risk of loss passes to the client upon recorded courier delivery.
              </p>
            </section>

            <section id="returns" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                4. Returns & Refunds
              </h2>
              <p>
                Under our 7-day client guarantee, qualifying products may be submitted for exchange or refund. Cosmetic items must remain unopened with original tamper seals intact. Damaged packages must be documented with photographic evidence upon receipt. Approved refunds are credited to the customer's original payment method.
              </p>
            </section>

            <section id="privacy" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                5. Privacy Policy & Data
              </h2>
              <p>
                We comply with the Republic Act No. 10173 (Philippine Data Privacy Act of 2012). Customer contact details, delivery addresses, and purchase histories are collected solely to fulfill orders, personalize product recommendations, and manage Allure Points balances. We never monetize or distribute client data to external third parties.
              </p>
            </section>

            <section id="ip" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                6. Intellectual Property
              </h2>
              <p>
                All graphics, brand artworks, photography, copy, and layout architectures featured on this website are the proprietary property of She's That Girl Co. or its brand licensors. Unauthorized reproduction, scraping, or commercial emulation is strictly prohibited.
              </p>
            </section>

            <section id="contact" className="scroll-mt-36">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-4">
                7. Contact & Jurisdiction
              </h2>
              <p>
                This agreement is governed by the laws of the Republic of the Philippines. For legal or customer service inquiries, contact our legal counsel or concierge team at hello@allure.ph or via physical correspondence at Iloilo City, Philippines.
              </p>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
};
