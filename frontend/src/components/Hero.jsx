import React from 'react'

export default function Hero() {
  return (
    <section className="border-b border-white/10 bg-gradient-to-b from-gray-900 to-gray-950">
      <div className="container-narrow py-12 text-center">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
          Fast Video & Audio Downloader
        </h1>
        <p className="mt-3 text-gray-300">
          Paste a video link to fetch formats and download instantly. No ads. No tracking.
        </p>
      </div>
    </section>
  )
}