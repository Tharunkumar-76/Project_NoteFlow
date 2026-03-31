'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const faqs = [
  {
    question: "Is NoteFlow officially affiliated with Vel Tech?",
    answer: "NoteFlow is an ecosystem built specifically for Vel Tech students to collaborate and share resources. While it is tailored for the university curriculum, it is built by the community.",
  },
  {
    question: "How can I contribute my own notes?",
    answer: "Once you log in, you can easily upload your documents (PDF, Word, etc.) to the Knowledge Hub. They will be categorized by subject and semester for other students to access and review.",
  },
  {
    question: "Are the notes verified?",
    answer: "Notes uploaded by students can be upvoted and reviewed by the community. Resources marked as 'Verified' have been reviewed by top contributors or faculty members for accuracy.",
  },
  {
    question: "What is the Smart Planner?",
    answer: "The Smart Planner automatically syncs with your academic calendar. It builds personalized revision schedules using spaced repetition to help you prepare for exams effectively.",
  },
];

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="w-full py-24 bg-white relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-zinc-900">Frequently Asked Questions</h2>
          <p className="text-zinc-500 mt-4 text-lg">Everything you need to know about getting started.</p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div 
                key={idx} 
                className={cn(
                  "border rounded-2xl overflow-hidden transition-all duration-300",
                  isOpen ? "border-(--primary) bg-blue-50/30 shadow-sm" : "border-zinc-200 bg-white hover:border-zinc-300"
                )}
              >
                <button
                  className="w-full flex items-center justify-between p-6 text-left"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                >
                  <span className="font-semibold text-zinc-900 text-lg">{faq.question}</span>
                  <ChevronDown className={cn("w-5 h-5 text-zinc-500 transition-transform duration-300", isOpen && "rotate-180 text-(--primary)")} />
                </button>
                <div 
                  className={cn(
                    "px-6 overflow-hidden transition-all duration-300",
                    isOpen ? "max-h-48 pb-6 opacity-100" : "max-h-0 opacity-0"
                  )}
                >
                  <p className="text-zinc-600 leading-relaxed">{faq.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
