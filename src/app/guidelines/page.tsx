'use client';

import Link from 'next/link';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import {
  Heart,
  Users,
  BookOpen,
  MessageCircle,
  ThumbsUp,
  Flag,
  Sparkles,
  AlertOctagon,
  HandHeart,
  Lightbulb,
  Trophy,
  Mail,
  ArrowLeft,
  ChevronRight,
  ScrollText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

const sections = [
  { id: 'our-mission', title: 'Our Mission', icon: Heart },
  { id: 'be-respectful', title: 'Be Respectful', icon: HandHeart },
  { id: 'quality-content', title: 'Share Quality Content', icon: BookOpen },
  { id: 'constructive-discussions', title: 'Constructive Discussions', icon: MessageCircle },
  { id: 'academic-honesty', title: 'Academic Honesty', icon: Lightbulb },
  { id: 'collaboration', title: 'Collaboration & Helping Others', icon: Users },
  { id: 'prohibited-content', title: 'Prohibited Content', icon: AlertOctagon },
  { id: 'reporting', title: 'Reporting Violations', icon: Flag },
  { id: 'recognition', title: 'Recognition & Rewards', icon: Trophy },
  { id: 'enforcement', title: 'Enforcement', icon: Sparkles },
  { id: 'contact', title: 'Contact Us', icon: Mail },
];

export default function CommunityGuidelinesPage() {
  return (
    <div className="min-h-screen bg-(--bg) flex flex-col font-sans">
      <Navbar isLoggedIn={false} />

      {/* Hero Banner */}
      <section className="relative pt-32 pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/3 w-72 h-72 bg-emerald-100 rounded-full opacity-30 blur-3xl" />
          <div className="absolute bottom-0 right-1/3 w-96 h-96 bg-teal-100 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-600 text-sm font-medium px-4 py-2 rounded-full mb-6 border border-emerald-100">
            <Users className="w-4 h-4" />
            Building Together
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-(--fg) tracking-tight mb-4">
            Community Guidelines
          </h1>
          <p className="text-lg text-zinc-500 max-w-2xl mx-auto mb-6">
            NoteFlow thrives because of its community. These guidelines help us maintain a welcoming, productive, and respectful environment for every Vel Tech student.
          </p>
          <div className="flex items-center justify-center gap-4 text-sm text-zinc-400">
            <span className="flex items-center gap-1.5">
              <ScrollText className="w-4 h-4" />
              Last Updated: March 8, 2026
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-300" />
            <span>Effective Immediately</span>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex gap-12">
          {/* Table of Contents — Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-28">
              <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">On This Page</h3>
              <nav className="space-y-1">
                {sections.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="flex items-center gap-2 text-sm text-zinc-500 hover:text-emerald-600 hover:bg-emerald-50/50 px-3 py-2 rounded-lg transition-colors group"
                  >
                    <ChevronRight className="w-3 h-3 text-zinc-300 group-hover:text-emerald-600 transition-colors" />
                    {s.title}
                  </a>
                ))}
              </nav>

              <div className="mt-8 pt-6 border-t border-zinc-100">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-600 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Home
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            <div className="prose-container space-y-12">

              {/* Section 1 — Our Mission */}
              <SectionBlock id="our-mission" icon={Heart} title="Our Mission">
                <p>NoteFlow is more than just a note-sharing platform — it&apos;s a <strong>community-driven academic ecosystem</strong> built by Vel Tech students, for Vel Tech students.</p>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 my-4">
                  <p className="text-emerald-800 font-semibold mb-2">🌱 Our Core Values</p>
                  <ul className="text-emerald-700 text-sm space-y-2 list-none pl-0">
                    <li>🤝 <strong>Collaboration over competition</strong> — we grow by helping each other</li>
                    <li>📚 <strong>Knowledge sharing</strong> — everyone has something valuable to contribute</li>
                    <li>💡 <strong>Innovation</strong> — new ideas and creative approaches are celebrated</li>
                    <li>🎯 <strong>Academic excellence</strong> — we push each other to achieve more</li>
                    <li>❤️ <strong>Respect and inclusivity</strong> — every voice matters in our community</li>
                  </ul>
                </div>
              </SectionBlock>

              {/* Section 2 — Be Respectful */}
              <SectionBlock id="be-respectful" icon={HandHeart} title="Be Respectful">
                <p>Every member of NoteFlow deserves to feel safe and valued. We expect all users to:</p>
                <ul>
                  <li><strong>Treat everyone with dignity</strong> — regardless of department, year, background, gender, or academic level</li>
                  <li><strong>Use inclusive language</strong> — avoid slurs, offensive terms, or discriminatory language of any kind</li>
                  <li><strong>Respect differing opinions</strong> — academic discussions thrive when diverse perspectives are welcomed</li>
                  <li><strong>Give constructive feedback</strong> — when commenting on someone&apos;s notes or ideas, be kind and helpful, not dismissive</li>
                  <li><strong>No personal attacks</strong> — critique ideas, not individuals. Never target someone&apos;s character or identity</li>
                </ul>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 my-4">
                  <p className="text-blue-800 font-medium mb-1">💬 Remember</p>
                  <p className="text-blue-700 text-sm">Behind every username is a real Vel Tech student. Write your comments as if you were speaking to them face-to-face.</p>
                </div>
              </SectionBlock>

              {/* Section 3 — Quality Content */}
              <SectionBlock id="quality-content" icon={BookOpen} title="Share Quality Content">
                <p>NoteFlow&apos;s value comes from the quality of content shared by the community. Help keep the standard high:</p>

                <h4>✅ Do&apos;s</h4>
                <ul>
                  <li><strong>Upload clear, well-organized notes</strong> — legible handwriting or properly formatted digital notes</li>
                  <li><strong>Add proper titles and descriptions</strong> — help others find your content easily</li>
                  <li><strong>Tag subjects and topics accurately</strong> — use correct subject tags so notes appear in the right categories</li>
                  <li><strong>Include references and sources</strong> — cite textbooks, lecture materials, or online resources you referenced</li>
                  <li><strong>Use descriptive filenames</strong> — &quot;Unit3_DataStructures_LinkedLists.pdf&quot; is better than &quot;notes123.pdf&quot;</li>
                </ul>

                <h4>❌ Don&apos;ts</h4>
                <ul>
                  <li><strong>Don&apos;t upload blurry or unreadable photos</strong> — ensure your content is clear enough for others to study from</li>
                  <li><strong>Don&apos;t post duplicate content</strong> — check if similar notes already exist before uploading</li>
                  <li><strong>Don&apos;t upload irrelevant content</strong> — memes, personal photos, or non-academic material don&apos;t belong on NoteFlow</li>
                  <li><strong>Don&apos;t misrepresent content</strong> — the title and tags should accurately reflect the material</li>
                </ul>
              </SectionBlock>

              {/* Section 4 — Constructive Discussions */}
              <SectionBlock id="constructive-discussions" icon={MessageCircle} title="Constructive Discussions">
                <p>The Knowledge Hub and Doubt-Solving features are powerful tools for collaborative learning. Make them work for everyone:</p>
                <ul>
                  <li><strong>Ask clear questions</strong> — provide enough context so others can understand and help you effectively</li>
                  <li><strong>Share what you&apos;ve tried</strong> — when asking for help, show your attempt first. This helps others guide you better</li>
                  <li><strong>Be patient</strong> — not everyone is online at the same time. Give people time to respond</li>
                  <li><strong>Acknowledge helpful answers</strong> — upvote and thank users who help you. It encourages more participation</li>
                  <li><strong>Stay on topic</strong> — keep discussions focused on the academic subject at hand</li>
                  <li><strong>Don&apos;t spam</strong> — avoid posting the same question repeatedly or flooding discussions with irrelevant content</li>
                </ul>
              </SectionBlock>

              {/* Section 5 — Academic Honesty */}
              <SectionBlock id="academic-honesty" icon={Lightbulb} title="Academic Honesty">
                <p>NoteFlow supports learning — it should <strong>never be used to undermine academic integrity</strong>.</p>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 my-4">
                  <p className="text-amber-800 font-semibold mb-2">📋 Academic Honesty Rules</p>
                  <ul className="text-amber-700 text-sm space-y-1.5 list-disc pl-5">
                    <li><strong>Never share ongoing exam questions or answer keys</strong> — this is a serious violation</li>
                    <li><strong>Don&apos;t upload plagiarized content</strong> — only share your own original work or properly attributed materials</li>
                    <li><strong>Give credit where it&apos;s due</strong> — if your notes are based on a textbook, lecture, or another student&apos;s work, attribute it</li>
                    <li><strong>Don&apos;t request completed assignments</strong> — asking others to do your homework defeats the purpose of learning</li>
                    <li><strong>Use NoteFlow for studying, not cheating</strong> — the platform is a study aid, not a shortcut</li>
                  </ul>
                </div>

                <p>Violations may be reported to Vel Tech University&apos;s academic administration and can result in <strong>permanent account suspension</strong>.</p>
              </SectionBlock>

              {/* Section 6 — Collaboration */}
              <SectionBlock id="collaboration" icon={Users} title="Collaboration & Helping Others">
                <p>The best communities are those where members actively help each other grow. Here&apos;s how you can contribute:</p>
                <ul>
                  <li><strong>Answer doubts</strong> — if you know the answer, share it! Your knowledge can help a fellow student pass their exam</li>
                  <li><strong>Share study tips</strong> — what works for you might work for others too</li>
                  <li><strong>Contribute ideas to the Knowledge Hub</strong> — propose projects, study groups, or new learning approaches</li>
                  <li><strong>Upvote great content</strong> — help surface the best notes and most helpful answers</li>
                  <li><strong>Mentor juniors</strong> — if you&apos;re a senior student, your experience is invaluable for freshers</li>
                  <li><strong>Provide feedback</strong> — suggest improvements to notes or point out errors constructively</li>
                </ul>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 my-4">
                  <p className="text-emerald-700 text-sm">🌟 <strong>Pro tip:</strong> Active contributors who consistently help the community may be recognized through badges and highlights on the platform!</p>
                </div>
              </SectionBlock>

              {/* Section 7 — Prohibited Content */}
              <SectionBlock id="prohibited-content" icon={AlertOctagon} title="Prohibited Content">
                <p>The following types of content are <strong>strictly prohibited</strong> on NoteFlow and will be removed immediately:</p>

                <div className="bg-red-50 border border-red-200 rounded-xl p-4 my-4">
                  <p className="text-red-800 font-semibold mb-2">🚫 Zero Tolerance</p>
                  <ul className="text-red-700 text-sm space-y-1.5 list-disc pl-5">
                    <li><strong>Hate speech</strong> — content targeting individuals or groups based on race, religion, gender, caste, sexuality, disability, or nationality</li>
                    <li><strong>Harassment and bullying</strong> — repeated unwanted contact, threats, or intimidation</li>
                    <li><strong>Sexually explicit content</strong> — any pornographic or sexually suggestive material</li>
                    <li><strong>Violence and threats</strong> — content promoting or glorifying violence, self-harm, or harm to others</li>
                    <li><strong>Misinformation</strong> — deliberately false academic content designed to mislead other students</li>
                    <li><strong>Spam and advertisements</strong> — commercial promotions, MLM schemes, or unsolicited advertising</li>
                    <li><strong>Malware and malicious links</strong> — files or links designed to harm users&apos; devices or steal data</li>
                    <li><strong>Personal information of others</strong> — sharing someone&apos;s private details (doxxing) without consent</li>
                    <li><strong>Copyright-infringing material</strong> — pirated textbooks, copyrighted materials shared without permission</li>
                  </ul>
                </div>
              </SectionBlock>

              {/* Section 8 — Reporting */}
              <SectionBlock id="reporting" icon={Flag} title="Reporting Violations">
                <p>If you encounter content or behavior that violates these guidelines, please report it:</p>

                <h4>How to Report</h4>
                <ul>
                  <li><strong>Use the report button</strong> — when available on notes, comments, or posts, click the flag/report icon</li>
                  <li><strong>Email us directly</strong> — send details to <a href="mailto:tharunkode12@gmail.com" className="text-(--primary) hover:underline">tharunkode12@gmail.com</a> with &quot;Report&quot; in the subject line</li>
                  <li><strong>Provide context</strong> — include the content link, username, and a description of the violation</li>
                </ul>

                <h4>What Happens After You Report</h4>
                <ul>
                  <li>Reports are reviewed within <strong>48 hours</strong></li>
                  <li>The reported content may be temporarily hidden during review</li>
                  <li>You will not be identified to the reported user (reports are <strong>anonymous</strong>)</li>
                  <li>Appropriate action will be taken based on the severity of the violation</li>
                </ul>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 my-4">
                  <p className="text-blue-700 text-sm">🛡️ <strong>No retaliation:</strong> We have a strict no-retaliation policy. Users who report violations in good faith will never face penalties for doing so.</p>
                </div>
              </SectionBlock>

              {/* Section 9 — Recognition */}
              <SectionBlock id="recognition" icon={Trophy} title="Recognition & Rewards">
                <p>We believe in celebrating members who make NoteFlow a better place. Outstanding community members may be recognized through:</p>
                <ul>
                  <li><strong>Profile badges</strong> — special badges for top contributors, helpful answerers, and quality uploaders</li>
                  <li><strong>Leaderboard visibility</strong> — top contributors featured on the platform&apos;s activity feed</li>
                  <li><strong>Study streaks</strong> — maintain your study streak and see it reflected on your profile</li>
                  <li><strong>Community highlights</strong> — exceptional contributions may be featured or pinned for wider visibility</li>
                </ul>
                <p>The best way to earn recognition is simple: <strong>be helpful, share great content, and support your fellow students</strong>.</p>
              </SectionBlock>

              {/* Section 10 — Enforcement */}
              <SectionBlock id="enforcement" icon={Sparkles} title="Enforcement">
                <p>We take a graduated approach to enforcing community guidelines:</p>

                <div className="grid gap-3 my-4">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <p className="font-semibold text-yellow-800 mb-1">⚡ Level 1 — Warning</p>
                    <p className="text-yellow-700 text-sm">First-time minor violations receive a warning with an explanation of the guideline that was breached.</p>
                  </div>
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                    <p className="font-semibold text-orange-800 mb-1">🔒 Level 2 — Content Removal</p>
                    <p className="text-orange-700 text-sm">Repeated minor violations or moderate violations result in content removal and a formal notice.</p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <p className="font-semibold text-red-800 mb-1">⛔ Level 3 — Temporary Suspension</p>
                    <p className="text-red-700 text-sm">Continued violations or serious offenses may result in a temporary account suspension (7–30 days).</p>
                  </div>
                  <div className="bg-zinc-800 border border-zinc-700 rounded-xl p-4">
                    <p className="font-semibold text-white mb-1">🚫 Level 4 — Permanent Ban</p>
                    <p className="text-zinc-300 text-sm">Severe violations (hate speech, harassment, sharing exam content) result in permanent account termination and potential academic referral.</p>
                  </div>
                </div>

                <p>We always aim to educate before we enforce. Our goal is to build a positive community, not to punish users.</p>
              </SectionBlock>

              {/* Section 11 — Contact */}
              <SectionBlock id="contact" icon={Mail} title="Contact Us">
                <p>Have questions about these guidelines, or want to suggest improvements to our community standards? We&apos;d love to hear from you:</p>

                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 my-4 space-y-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Developer & Maintainer</span>
                    <p className="font-semibold text-(--fg) mt-1">Tharun Kumar Kode</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Email</span>
                    <p className="mt-1">
                      <a href="mailto:tharunkode12@gmail.com" className="text-(--primary) hover:underline">tharunkode12@gmail.com</a>
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Institution</span>
                    <p className="text-(--fg) mt-1">Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Project</span>
                    <p className="text-(--fg) mt-1">NoteFlow — Academic Knowledge Platform (v1.2)</p>
                  </div>
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-4">
                  <Link
                    href="/privacy"
                    className="flex-1 p-4 bg-blue-50 border border-blue-100 rounded-xl text-center hover:bg-blue-100/60 transition-colors"
                  >
                    <p className="text-sm text-blue-700 mb-1">Data Practices</p>
                    <p className="text-blue-600 font-medium">Privacy Policy →</p>
                  </Link>
                  <Link
                    href="/terms"
                    className="flex-1 p-4 bg-violet-50 border border-violet-100 rounded-xl text-center hover:bg-violet-100/60 transition-colors"
                  >
                    <p className="text-sm text-violet-700 mb-1">Legal Agreement</p>
                    <p className="text-violet-600 font-medium">Terms of Service →</p>
                  </Link>
                </div>
              </SectionBlock>

            </div>
          </main>
        </div>
      </section>

      <Footer />
    </div>
  );
}

/* ---- Reusable Section Block ---- */
function SectionBlock({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-emerald-600" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-(--fg) tracking-tight">{title}</h2>
      </div>
      <div className="pl-0 sm:pl-[52px] space-y-3 text-zinc-600 leading-relaxed [&_h4]:font-semibold [&_h4]:text-(--fg) [&_h4]:mt-5 [&_h4]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:text-sm [&_li]:leading-relaxed [&_p]:text-sm [&_p]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}
