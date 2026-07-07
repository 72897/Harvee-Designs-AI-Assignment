import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  Users, CheckCircle, AlertTriangle, Armchair, Percent, BarChart3 
} from 'lucide-react';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444'];

export default function Task1Dashboard({ stats }) {
  if (!stats || !stats.summary) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 glass-panel p-8">
        <BarChart3 className="h-16 w-16 text-indigo-400 mb-4 animate-pulse" />
        <h3 className="text-xl font-semibold text-white mb-2">No Allocation Data Available</h3>
        <p className="text-sm max-w-md text-center">
          Go to the <strong>Student Course Allocation</strong> tab to seed courses, add students, and run the allocation engine.
        </p>
      </div>
    );
  }

  const { summary, courseStats, categoryStats, courseRejectionStats } = stats;

  const totalSeats = courseStats.reduce((acc, c) => acc + c.totalSeats, 0);
  const allocatedSeats = courseStats.reduce((acc, c) => acc + c.allocatedCount, 0);
  const remainingSeats = Math.max(0, totalSeats - allocatedSeats);

  const statCards = [
    {
      title: 'Total Registrations',
      value: summary.totalStudents,
      icon: Users,
      color: 'from-blue-600/20 to-indigo-600/20 border-indigo-500/30 text-indigo-400',
    },
    {
      title: 'Allocated Students',
      value: summary.allocatedStudents,
      icon: CheckCircle,
      color: 'from-emerald-600/20 to-teal-600/20 border-emerald-500/30 text-emerald-400',
    },
    {
      title: 'Unallocated Students',
      value: summary.unallocatedStudents,
      icon: AlertTriangle,
      color: 'from-amber-600/20 to-orange-600/20 border-amber-500/30 text-amber-400',
    },
    {
      title: 'Available / Total Seats',
      value: `${remainingSeats} / ${totalSeats}`,
      icon: Armchair,
      color: 'from-purple-600/20 to-pink-600/20 border-purple-500/30 text-purple-400',
    },
  ];

  // Recharts format for Course Enrollment vs Capacity
  const courseChartData = courseStats.map(c => ({
    name: c.courseName.split(' ')[0] + ' ' + (c.courseName.split(' ')[1] || ''), // Shorten name
    allocated: c.allocatedCount,
    capacity: c.totalSeats
  }));

  // Recharts format for Category-wise Allocation
  const categoryPieData = categoryStats.map(c => ({
    name: c.category,
    value: c.allocated
  })).filter(item => item.value > 0);

  return (
    <div className="space-y-6">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className={`p-6 bg-gradient-to-br border rounded-xl glass-card flex items-center justify-between`}>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{card.title}</p>
                <h3 className="text-3xl font-bold text-white mt-1">{card.value}</h3>
              </div>
              <div className={`p-3 rounded-lg border bg-dark-950/50 ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Allocation Chart */}
        <div className="lg:col-span-2 glass-panel p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Course Allocation vs Capacity</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend />
                <Bar dataKey="allocated" name="Allocated Seats" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capacity" name="Total Capacity" fill="#334155" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category-wise Pie Chart */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white mb-1">Category-wise Allocations</h3>
            <p className="text-xs text-slate-400 mb-4">Distribution of allocated student categories</p>
          </div>
          <div className="h-64 flex items-center justify-center">
            {categoryPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-slate-500">No category allocations yet.</p>
            )}
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-4 border-t border-slate-800">
            {categoryStats.map((item, idx) => (
              <div key={item.category} className="flex items-center space-x-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                <span className="text-slate-300">{item.category}:</span>
                <span className="font-semibold text-white">{item.allocated}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row: Detailed Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Admission Rates */}
        <div className="glass-panel p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Category Registry & Admission Rates</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead>
                <tr className="text-left text-slate-400">
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-center">Registrations</th>
                  <th className="pb-3 font-semibold text-center">Allocated</th>
                  <th className="pb-3 font-semibold text-center">Unallocated</th>
                  <th className="pb-3 font-semibold text-right">Success Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {categoryStats.map((cat, idx) => (
                  <tr key={cat.category} className="hover:bg-slate-900/30 transition-colors">
                    <td className="py-3 flex items-center space-x-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                      <span className="font-medium text-white">{cat.category}</span>
                    </td>
                    <td className="py-3 text-center">{cat.total}</td>
                    <td className="py-3 text-center text-emerald-400 font-semibold">{cat.allocated}</td>
                    <td className="py-3 text-center text-amber-400">{cat.unallocated}</td>
                    <td className="py-3 text-right text-indigo-400 font-bold">{cat.allocationRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Course Demands & Rejections */}
        <div className="glass-panel p-6">
          <h3 className="text-lg font-semibold text-white mb-4">First-Preference Rejection Analysis</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead>
                <tr className="text-left text-slate-400">
                  <th className="pb-3 font-semibold">Course Name</th>
                  <th className="pb-3 font-semibold text-center">1st Pref Demand</th>
                  <th className="pb-3 font-semibold text-center">Not Allocated (1st)</th>
                  <th className="pb-3 font-semibold text-right">Rejection Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {courseRejectionStats.map((item) => (
                  <tr key={item.courseName} className="hover:bg-slate-900/30 transition-colors">
                    <td className="py-3 font-medium text-white">{item.courseName}</td>
                    <td className="py-3 text-center font-semibold text-slate-300">{item.firstPreferenceDemand}</td>
                    <td className="py-3 text-center text-amber-400">{item.rejectedFirstPreferenceCount}</td>
                    <td className="py-3 text-right">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        parseFloat(item.rejectionRate) > 50 
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                          : parseFloat(item.rejectionRate) > 20 
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {item.rejectionRate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
