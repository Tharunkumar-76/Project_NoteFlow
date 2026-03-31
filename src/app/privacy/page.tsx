'use client';

import type { ComponentType, ReactNode } from 'react';
import Link from 'next/link';
import Navbar from '@/components/home/Navbar';
import {
  Shield,
  Database,
  Eye,
  Share2,
  Lock,
  UserCheck,
  Cookie,
  Baby,
  RefreshCw,
  Mail,
  ArrowLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';

const sections = [
  { id: 'information-collected', title: 'Information We Collect', icon: Database },
  { id: 'how-we-use', title: 'How We Use Your Information', icon: Eye },
  { id: 'data-sharing', title: 'Data Sharing & Third Parties', icon: Share2 },
  { id: 'data-security', title: 'Data Security', icon: Lock },
  { id: 'your-rights', title: 'Your Rights', icon: UserCheck },
  { id: 'cookies', title: 'Cookies & Tracking', icon: Cookie },
  { id: 'children', title: "Children's Privacy", icon: Baby },
  { id: 'changes', title: 'Changes to This Policy', icon: RefreshCw },
  { id: 'contact', title: 'Contact Us', icon: Mail },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col font-sans">
      <Navbar isLoggedIn={false} />

      {/* Hero Banner */}
      <section className="relative pt-32 pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-blue-100 rounded-full opacity-30 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-100 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-[var(--primary)] text-sm font-medium px-4 py-2 rounded-full mb-6 border border-blue-100">
            <Shield className="w-4 h-4" />
            Your Privacy Matters, We don't sell your data
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-[var(--fg)] tracking-tight mb-4">
            Privacy Policy
          </h1>
          <p className="text-lg text-zinc-500 max-w-2xl mx-auto mb-6">
            We are committed to protecting your personal information and your right to privacy. This policy explains how we collect, use, and safeguard your data on NoteFlow.
          </p>
          <div className="flex items-center justify-center gap-4 text-sm text-zinc-400">
            <span className="flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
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
                    className="flex items-center gap-2 text-sm text-zinc-500 hover:text-[var(--primary)] hover:bg-blue-50/50 px-3 py-2 rounded-lg transition-colors group"
                  >
                    <ChevronRight className="w-3 h-3 text-zinc-300 group-hover:text-[var(--primary)] transition-colors" />
                    {s.title}
                  </a>
                ))}
              </nav>

              <div className="mt-8 pt-6 border-t border-zinc-100">
                <Link
                  href="/"
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-[var(--primary)] transition-colors"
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
              <SectionBlock id="information-collected" icon={Database} title="Information We Collect">
                <p>When you use NoteFlow, we may collect the following types of information:</p>

                <h4>Account Information</h4>
                <ul>
                  <li><strong>Name and email address</strong> — provided during registration (Vel Tech university email required)</li>
                  <li><strong>Profile details</strong> — such as your department, year of study, and profile picture</li>
                  <li><strong>Authentication data</strong> — hashed passwords and session tokens</li>
                </ul>

                <h4>Content You Upload</h4>
                <ul>
                  <li><strong>Notes and documents</strong> — study materials, PDFs, and text content you share on the platform</li>
                  <li><strong>Comments and discussions</strong> — contributions to doubt-solving threads and knowledge hub posts</li>
                  <li><strong>Bookmarks and collections</strong> — your saved and organized content</li>
                </ul>

                <h4>Usage Data</h4>
                <ul>
                  <li><strong>Activity logs</strong> — pages visited, features used, and time spent on the platform</li>
                  <li><strong>Device information</strong> — browser type, operating system, and screen resolution</li>
                  <li><strong>Performance data</strong> — study streaks, revision progress, and planner activity</li>
                </ul>
              </SectionBlock>

              {/* Section 2 */}
              <SectionBlock id="how-we-use" icon={Eye} title="How We Use Your Information">
                <p>We use the information we collect to:</p>
                <ul>
                  <li><strong>Operate and maintain</strong> the NoteFlow platform, including user authentication, content delivery, and core features</li>
                  <li><strong>Personalize your experience</strong> — recommend relevant notes, subjects, and study materials based on your department and interests</li>
                  <li><strong>Generate analytics</strong> — provide you with study progress insights, streak tracking, and performance dashboards on your Analytics page</li>
                  <li><strong>Facilitate collaboration</strong> — enable the Knowledge Hub, doubt-solving, and community features</li>
                  <li><strong>Improve the platform</strong> — analyze usage patterns to enhance features, fix bugs, and optimize performance</li>
                  <li><strong>Send notifications</strong> — inform you about important updates, new features, or activity on your content (with your consent)</li>
                  <li><strong>Ensure safety</strong> — detect and prevent abuse, spam, or violations of our Terms of Service</li>
                </ul>
              </SectionBlock>

              {/* Section 3 */}
              <SectionBlock id="data-sharing" icon={Share2} title="Data Sharing & Third Parties">
                <p>We take your privacy seriously. Here is how we handle data sharing:</p>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 my-4">
                  <p className="text-emerald-800 font-medium mb-1">✅ We do NOT sell your personal data</p>
                  <p className="text-emerald-700 text-sm">Your information will never be sold to advertisers, data brokers, or any third party for commercial purposes.</p>
                </div>

                <h4>Limited Sharing</h4>
                <p>We may share your information only in these circumstances:</p>
                <ul>
                  <li><strong>With your consent</strong> — when you explicitly choose to share content publicly on the platform</li>
                  <li><strong>Service providers</strong> — trusted third-party services that help us operate NoteFlow (e.g., hosting providers, database services) under strict data protection agreements</li>
                  <li><strong>Legal requirements</strong> — if required by law, regulation, or legal process</li>
                  <li><strong>University administration</strong> — aggregated, anonymized usage statistics may be shared with Vel Tech University for academic improvement purposes (never individual data)</li>
                </ul>

                <h4>Public Content</h4>
                <p>Notes, ideas, and discussions you choose to share publicly on NoteFlow are visible to other registered users of the platform. You can control the visibility of your content through your profile and upload settings.</p>
              </SectionBlock>

              {/* Section 4 */}
              <SectionBlock id="data-security" icon={Lock} title="Data Security">
                <p>We implement industry-standard security measures to protect your data:</p>
                <ul>
                  <li><strong>Encryption</strong> — all data transmitted between your browser and our servers is encrypted using TLS/SSL protocols</li>
                  <li><strong>Password security</strong> — passwords are hashed using secure algorithms and never stored in plain text</li>
                  <li><strong>Access controls</strong> — strict role-based access controls limit who can view or modify user data</li>
                  <li><strong>Regular updates</strong> — we keep our systems and dependencies up to date with the latest security patches</li>
                  <li><strong>Secure infrastructure</strong> — our application is hosted on reputable cloud platforms with robust security certifications</li>
                </ul>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 my-4">
                  <p className="text-amber-800 font-medium mb-1">⚠️ Important Note</p>
                  <p className="text-amber-700 text-sm">While we strive to protect your data, no method of electronic transmission or storage is 100% secure. We encourage you to use strong, unique passwords and keep your login credentials confidential.</p>
                </div>
              </SectionBlock>

              {/* Section 5 */}
              <SectionBlock id="your-rights" icon={UserCheck} title="Your Rights">
                <p>As a NoteFlow user, you have the following rights regarding your personal data:</p>
                <ul>
                  <li><strong>Access</strong> — you can request a copy of the personal data we hold about you</li>
                  <li><strong>Correction</strong> — you can update or correct inaccurate information through your Profile page</li>
                  <li><strong>Deletion</strong> — you can request deletion of your account and associated personal data by contacting us</li>
                  <li><strong>Data portability</strong> — you can request your data in a machine-readable format</li>
                  <li><strong>Withdraw consent</strong> — you can withdraw consent for optional data processing at any time</li>
                  <li><strong>Objection</strong> — you can object to certain types of data processing</li>
                </ul>
                <p>To exercise any of these rights, please contact us using the information provided in the <a href="#contact" className="text-[var(--primary)] hover:underline">Contact</a> section below.</p>
              </SectionBlock>

              {/* Section 6 */}
              <SectionBlock id="cookies" icon={Cookie} title="Cookies & Tracking">
                <p>NoteFlow uses cookies and similar technologies for the following purposes:</p>

                <h4>Essential Cookies</h4>
                <ul>
                  <li><strong>Session management</strong> — keeping you logged in as you navigate the platform</li>
                  <li><strong>Security</strong> — protecting against cross-site request forgery and other threats</li>
                  <li><strong>Preferences</strong> — remembering your settings and display preferences</li>
                </ul>

                <h4>Analytics Cookies</h4>
                <ul>
                  <li><strong>Usage analytics</strong> — understanding how users interact with the platform to improve features and performance</li>
                  <li><strong>Performance monitoring</strong> — tracking page load times and identifying technical issues</li>
                </ul>

                <p>We do <strong>not</strong> use advertising or marketing cookies. NoteFlow does not serve ads or track you across other websites.</p>
              </SectionBlock>

              {/* Section 7 */}
              <SectionBlock id="children" icon={Baby} title="Children's Privacy">
                <p>NoteFlow is designed exclusively for <strong>Vel Tech University students and faculty</strong>. The platform is intended for users who are 18 years of age or older.</p>
                <p>We do not knowingly collect personal information from children under the age of 18. If we become aware that a user under 18 has provided personal data, we will take steps to promptly delete such information.</p>
                <p>If you believe a minor has registered on NoteFlow, please contact us immediately so we can take appropriate action.</p>
              </SectionBlock>

              {/* Section 8 */}
              <SectionBlock id="changes" icon={RefreshCw} title="Changes to This Policy">
                <p>We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make significant changes:</p>
                <ul>
                  <li>We will update the <strong>&quot;Last Updated&quot;</strong> date at the top of this page</li>
                  <li>We will notify registered users via an in-platform announcement or email for material changes</li>
                  <li>We will provide a summary of changes when possible</li>
                </ul>
                <p>We encourage you to review this Privacy Policy periodically. Your continued use of NoteFlow after any changes constitutes acceptance of the updated policy.</p>
              </SectionBlock>

              {/* Section 9 */}
              <SectionBlock id="contact" icon={Mail} title="Contact Us">
                <p>If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please reach out to us:</p>

                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 my-4 space-y-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Developer & Maintainer</span>
                    <p className="font-semibold text-[var(--fg)] mt-1">Tharun Kumar Kode</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Email</span>
                    <p className="mt-1">
                      <a href="mailto:tharunkode12@gmail.com" className="text-[var(--primary)] hover:underline">tharunkode12@gmail.com</a>
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Institution</span>
                    <p className="text-[var(--fg)] mt-1">Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Project</span>
                    <p className="text-[var(--fg)] mt-1">NoteFlow — Academic Knowledge Platform (v1.2)</p>
                  </div>
                </div>

                <p className="text-sm text-zinc-500">We aim to respond to all privacy-related inquiries within 7 business days.</p>
              </SectionBlock>

            </div>

            {/* Mobile Back Link */}
            <div className="mt-12 pt-8 border-t border-zinc-100 lg:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-[var(--primary)] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
            </div>
          </main>
        </div>
      </section>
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
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-[var(--primary)]" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--fg)] tracking-tight">{title}</h2>
      </div>
      <div className="pl-0 sm:pl-[52px] space-y-3 text-zinc-600 leading-relaxed [&_h4]:font-semibold [&_h4]:text-[var(--fg)] [&_h4]:mt-5 [&_h4]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:text-sm [&_li]:leading-relaxed [&_p]:text-sm [&_p]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}
