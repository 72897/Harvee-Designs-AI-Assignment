import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from './components/Navbar';
import Task1Dashboard from './components/Task1Dashboard';
import Task1AllocationManager from './components/Task1AllocationManager';
import Task1Chat from './components/Task1Chat';
import Task2Uploader from './components/Task2Uploader';
import Task2ChatConsole from './components/Task2ChatConsole';
import { 
  ServerCrash, RefreshCw, GraduationCap, LayoutDashboard, Database, HelpCircle 
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState(null);
  const [datasets, setDatasets] = useState([]);
  
  const [serverOnline, setServerOnline] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchTask1Data = async () => {
    try {
      const studentsRes = await axios.get(`${API_URL}/students`);
      const coursesRes = await axios.get(`${API_URL}/courses`);
      setStudents(studentsRes.data);
      setCourses(coursesRes.data);

      // Fetch stats only if there are allocations
      const statsRes = await axios.get(`${API_URL}/allocations/statistics`);
      setStats(statsRes.data);
      setServerOnline(true);
    } catch (error) {
      console.error('Error fetching Task 1 data:', error);
      if (!error.response) setServerOnline(false);
    }
  };

  const fetchTask2Data = async () => {
    try {
      const datasetsRes = await axios.get(`${API_URL}/datasets`);
      setDatasets(datasetsRes.data);
      setServerOnline(true);
    } catch (error) {
      console.error('Error fetching Task 2 datasets:', error);
      if (!error.response) setServerOnline(false);
    }
  };

  const refreshAllData = async () => {
    setLoading(true);
    await Promise.all([fetchTask1Data(), fetchTask2Data()]);
    setLoading(false);
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  if (!serverOnline) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-dark-950 text-slate-100 p-6">
        <div className="glass-panel p-8 max-w-md text-center border-red-500/20 space-y-6">
          <div className="p-4 bg-red-500/10 text-red-400 rounded-full w-fit mx-auto border border-red-500/20 animate-pulse">
            <ServerCrash className="h-10 w-10" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Backend Offline</h2>
            <p className="text-sm text-slate-400 mt-2">
              We couldn't connect to the backend server at <code className="text-indigo-400 font-mono">http://localhost:5000</code>.
            </p>
          </div>
          <div className="p-4 bg-dark-950 rounded-sm text-xs text-left text-slate-400 font-mono space-y-2 border border-slate-900">
            <div>1. Ensure MongoDB service is running</div>
            <div>2. Open terminal in backend folder</div>
            <div>3. Add GEMINI_API_KEY in backend/.env</div>
            <div>4. Run: npm install</div>
            <div>5. Run: npm run dev</div>
          </div>
          <button
            onClick={refreshAllData}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm text-white font-semibold flex items-center justify-center space-x-2 transition-all shadow-md shadow-indigo-500/10"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry Connection</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col">
      {/* Header Navbar */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {loading ? (
          <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
            <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
            <p className="text-sm text-slate-400 font-medium">Synchronizing application databases...</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-5 gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
                      <LayoutDashboard className="h-6 w-6 text-indigo-400" />
                      <span>University Allocation Analytics</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Dashboard showing student registration counts, allocation stats, available seats, and quotas.
                    </p>
                  </div>
                  <button
                    onClick={refreshAllData}
                    className="p-2 border border-slate-800 hover:border-slate-700 rounded-sm bg-dark-900 text-slate-400 hover:text-white transition-all flex items-center space-x-1 text-xs self-start sm:self-center"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Sync Data</span>
                  </button>
                </div>

                <Task1Dashboard stats={stats} />
              </div>
            )}

            {/* Task 1 Tab */}
            {activeTab === 'allocation' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-5 gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
                      <GraduationCap className="h-6 w-6 text-indigo-400" />
                      <span>Student Course Allocation System</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Task 1: Merit-based university course allocation with category reservation rules and AI advisory chatbot.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <div className="lg:col-span-2 space-y-6">
                    <Task1AllocationManager 
                      students={students} 
                      courses={courses} 
                      onRefresh={refreshAllData} 
                      API_URL={API_URL} 
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <Task1Chat API_URL={API_URL} />
                  </div>
                </div>
              </div>
            )}

            {/* Task 2 Tab */}
            {activeTab === 'sql-assistant' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-5 gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
                      <Database className="h-6 w-6 text-indigo-400" />
                      <span>AI SQL Assistant Dashboard</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Task 2: Upload CSV/Excel datasets to dynamically create database schemas and run queries in natural language.
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <Task2Uploader 
                    datasets={datasets} 
                    onUploadSuccess={refreshAllData} 
                    API_URL={API_URL} 
                  />
                  
                  {datasets.length > 0 && (
                    <Task2ChatConsole 
                      datasets={datasets} 
                      API_URL={API_URL} 
                    />
                  )}
                </div>
              </div>
            )}
            
          </div>
        )}
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-900 bg-dark-950 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          Full Stack Assessment - Student Course Allocation & AI SQL Assistant
        </div>
      </footer>
    </div>
  );
}
