import { ArrowUp } from 'lucide-react'

export default function StatCard({ title, value, growth, icon: Icon, color, bg }) {
  return (
    <div className="bg-white border border-gray-300 rounded-2xl px-4 py-3 shadow-md">
      <p className="text-gray-600 font-semibold text-[15px]">{title}</p>

      <div className="flex items-center justify-between mt-3">
        <span className="text-2xl font-bold text-gray-900">{value}</span>

        <span className="flex items-center gap-1 text-green-500 font-semibold">
          <ArrowUp size={18} />
          {growth}
        </span>

        <div className={`${bg} ${color} p-2 rounded-lg`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  )
}