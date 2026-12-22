
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Sidebar />

      <main className="ml-[232px] pt-[52px] min-h-screen">
        <div className="p-6 md:p-7">
          {children}
        </div>
      </main>
    </div>
  )
}
