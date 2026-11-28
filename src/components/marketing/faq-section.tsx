'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Reveal } from './motion-primitives';

const FAQS = [
  {
    q: 'Is this the real IELTS exam?',
    a: 'No, and we say so plainly. TryAgain is an independent practice platform, not the official test. It is a portal built to recreate the exam experience, following the public IELTS format, timings and band scale, so you know exactly what to expect on test day.',
  },
  {
    q: 'Who scores the Writing and Speaking modules?',
    a: 'Our AI agents. In Writing, they check grammar, paraphrasing, vocabulary, coherence and how fully you answered the task. In Speaking, your answer is recorded, converted into text and then scored by the AI agents. No human marking is involved, so you never wait for a tutor. Listening and Reading are marked automatically.',
  },
  {
    q: 'How does the Speaking module work?',
    a: 'Speaking uses cue cards only. Each question gives you 1 minute to think and 2 minutes to speak, 3 minutes in total. Your voice is recorded, turned into text and scored. Afterwards you can replay your recording and read your transcript with feedback.',
  },
  {
    q: 'How long do I get access, and can I retake modules?',
    a: 'Both student plans include 1 year of full portal access to all the modules and all the questions. Practise every module again and again, as many times as you like, throughout the year and get hands-on experience of the exam format.',
  },
  {
    q: 'What is the difference between Practice Workbook and Live Sessions?',
    a: 'Practice Workbook (₹2,999) gives you 1 year of portal access, recorded video lessons and the practice workbook. Live Sessions (₹9,999) gives you everything in the workbook plan, plus live sessions, recordings of every session, session notes and a practice handbook, with the same 1 year of portal access.',
  },
  {
    q: 'Can I access the recordings and notes later?',
    a: 'Yes. The recordings and notes in your plan are available on the website throughout your year of access, so you can rewatch and revise whenever you like.',
  },
  {
    q: 'Do you cover Academic and General Training?',
    a: 'Yes, both. Listening and Speaking are the same for each. Reading and Writing have separate Academic and General Training tests, and you choose yours when you start.',
  },
  {
    q: 'Can our institute use it under our own name?',
    a: 'Yes. The Institute plan puts your logo and colours on the portal, adds your own domain if you want one, and gives you batches, assignments and progress reports. Choose "Let\'s talk" and we will set up a demo with a sample batch.',
  },
  {
    q: 'What do I need to use it?',
    a: 'A laptop or desktop with a modern browser, headphones for Listening and a microphone for Speaking. Reading and Writing also work on tablets.',
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-white py-24 sm:py-32" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Large Editorial Heading */}
          <Reveal className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <span
              className="block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              FAQ
            </span>
            <h2
              id="faq-heading"
              className="mt-4 text-[clamp(2.2rem,4.6vw,3.7rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              QUESTIONS?{' '}
              <span className="block text-[#E0002A]">LET&apos;S CLEAR THEM.</span>
            </h2>
            <p className="mt-5 max-w-[38ch] text-[1.05rem] leading-[1.68] text-[#51607A]">
              Everything you need to know about AI scoring, portal access, Academic and General Training, and
              white-label institute setups.
            </p>
          </Reveal>

          {/* Right: Oversized Numbered Accordion */}
          <div className="divide-y divide-[#E2E8F1] border-y border-[#E2E8F1] lg:col-span-7">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              const num = `0${idx + 1}`;
              return (
                <div
                  key={item.q}
                  className={`transition-colors duration-200 ${isOpen ? 'bg-[#F6F7FA]/80' : 'bg-white'}`}
                >
                  <button
                    type="button"
                    id={`faq-q-${idx}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${idx}`}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-5 px-4 py-6 text-left sm:px-6"
                  >
                    <div className="flex items-baseline gap-5">
                      <span
                        className={`text-[1.25rem] font-extrabold tabular-nums transition-colors ${
                          isOpen ? 'text-[#E0002A]' : 'text-[#0C2144]/25'
                        }`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {num}
                      </span>
                      <span
                        className={`text-[1.1rem] font-bold leading-snug tracking-[-0.02em] transition-colors ${
                          isOpen ? 'text-[#E0002A]' : 'text-[#0C2144]'
                        }`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {item.q}
                      </span>
                    </div>
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen ? 'bg-[#E0002A] text-white' : 'bg-[#F6F7FA] text-[#0C2144]'
                      }`}
                      aria-hidden
                    >
                      {isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}
                    </span>
                  </button>

                  <div
                    id={`faq-a-${idx}`}
                    role="region"
                    aria-labelledby={`faq-q-${idx}`}
                    className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[64ch] px-4 pb-6 pl-14 text-[15.5px] leading-[1.72] text-[#51607A] sm:px-6 sm:pl-[4.25rem]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
