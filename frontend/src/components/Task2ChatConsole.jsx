import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Send, Bot, User, Play, AlertTriangle, FileText, BarChart3, Table, Download, History, ChevronRight
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function Task2ChatConsole({ datasets, API_URL }) {
  const [selectedTable, setSelectedTable] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Tab states for query results: 'table' or 'chart'
  const [resultTab, setResultTab] = useState('table');
  const [activeResults, setActiveResults] = useState(null);
  const [activeSql, setActiveSql] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  
  const [history, setHistory] = useState([]);
  const [insights, setInsights] = useState('');
  const [loadingInsights, setLoadingInsights] = useState(false);
  const chatEndRef = useRef(null);

  const activeDataset = datasets.find(d => d.tableName === selectedTable);

  useEffect(() => {
    if (datasets.length > 0 && !selectedTable) {
      setSelectedTable(datasets[0].tableName);
    }
  }, [datasets]);

  // Load history
  const loadHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/ai/sql-history`);
      setHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [activeResults]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const fetchAIInsights = async (q, sql, resData) => {
    setLoadingInsights(true);
    setInsights('');
    try {
      const res = await axios.post(`${API_URL}/ai/sql-insights`, {
        question: q,
        sqlQuery: sql,
        results: resData
      });
      setInsights(res.data.insights);
    } catch (e) {
      console.error(e);
      setInsights('Failed to load AI insights for this query.');
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !selectedTable) return;

    const question = input;
    setInput('');
    setErrorDetails('');
    
    // Add user question to chat
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/ai/sql-chat`, {
        tableName: selectedTable,
        question
      });

      const { sqlQuery, results } = res.data;
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `I've generated and executed the SQL query for you.`,
        sql: sqlQuery,
        hasData: true
      }]);

      setActiveSql(sqlQuery);
      setActiveResults(results);
      setResultTab('table'); // Reset tab to table

      if (results && results.length > 0) {
        fetchAIInsights(question, sqlQuery, results);
      }

    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.details || error.response?.data?.error || 'Failed to execute query.';
      const sqlGen = error.response?.data?.generatedSql || '';
      
      setErrorDetails(errMsg);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Sorry, query execution failed.`,
        sql: sqlGen,
        hasData: false,
        isError: true,
        errorMsg: errMsg
      }]);
      
      setActiveResults(null);
    } finally {
      setLoading(false);
    }
  };

  // Autodetect chart dimensions
  const getChartConfig = () => {
    if (!activeResults || activeResults.length === 0) return null;
    
    const sample = activeResults[0];
    const keys = Object.keys(sample).filter(k => k !== 'row_id');
    
    // Identify numeric keys and string/categorical keys
    const numericKeys = keys.filter(k => typeof sample[k] === 'number');
    const categoricalKeys = keys.filter(k => typeof sample[k] === 'string');

    if (categoricalKeys.length > 0 && numericKeys.length > 0) {
      return {
        xAxisKey: categoricalKeys[0],
        yAxisKey: numericKeys[0]
      };
    }
    
    // Fallback: Use first key as X, second as Y if both exist
    if (keys.length >= 2) {
      return {
        xAxisKey: keys[0],
        yAxisKey: keys[1]
      };
    }

    return null;
  };

  const chartConfig = getChartConfig();

  // Export results to CSV
  const handleExportCSV = () => {
    if (!activeResults || activeResults.length === 0) return;

    const headers = Object.keys(activeResults[0]).filter(h => h !== 'row_id');
    const csvRows = [
      headers.join(','), // header row
      ...activeResults.map(row => 
        headers.map(header => {
          let val = row[header];
          if (val === null || val === undefined) val = '';
          // escape quotes
          if (typeof val === 'string' && val.includes(',')) {
            val = `"${val.replace(/"/g, '""')}"`;
          }
          return val;
        }).join(',')
      )
    ];

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${selectedTable}_query_results.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

    const sqlTemplates = [
      { label: '🔍 Find Duplicates', prompt: 'Find duplicate records in this table.' },
      { label: '⚠️ Find Missing Values', prompt: 'Show records with missing values in any column.' },
      { label: '💰 Top 5 Sales/Numeric Rows', prompt: 'Show top 5 records sorted by sales amount (or numeric columns) descending.' },
      { label: '📦 Group by Categories', prompt: 'Show count of records grouped by product category or type.' }
    ];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sidebar - Datasets Selector and History */}
        <div className="lg:col-span-1 space-y-6">
          {/* Table Selector */}
          <div className="glass-panel p-6">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Active Dataset</label>
            <select
              value={selectedTable}
              onChange={e => {
                setSelectedTable(e.target.value);
                setMessages([]);
                setActiveResults(null);
                setActiveSql('');
                setInsights('');
              }}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-hidden focus:border-indigo-500"
            >
              {datasets.map(d => (
                <option key={d.tableName} value={d.tableName}>{d.displayName}</option>
              ))}
            </select>
  
            {activeDataset && (
              <div className="mt-4 p-3 bg-dark-950/40 border border-slate-900 rounded-lg text-xs text-slate-400 space-y-2.5">
                <div className="flex justify-between">
                  <span>Row count:</span>
                  <span className="font-semibold text-slate-200">{activeDataset.rowCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Columns:</span>
                  <span className="font-semibold text-slate-200">{activeDataset.columns.length}</span>
                </div>

                <div className="pt-2.5 border-t border-slate-900">
                  <span className="block text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1.5">Quick Templates</span>
                  <div className="grid grid-cols-1 gap-1">
                    {sqlTemplates.map(t => (
                      <button
                        key={t.label}
                        onClick={() => setInput(t.prompt)}
                        className="w-full text-left px-2 py-1.5 bg-dark-900 hover:bg-slate-800 text-[10px] text-slate-300 hover:text-white rounded-sm border border-slate-800/80 transition-colors truncate"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

        {/* Query History List */}
        <div className="glass-panel p-6 flex flex-col max-h-[400px]">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-800/80 mb-3">
            <History className="h-4 w-4 text-indigo-400" />
            <h4 className="font-bold text-white text-sm">Query History Log</h4>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">No history found.</p>
            ) : (
              history.map((h, i) => (
                <div 
                  key={h._id || i}
                  onClick={() => {
                    setInput(h.question);
                  }}
                  className="p-2.5 border border-slate-800/60 rounded-sm bg-dark-950/20 hover:border-indigo-500/30 hover:bg-slate-900/10 cursor-pointer transition-all"
                >
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500 font-semibold truncate max-w-[100px]">{h.datasetName}</span>
                    <span className={`px-1 rounded-[3px] font-bold ${
                      h.success 
                        ? 'bg-emerald-500/15 text-emerald-400' 
                        : 'bg-red-500/15 text-red-400'
                    }`}>
                      {h.success ? 'Success' : 'Fail'}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-300 mt-1 line-clamp-1">{h.question}</p>
                  <code className="block text-[9px] font-mono text-indigo-400 mt-1 truncate bg-dark-950/60 p-1 rounded-sm">
                    {h.sqlQuery}
                  </code>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Console Area */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Chat Advisory Console */}
        <div className="glass-panel p-6 flex flex-col h-[550px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center space-x-2">
              <Bot className="h-5 w-5 text-indigo-400" />
              <h3 className="font-bold text-white text-base">Natural Language SQL Console</h3>
            </div>
            {activeDataset && (
              <span className="text-xs text-indigo-400 font-medium">
                Querying: <span className="underline font-bold">{activeDataset.displayName}</span>
              </span>
            )}
          </div>

          {/* Messages window */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm p-10 text-center">
                <Bot className="h-12 w-12 text-indigo-400 mb-3" />
                <h4 className="text-slate-300 font-bold mb-1">Interactive AI Analyst ready!</h4>
                <p className="max-w-xs text-xs">
                  Ask questions in natural language like:
                  <br />
                  <code className="text-indigo-400 bg-indigo-950/20 px-1 rounded-sm">"Show top 5 customers by sales"</code> or 
                  <br />
                  <code className="text-indigo-400 bg-indigo-950/20 px-1 rounded-sm">"Show categories with average sales amount"</code>
                </p>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div key={idx} className="space-y-2">
                    <div className={`flex ${isAssistant ? 'justify-start' : 'justify-end'} items-start space-x-2.5`}>
                      {isAssistant && (
                        <div className="h-8 w-8 rounded-sm bg-indigo-600 flex items-center justify-center text-white shrink-0">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      <div className={`p-3 rounded-lg max-w-[85%] text-sm ${
                        isAssistant 
                          ? 'bg-dark-900/60 border border-slate-800/80 text-slate-100' 
                          : 'bg-indigo-600/15 border border-indigo-500/20 text-white font-medium'
                      }`}>
                        {msg.content}
                      </div>
                      {!isAssistant && (
                        <div className="h-8 w-8 rounded-sm bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    {/* Display generated SQL inside chatbot bubble */}
                    {isAssistant && msg.sql && (
                      <div className="ml-10 max-w-[85%] bg-slate-950 border border-slate-900 rounded-sm p-3">
                        <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase font-bold mb-1.5 pb-1 border-b border-slate-900/80">
                          <span>Generated SQL</span>
                          <span className="text-indigo-400 font-mono">SQLite syntax</span>
                        </div>
                        <pre className="text-xs font-mono text-indigo-300 overflow-x-auto whitespace-pre-wrap">
                          {msg.sql}
                        </pre>
                        {msg.isError && (
                          <div className="mt-2 p-2 border border-red-500/20 bg-red-950/25 text-red-400 text-xs rounded-sm flex items-center space-x-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span className="font-mono text-[10px] break-all">{msg.errorMsg}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex justify-start items-center space-x-2.5">
                <div className="h-8 w-8 rounded-sm bg-indigo-600 flex items-center justify-center text-white shrink-0 animate-pulse">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="p-3 rounded-lg bg-dark-900/60 border border-slate-800/80 text-slate-400 text-sm flex items-center space-x-1">
                  <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input text box */}
          <div className="flex items-center space-x-2 pt-3 border-t border-slate-800">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
              disabled={loading || !selectedTable}
              placeholder={selectedTable ? "Ask questions about this dataset..." : "Please upload/select a table first..."}
              className="flex-1 bg-dark-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <button
              onClick={handleSendMessage}
              disabled={loading || !input.trim() || !selectedTable}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live SQL Results Table & Visualization */}
        {activeResults && (
          <div className="glass-panel p-6 space-y-4">
            
            {/* AI Insights Card */}
            <div className="bg-linear-to-tr from-indigo-950/20 to-purple-950/20 border border-indigo-500/20 rounded-lg p-4">
              <div className="flex items-center space-x-1.5 text-indigo-400 font-semibold text-xs mb-1.5 uppercase tracking-wide">
                <FileText className="h-4 w-4" />
                <span>AI Data Insights Takeaway</span>
              </div>
              {loadingInsights ? (
                <div className="space-y-2 py-1.5">
                  <div className="h-2 bg-slate-800/50 rounded-sm w-11/12 animate-pulse" />
                  <div className="h-2 bg-slate-800/50 rounded-sm w-10/12 animate-pulse" />
                  <div className="h-2 bg-slate-800/50 rounded-sm w-8/12 animate-pulse" />
                </div>
              ) : insights ? (
                <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-line prose prose-invert">
                  {insights}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Awaiting query data analysis...</p>
              )}
            </div>

            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <div className="flex space-x-2">
                <button
                  onClick={() => setResultTab('table')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                    resultTab === 'table' 
                      ? 'bg-slate-800 text-white' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Table className="h-3.5 w-3.5" />
                  <span>Data Grid ({activeResults.length})</span>
                </button>
                
                {chartConfig && (
                  <button
                    onClick={() => setResultTab('chart')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                      resultTab === 'chart' 
                        ? 'bg-slate-800 text-white' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Visual Chart</span>
                  </button>
                )}
              </div>

              <button
                onClick={handleExportCSV}
                className="px-3 py-1.5 border border-slate-800 hover:border-slate-700 bg-dark-900 rounded-lg text-xs font-semibold text-slate-300 hover:text-white flex items-center space-x-1.5 transition-all"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* TAB 1: Grid table */}
            {resultTab === 'table' && (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto border border-slate-900 rounded-sm">
                <table className="min-w-full divide-y divide-slate-800 text-xs">
                  <thead className="bg-dark-950/80 sticky top-0">
                    <tr className="text-left text-slate-400 font-semibold">
                      {Object.keys(activeResults[0] || {}).filter(k => k !== 'row_id').map(header => (
                        <th key={header} className="p-3 bg-dark-950">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300 bg-dark-950/20">
                    {activeResults.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/10 transition-colors">
                        {Object.keys(row).filter(k => k !== 'row_id').map(header => (
                          <td key={header} className="p-3 truncate max-w-[200px]" title={row[header]}>
                            {row[header] === null || row[header] === undefined ? '-' : row[header].toString()}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: Dynamic Visual Chart */}
            {resultTab === 'chart' && chartConfig && (
              <div className="h-64 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeResults} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey={chartConfig.xAxisKey} stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                    <Legend />
                    <Bar dataKey={chartConfig.yAxisKey} name={chartConfig.yAxisKey.replace(/_/g, ' ')} fill="#6366f1" radius={[4, 4, 0, 0]}>
                      {activeResults.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

          </div>
        )}
      </div>

    </div>
  );
}
