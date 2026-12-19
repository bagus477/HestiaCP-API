import { Link } from 'react-router-dom'
import { Bell, CircleHelp, Search, UserCircle } from 'lucide-react'

import logo from '../assets/logo-white.png'

export default function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[52px] bg-[#F59E0B] flex items-center px-5 shadow-sm">

      {/* Logo */}
      <div className="w-[232px] shrink-0 flex items-center gap-2">
        <img
          src={logo}
          alt="NexHost Logo"
          className="h-[42px] w-[48px] object-contain"
        />
        <span className="text-white text-2xl font-bold">NexHost</span>
      </div>

      {/* Search */}
      <div className="flex-1 flex justify-center">
        <label className="w-[310px] h-[34px] bg-white rounded-full flex items-center gap-2 px-4 shadow-md focus-within:ring-2 focus-within:ring-orange-700">
          <Search size={16} className="text-gray-500 shrink-0" />
          <input
            type="search"
            placeholder="Search..."
            aria-label="Cari"
            className="w-full outline-none text-sm text-gray-700"
          />
        </label>
      </div>

      {/* Actions */}
      <div className="w-[232px] shrink-0 flex justify-end items-center gap-6 text-white">
        <button aria-label="Notifikasi" className="relative">
          <Bell size={19} />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        <button aria-label="Bantuan">
          <CircleHelp size={19} />
        </button>

        
        <Link to="/profile" aria-label="Profil">
          <UserCircle size={20} />
        </Link>
      </div>

    </header>
  )
}