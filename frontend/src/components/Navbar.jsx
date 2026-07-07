import React from 'react';
import { Award, Database, GraduationCap, LayoutDashboard, Terminal } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'allocation', label: 'Student Course Allocation', icon: GraduationCap },
    { id: 'sql-assistant', label: 'AI SQL Assistant', icon: Terminal },
  ];

  return (
    <nav className="border-b border-slate-800 bg-dark-950/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Section */}
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-purple-600 p-2 rounded-lg text-white shadow-lg shadow-indigo-500/20">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <span className="font-bold text-lg bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Harvee AI Analytics
              </span>
              <span className="block text-[10px] text-slate-500 font-medium leading-none">
                Full-Stack Assessment
              </span>
            </div>
          </div>

          {/* Nav Links */}
          <div className="flex space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-slate-800/80 text-white shadow-sm border border-slate-700/50'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dev Badge */}
          <div className="hidden md:flex items-center space-x-2">
            <div className="px-3 py-1 rounded-full border border-indigo-500/20 bg-indigo-950/30 text-indigo-400 text-xs font-semibold">
              MERN Stack
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
