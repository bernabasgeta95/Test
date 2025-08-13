import React from 'react'

export default function Footer() {
  const currentYear = new Date().getFullYear(); // Get the current year

  return (
    <footer className="mt-12 border-t border-white/10">
      <div className="container-narrow py-6 text-sm text-gray-400 flex justify-between">
	&copy; {currentYear} YT Downloader. Built for educational purposes.
      </div>
    </footer>
  )
}
