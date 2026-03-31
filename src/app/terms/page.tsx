'use client';

import Link from 'next/link';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import {
  Scale,
  CheckCircle2,
  UserCog,
  ShieldCheck,
  FileText,
  GraduationCap,
  Server,
  AlertTriangle,
  Ban,
  Gavel,
  RefreshCw,
  Mail,
  ArrowLeft,
  ChevronRight,
  ScrollText,
} from 'lucide-react';

const sections = [
  { id: 'acceptance', title: 'Acceptance of Terms', icon: CheckCircle2 },
  { id: 'account', title: 'Account Responsibilities', icon: UserCog },
  { id: 'acceptable-use', title: 'Acceptable Use', icon: ShieldCheck },
  { id: 'content-ip', title: 'Content & Intellectual Property', icon: FileText },
  { id: 'academic-integrity', title: 'Academic Integrity', icon: GraduationCap },
  { id: 'availability', title: 'Platform Availability', icon: Server },
  { id: 'liability', title: 'Limitation of Liability', icon: AlertTriangle },
  { id: 'termination', title: 'Termination', icon: Ban },
  { id: 'governing-law', title: 'Governing Law', icon: Gavel },
  { id: 'changes', title: 'Changes to Terms', icon: RefreshCw },
  { id: 'contact', title: 'Contact Us', icon: Mail },
];

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-(--bg) flex flex-col font-sans">
      <Navbar isLoggedIn={false} />

      {/* Hero Banner */}
      <section className="relative pt-32 pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-1/4 w-72 h-72 bg-violet-100 rounded-full opacity-30 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-blue-100 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-violet-50 text-violet-600 text-sm font-medium px-4 py-2 rounded-full mb-6 border border-violet-100">
            <Scale className="w-4 h-4" />
            Legal Agreement
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-(--fg) tracking-tight mb-4">
            Terms of Service
          </h1>
          <p className="text-lg text-zinc-500 max-w-2xl mx-auto mb-6">
            Please read these terms carefully before using NoteFlow. By accessing or using our platform, you agree to be bound by these terms and conditions.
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
                    className="flex items-center gap-2 text-sm text-zinc-500 hover:text-violet-600 hover:bg-violet-50/50 px-3 py-2 rounded-lg transition-colors group"
                  >
                    <ChevronRight className="w-3 h-3 text-zinc-300 group-hover:text-violet-600 transition-colors" />
                    {s.title}
                  </a>
                ))}
              </nav>

              <div className="mt-8 pt-6 border-t border-zinc-100">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-violet-600 transition-colors"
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

              {/* Section 1 */}
              <SectionBlock id="acceptance" icon={CheckCircle2} title="Acceptance of Terms" accent="violet">
                <p>By accessing or using NoteFlow (&quot;the Platform&quot;), you acknowledge that you have read, understood, and agree to be bound by these Terms of Service (&quot;Terms&quot;).</p>
                <p>These Terms constitute a legally binding agreement between you (&quot;User,&quot; &quot;you,&quot; or &quot;your&quot;) and the NoteFlow development team (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;).</p>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 my-4">
                  <p className="text-blue-800 font-medium mb-1">ℹ️ Key Point</p>
                  <p className="text-blue-700 text-sm">If you do not agree to these Terms, you must discontinue use of the Platform immediately. Continued use constitutes acceptance of all terms outlined herein.</p>
                </div>
              </SectionBlock>

              {/* Section 2 */}
              <SectionBlock id="account" icon={UserCog} title="Account Responsibilities" accent="violet">
                <p>To use NoteFlow, you must create an account. You agree to the following:</p>

                <h4>Eligibility</h4>
                <ul>
                  <li>You must be a <strong>current student or faculty member of Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology</strong></li>
                  <li>You must use a valid <strong>Vel Tech university email address</strong> for registration</li>
                  <li>You must be at least <strong>18 years of age</strong></li>
                </ul>

                <h4>Account Security</h4>
                <ul>
                  <li>You are responsible for maintaining the <strong>confidentiality of your login credentials</strong></li>
                  <li>You must <strong>notify us immediately</strong> if you suspect unauthorized access to your account</li>
                  <li>You are responsible for <strong>all activities</strong> that occur under your account</li>
                  <li>You must not share your account with others or create multiple accounts</li>
                </ul>

                <h4>Accurate Information</h4>
                <ul>
                  <li>You must provide <strong>accurate and complete information</strong> during registration</li>
                  <li>You must keep your profile information <strong>up to date</strong></li>
                </ul>
              </SectionBlock>

              {/* Section 3 */}
              <SectionBlock id="acceptable-use" icon={ShieldCheck} title="Acceptable Use" accent="violet">
                <p>You agree to use NoteFlow in a responsible and lawful manner. The following activities are strictly <strong>prohibited</strong>:</p>

                <div className="bg-red-50 border border-red-200 rounded-xl p-4 my-4">
                  <p className="text-red-800 font-semibold mb-2">🚫 Prohibited Activities</p>
                  <ul className="text-red-700 text-sm space-y-1.5 list-disc pl-5">
                    <li>Uploading malicious software, viruses, or harmful code</li>
                    <li>Harassing, bullying, or threatening other users</li>
                    <li>Posting offensive, obscene, or discriminatory content</li>
                    <li>Spamming or flooding the platform with irrelevant content</li>
                    <li>Attempting to gain unauthorized access to other accounts or systems</li>
                    <li>Using the platform for any commercial or advertising purpose</li>
                    <li>Scraping, data mining, or automated data collection without permission</li>
                    <li>Impersonating another person, student, or faculty member</li>
                    <li>Circumventing or attempting to bypass security features</li>
                  </ul>
                </div>

                <h4>Encouraged Behavior</h4>
                <ul>
                  <li><strong>Share quality academic content</strong> — notes, study guides, and educational materials</li>
                  <li><strong>Help fellow students</strong> — answer doubts, contribute to discussions constructively</li>
                  <li><strong>Respect intellectual property</strong> — give credit where due</li>
                  <li><strong>Report violations</strong> — help maintain a safe and productive community</li>
                </ul>
              </SectionBlock>

              {/* Section 4 */}
              <SectionBlock id="content-ip" icon={FileText} title="Content & Intellectual Property" accent="violet">
                <h4>Your Content</h4>
                <ul>
                  <li>You retain <strong>ownership</strong> of all original content you upload to NoteFlow (notes, documents, ideas, and comments)</li>
                  <li>By uploading content, you grant NoteFlow a <strong>non-exclusive, royalty-free, worldwide license</strong> to display, distribute, and make your content available to other registered users of the platform</li>
                  <li>You can <strong>delete your content</strong> at any time, which will revoke this license for the deleted content</li>
                </ul>

                <h4>Responsibility for Content</h4>
                <ul>
                  <li>You are solely responsible for ensuring your content does not <strong>infringe on third-party intellectual property rights</strong></li>
                  <li>You must have the <strong>right to share</strong> any content you upload</li>
                  <li>We reserve the right to <strong>remove content</strong> that violates these Terms or applicable laws</li>
                </ul>

                <h4>Platform Content</h4>
                <ul>
                  <li>NoteFlow's design, branding, logo, and interface are the intellectual property of the NoteFlow development team</li>
                  <li>You may not reproduce, modify, or distribute platform assets without written permission</li>
                </ul>
              </SectionBlock>

              {/* Section 5 */}
              <SectionBlock id="academic-integrity" icon={GraduationCap} title="Academic Integrity" accent="violet">
                <p>NoteFlow is built to support learning, not replace it. You agree to uphold the highest standards of academic integrity:</p>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 my-4">
                  <p className="text-amber-800 font-semibold mb-2">📚 Academic Honesty Guidelines</p>
                  <ul className="text-amber-700 text-sm space-y-1.5 list-disc pl-5">
                    <li><strong>No plagiarism</strong> — do not upload content that is copied from others without proper attribution</li>
                    <li><strong>No exam answers</strong> — sharing exact exam questions or answer keys from ongoing or recent examinations is strictly prohibited</li>
                    <li><strong>Proper attribution</strong> — always credit original authors when sharing derived or reference materials</li>
                    <li><strong>Original work</strong> — study notes should be your own work or properly attributed collaborative efforts</li>
                  </ul>
                </div>

                <p>Violations of academic integrity may result in <strong>immediate account suspension</strong> and may be reported to Vel Tech University's academic administration.</p>
              </SectionBlock>

              {/* Section 6 */}
              <SectionBlock id="availability" icon={Server} title="Platform Availability" accent="violet">
                <p>We strive to keep NoteFlow available and performant at all times, but we cannot guarantee uninterrupted service:</p>
                <ul>
                  <li><strong>No uptime guarantee</strong> — NoteFlow is provided on an &quot;as is&quot; and &quot;as available&quot; basis</li>
                  <li><strong>Maintenance windows</strong> — we may perform scheduled maintenance that temporarily affects availability</li>
                  <li><strong>Service changes</strong> — we reserve the right to modify, suspend, or discontinue any feature of the platform with reasonable notice</li>
                  <li><strong>Data backups</strong> — while we maintain regular backups, we recommend keeping copies of important documents outside the platform</li>
                </ul>
              </SectionBlock>

              {/* Section 7 */}
              <SectionBlock id="liability" icon={AlertTriangle} title="Limitation of Liability" accent="violet">
                <p>NoteFlow is an <strong>educational tool</strong> built as a university project. To the fullest extent permitted by law:</p>
                <ul>
                  <li>NoteFlow is provided <strong>&quot;as is&quot;</strong> without warranties of any kind, whether express, implied, or statutory</li>
                  <li>We do not warrant that the platform will be <strong>error-free, secure, or uninterrupted</strong></li>
                  <li>We are not liable for any <strong>indirect, incidental, special, or consequential damages</strong> arising from your use of the platform</li>
                  <li>We are not responsible for the <strong>accuracy or quality of user-uploaded content</strong> — all study materials should be verified against official course materials</li>
                  <li>Our total liability will not exceed the amount you have paid to use NoteFlow (which is <strong>zero</strong>, as the platform is free to use)</li>
                </ul>

                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 my-4">
                  <p className="text-zinc-700 text-sm">💡 <strong>Tip:</strong> Always cross-reference study notes found on NoteFlow with your official textbooks, lecture slides, and course materials provided by your professors.</p>
                </div>
              </SectionBlock>

              {/* Section 8 */}
              <SectionBlock id="termination" icon={Ban} title="Termination" accent="violet">
                <p>We reserve the right to suspend or terminate your account under the following circumstances:</p>
                <ul>
                  <li><strong>Violation of Terms</strong> — breach of any provision in these Terms of Service</li>
                  <li><strong>Academic dishonesty</strong> — uploading plagiarized content or exam materials</li>
                  <li><strong>Abusive behavior</strong> — harassment, hate speech, or threatening other users</li>
                  <li><strong>Spam or malicious activity</strong> — posting spam, malware, or engaging in harmful actions</li>
                  <li><strong>Inactivity</strong> — accounts inactive for more than 12 months may be flagged for deletion with prior notice</li>
                  <li><strong>Non-eligibility</strong> — if you are no longer affiliated with Vel Tech University</li>
                </ul>

                <h4>Upon Termination</h4>
                <ul>
                  <li>Your access to NoteFlow will be immediately revoked</li>
                  <li>Content you have shared publicly may remain on the platform (anonymized) unless you request full deletion</li>
                  <li>You may request a copy of your personal data before account deletion by contacting us</li>
                </ul>
              </SectionBlock>

              {/* Section 9 */}
              <SectionBlock id="governing-law" icon={Gavel} title="Governing Law" accent="violet">
                <p>These Terms shall be governed by and construed in accordance with the <strong>laws of India</strong>.</p>
                <p>Any disputes arising from these Terms or your use of NoteFlow shall be subject to the exclusive jurisdiction of the courts located in <strong>Chennai, Tamil Nadu, India</strong>.</p>
                <p>If any provision of these Terms is found to be <strong>unenforceable or invalid</strong>, that provision will be limited or eliminated to the minimum extent necessary, and the remaining provisions will continue in full force and effect.</p>
              </SectionBlock>

              {/* Section 10 */}
              <SectionBlock id="changes" icon={RefreshCw} title="Changes to Terms" accent="violet">
                <p>We reserve the right to modify these Terms of Service at any time. When changes are made:</p>
                <ul>
                  <li>The <strong>&quot;Last Updated&quot;</strong> date at the top of this page will be revised</li>
                  <li>Material changes will be communicated through <strong>in-platform notifications</strong></li>
                  <li>You will be asked to <strong>review and accept</strong> significant changes upon your next login</li>
                  <li>Continued use of NoteFlow after changes are posted constitutes your acceptance of the revised Terms</li>
                </ul>
              </SectionBlock>

              {/* Section 11 */}
              <SectionBlock id="contact" icon={Mail} title="Contact Us" accent="violet">
                <p>For questions, concerns, or feedback regarding these Terms of Service, please get in touch:</p>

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

                <p className="text-sm text-zinc-500">We aim to respond to all inquiries within 7 business days.</p>

                <div className="mt-8 p-6 bg-violet-50 border border-violet-100 rounded-xl text-center">
                  <p className="text-sm text-violet-700 mb-3">Also review our data handling practices</p>
                  <Link
                    href="/privacy"
                    className="inline-flex items-center gap-2 text-violet-600 font-medium hover:underline transition-colors"
                  >
                    Read our Privacy Policy →
                  </Link>
                </div>
              </SectionBlock>

            </div>

            {/* Mobile Back Link */}
            <div className="mt-12 pt-8 border-t border-zinc-100 lg:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-violet-600 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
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
  accent = 'violet',
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accent?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-violet-600" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-(--fg) tracking-tight">{title}</h2>
      </div>
      <div className="pl-0 sm:pl-[52px] space-y-3 text-zinc-600 leading-relaxed [&_h4]:font-semibold [&_h4]:text-(--fg) [&_h4]:mt-5 [&_h4]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:text-sm [&_li]:leading-relaxed [&_p]:text-sm [&_p]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}
