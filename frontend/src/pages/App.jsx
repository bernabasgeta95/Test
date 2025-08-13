import React from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Hero from '../components/Hero.jsx'
import UrlForm from '../components/UrlForm.jsx'
import FormatsTable from '../components/FormatsTable.jsx'
import Footer from '../components/Footer.jsx'
import YoutubeToAudio from './YoutubeToAudio.jsx'
import AudioConvert from './AudioConvert.jsx'

export default function App() {
  const [videoInfo, setVideoInfo] = React.useState(null)
  const [formats, setFormats] = React.useState([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={
              <>
                <Hero />
                <section className="container-narrow py-6">
                  <div className="flex gap-3 text-sm text-gray-300">
                    <Link className="underline hover:text-white" to="/youtube-to-audio">YouTube → Audio</Link>
                    <Link className="underline hover:text-white" to="/audio-convert">Audio → Audio</Link>
                  </div>
                  <UrlForm
                    onStart={() => { setError(''); setLoading(true) }}
                    onError={(e) => { setError(e); setLoading(false) }}
                    onResult={({ info, formats }) => { setVideoInfo(info); setFormats(formats); setLoading(false) }}
                  />
                  {error && (
                    <div className="mt-4 rounded bg-red-900/40 border border-red-700 px-4 py-3 text-red-200">{error}</div>
                  )}
                  <FormatsTable videoInfo={videoInfo} formats={formats} loading={loading} />

                  <div className="mt-10 border-t border-white/10 pt-6 text-gray-300">
                    <h2 className="text-xl font-semibold text-white">What this app does</h2>
                    <p className="mt-2">This web app helps you fetch available formats for online videos and download them, merge video-only formats with the best audio automatically, and convert media to common audio formats (MP3, WAV, OGG, AAC, FLAC).</p>
                    <h3 className="mt-6 font-medium text-white">How to use</h3>
                    <ul className="mt-2 list-disc list-inside space-y-1">
                      <li>On this page, paste a video URL and click <span className="font-semibold">Fetch</span> to see available formats, then hit <span className="font-semibold">Download</span>. A progress bar will show status.</li>
                      <li>Use <Link to="/youtube-to-audio" className="underline">YouTube → Audio</Link> to convert a link directly into MP3/WAV/OGG/AAC/FLAC.</li>
                      <li>Use <Link to="/audio-convert" className="underline">Audio Convert</Link> to upload an audio or video file and convert it to your preferred audio format.</li>
                    </ul>
                    <p className="mt-2 text-sm text-gray-400">Note: Conversions run locally on the server using ffmpeg. Large files may take time depending on your machine.</p>
                  </div>
                </section>
              </>
            }/>
            <Route path="/youtube-to-audio" element={<YoutubeToAudio />} />
            <Route path="/audio-convert" element={<AudioConvert />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}