'use client';

import Link from 'next/link';
import { ExternalLink, Github, Linkedin, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-zinc-900 text-zinc-400 py-12 px-4 sm:px-6 lg:px-8 mt-12">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        
        <div className="md:col-span-1 space-y-4">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <span className="font-bold text-xl tracking-tighter text-white">
              NoteFlow
            </span>
            <span className="bg-zinc-800 text-xs px-2 py-0.5 rounded-full text-zinc-300">v1.2</span>
          </Link>
          <p className="text-sm">
            Empowering Vel Tech students with collaborative academic tools to learn smarter together.
          </p>
          <div className="flex items-center gap-4 pt-2">
            <a href="https://github.com/Tharunkumar-76" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="GitHub"><Github className="w-5 h-5"/></a>
            <a href="https://www.linkedin.com/in/tharun-kumar-kode-a37852366" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="LinkedIn"><Linkedin className="w-5 h-5"/></a>
            <a href="mailto:tharunkode12@gmail.com" className="hover:text-white transition-colors" aria-label="Email"><Mail className="w-5 h-5"/></a>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Platform</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/notes" className="hover:text-blue-400 transition-colors">Knowledge Hub</Link></li>
            <li><Link href="/planner" className="hover:text-blue-400 transition-colors">Smart Planner</Link></li>
            <li><Link href="/analytics" className="hover:text-blue-400 transition-colors">Analytics & Insights</Link></li>
            <li><Link href="#features" className="hover:text-blue-400 transition-colors">Features</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Resources</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="https://veltech.edu.in" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors inline-flex items-center gap-1">Vel Tech Website <ExternalLink className="w-3 h-3"/></a></li>
            <li><Link href="#faq" className="hover:text-blue-400 transition-colors">Help & FAQ</Link></li>
            <li><Link href="/guidelines" className="hover:text-blue-400 transition-colors">Community Guidelines</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Legal</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
          </ul>
        </div>

      </div>
      
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-zinc-800 text-sm flex flex-col md:flex-row justify-between items-center text-center md:text-left gap-4">
        <p>&copy; {new Date().getFullYear()} NoteFlow for Vel Tech. All rights reserved.</p>
        <p>Created by <a href="https://github.com/Tharunkumar-76" target="_blank" rel="noopener noreferrer" className="text-white hover:text-blue-400 transition-colors font-medium">Tharun Kumar Kode</a> · B.Tech AI-ML, Vel Tech University</p>
      </div>
    </footer>
  );
}
