import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { User, Lock, ArrowRight } from 'lucide-react'

import logoWhite from '../assets/logo-white.png'
import logoOrange from '../assets/logo-orange.png'
import illustration from '../assets/server-illustration.png'
import { isLoggedIn, login } from '../services/auth'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Sudah login? langsung ke dashboard
  if (isLoggedIn()) return <Navigate to="/" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Login gagal. Coba lagi.')
      setLoading(false)
    }
  }

  const inputClass =
    'w-full h-12 pl-12 pr-4 border-[1.5px] border-gray-600 rounded-lg text-[14.5px] text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#f39200] focus:ring-[3px] focus:ring-[#f39200]/15'

  return (
    <div className="flex flex-col lg:flex-row min-h-screen w-full bg-white overflow-x-hidden">

      {/* ===== Kiri: latar oranye miring ===== */}
      <section
        className="relative w-full lg:w-[56%] bg-linear-to-br from-[#f39c00] to-[#ea8c00]
                   max-lg:[clip-path:polygon(0_0,100%_0,100%_90%,0_100%)]
                   lg:[clip-path:polygon(0_0,100%_0,56%_100%,0_100%)]
                   px-6 pt-9 pb-16 lg:px-[70px] lg:py-[45px] flex flex-col z-10
                   max-lg:items-center max-lg:text-center"
      >
        <div className="max-w-[340px]">
          <div className="flex items-center gap-3.5 mb-4 max-lg:justify-center">
            <img src={logoWhite} alt="Logo NexHost" className="h-[52px] w-auto object-contain" />
            <span className="text-white text-[32px] font-extrabold tracking-tight">NexHost</span>
          </div>
          <p className="text-white text-[21px] font-medium leading-snug">
            Kelola hosting Anda<br />dengan lebih mudah!
          </p>
        </div>

        <div className="flex-1 hidden lg:flex items-center pl-2.5 -mt-5">
          <img
            src={illustration}
            alt="Ilustrasi cloud server NexHost"
            className="w-full max-w-[460px] object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.08)]"
          />
        </div>
      </section>

      {/* ===== Kanan: form login ===== */}
      <section className="flex-1 flex items-center justify-center px-6 py-10 lg:pl-2.5 lg:pr-[60px] lg:-ml-[6%] z-0">
        <div className="w-full max-w-[410px]">

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center gap-3.5 mb-4">
              <img src={logoOrange} alt="Logo NexHost" className="h-[54px] w-auto object-contain" />
              <span className="text-[34px] font-extrabold tracking-tight text-gray-950">NexHost</span>
            </div>
            <h1 className="text-[28px] font-extrabold text-gray-950 mb-2">Selamat Datang!</h1>
            <p className="text-base font-medium text-gray-800">Masuk untuk melanjutkan ke panel Anda</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-5">
              <label htmlFor="username" className="block text-[15px] font-bold text-gray-950 mb-2">
                Username
              </label>
              <div className="relative flex items-center">
                <User size={20} className="absolute left-4 text-gray-800 pointer-events-none" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mb-5">
              <label htmlFor="password" className="block text-[15px] font-bold text-gray-950 mb-2">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock size={20} className="absolute left-4 text-gray-800 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="mb-3 text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] mt-3 flex items-center justify-center gap-2.5 rounded-lg bg-[#f39200] text-white text-lg font-semibold transition-colors hover:bg-[#de8500] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Memproses...' : 'Masuk'}
              {!loading && <ArrowRight size={20} strokeWidth={2.2} />}
            </button>
          </form>

        </div>
      </section>
    </div>
  )
}