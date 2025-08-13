import React from 'react'
import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="w-full border-b border-white/10">
      <div className="container-narrow py-4 flex items-center justify-between">
        <Link to="/" className="text-xl font-semibold flex items-center gap-2">
          <svg className="h-5 w-5 text-brand-600" viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span>YT Downloader</span>
        </Link>
        <nav className="text-sm text-gray-300 flex gap-4">
          <Link className="hover:text-white" to="/">Home</Link>
          <Link className="hover:text-white" to="/youtube-to-audio">YouTube → Audio</Link>
          <Link className="hover:text-white" to="/audio-convert">Audio Convert</Link>
        </nav>
      </div>
    </header>
  )
}