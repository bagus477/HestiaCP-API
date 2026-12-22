
import { NavLink, useLocation } from 'react-router-dom'

import {
  LayoutDashboard,
  Users,
  Globe,
  GitBranch,
  Mail,
  Database,
  Archive
} from 'lucide-react'

const menus = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Users', path: '/users', icon: Users },
  { name: 'Website', path: '/website', icon: Globe },
  { name: 'DNS', path: '/dns', icon: GitBranch },
  { name: 'Mail', path: '/mail', icon: Mail },
  { name: 'Database', path: '/database', icon: Database },
  { name: 'Backups', path: '/backups', icon: Archive },
]

export default function Sidebar() {
  const { pathname } = useLocation()
  return (
    <aside className="fixed top-[52px] left-0 bottom-0 w-[232px] bg-[#F1F2F4] border-r border-gray-200 z-40">

      <div className="px-7 pt-5 pb-3">
        <h2 className="text-sm font-bold text-gray-600">
          MAIN MENU
        </h2>
      </div>

      <nav className="px-2 space-y-2">
        {menus.map((menu) => {
          const Icon = menu.icon

          return (
            <NavLink
              key={menu.name}
              to={menu.path}
                            end={menu.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-4 h-[45px] px-5 rounded-lg transition-colors ${
                  isActive || (menu.path === '/' && pathname === '/activity')
                    ? 'bg-[#F9CB91] text-[#754719]'
                    : 'text-gray-600 hover:bg-orange-100'
                }`
              }
            >
              <Icon size={21} strokeWidth={2.2} />
              <span className="font-semibold text-[15px]">
                {menu.name}
              </span>
            </NavLink>
          )
        })}
      </nav>

    </aside>
  )
}
