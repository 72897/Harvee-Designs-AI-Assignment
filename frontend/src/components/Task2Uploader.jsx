import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Upload, FileSpreadsheet, Trash2, Calendar, Database, Columns, DatabaseZap } from 'lucide-react';

export default function Task2Uploader({ datasets, onUploadSuccess, API_URL }) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const fileInputRef = useRef(null);

  const showNotification = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 5000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 5000);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file) => {
    const fileExtension = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(fileExtension)) {
      showNotification('Unsupported format. Please upload a CSV or Excel file.', true);
      return;
    }

    setUploading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('dataset', file);

    try {
      const res = await axios.post(`${API_URL}/datasets/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showNotification(res.data.message || `Successfully created table: ${res.data.tableName}`);
      onUploadSuccess();
    } catch (error) {
      console.error(error);
      showNotification(error.response?.data?.error || 'Failed to upload dataset.', true);
    } finally {
      setUploading(false);
    }
  };

  // Generate and Upload mock sales CSV for quick evaluation
  const handleLoadDemoCSV = async () => {
    setUploading(true);
    try {
      const csvContent = 
`customer_id,customer_name,email,sales_amount,sales_date,product_category,country
C1001,Amit Kumar,amit@gmail.com,1500,2026-05-01,Electronics,India
C1002,Sarah Connor,sarah@skynet.com,3200,2026-05-15,Electronics,USA
C1003,John Doe,john@doe.com,450,2026-05-12,Clothing,Canada
C1004,Amit Kumar,amit@gmail.com,2100,2026-06-02,Electronics,India
C1005,Emma Watson,emma@hogwarts.uk,1200,2026-06-18,Books,UK
C1006,Bruce Wayne,bruce@wayne.corp,8500,2026-06-25,Automotive,USA
C1007,Priya Sharma,priya@yahoo.in,750,2026-06-20,Clothing,India
C1008,Clark Kent,clark@dailyplanet.com,320,2026-07-01,Books,USA
C1009,John Doe,john@doe.com,450,2026-05-12,Clothing,Canada
C1010,Tony Stark,tony@stark.com,12500,2026-07-04,Electronics,USA`;

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const file = new File([blob], 'e_commerce_sales.csv', { type: 'text/csv' });
      
      await uploadFile(file);
    } catch (err) {
      showNotification('Failed to load demo CSV', true);
    }
  };

  const handleDeleteDataset = async (tableName) => {
    if (!confirm(`Are you sure you want to drop the database table '${tableName}'?`)) return;
    try {
      await axios.delete(`${API_URL}/datasets/${tableName}`);
      showNotification(`Table '${tableName}' dropped successfully.`);
      onUploadSuccess();
    } catch (error) {
      showNotification('Failed to delete table.', true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Drag & Drop Zone */}
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
        className={`glass-panel border-2 border-dashed p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
          dragActive 
            ? 'border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/5' 
            : 'border-slate-800 hover:border-slate-700 bg-dark-900/30'
        }`}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="hidden" 
          accept=".csv,.xlsx,.xls"
        />

        <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full mb-4">
          <Upload className={`h-8 w-8 ${uploading ? 'animate-bounce' : ''}`} />
        </div>

        <h3 className="text-lg font-semibold text-white mb-1">
          {uploading ? 'Processing Dataset...' : 'Upload CSV or Excel Dataset'}
        </h3>
        <p className="text-sm text-slate-400 text-center max-w-sm mb-4">
          Drag and drop your file here, or click to browse. Dynamic tables will be created automatically.
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleLoadDemoCSV();
          }}
          className="px-4 py-2 border border-indigo-500/20 bg-indigo-950/20 text-indigo-400 rounded-lg text-xs font-semibold hover:bg-indigo-900/30 flex items-center space-x-2 transition-all"
        >
          <DatabaseZap className="h-4 w-4" />
          <span>Load E-Commerce Sales Demo CSV</span>
        </button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-400 text-sm rounded-lg">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-sm rounded-lg">
          {successMsg}
        </div>
      )}

      {/* Datasets List */}
      <div className="glass-panel p-6">
        <h3 className="text-lg font-bold text-white mb-4">Available Tables ({datasets.length})</h3>
        
        {datasets.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            No datasets uploaded. Upload a CSV/Excel or load the demo to begin querying.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {datasets.map((dataset) => (
              <div 
                key={dataset.tableName} 
                className="p-5 border border-slate-800 rounded-lg bg-dark-950/40 hover:border-slate-700/60 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-sm">
                        <FileSpreadsheet className="h-4 w-4" />
                      </div>
                      <h4 className="font-semibold text-slate-100 text-sm truncate max-w-[200px]" title={dataset.tableName}>
                        {dataset.displayName}
                      </h4>
                    </div>
                    <button
                      onClick={() => handleDeleteDataset(dataset.tableName)}
                      className="text-slate-500 hover:text-red-400 p-1"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Database className="h-3.5 w-3.5 text-slate-500" />
                      <span>{dataset.rowCount} rows</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Columns className="h-3.5 w-3.5 text-slate-500" />
                      <span>{dataset.columns.length} columns</span>
                    </div>
                  </div>
                </div>

                {/* Columns badges list */}
                <div className="mt-4 pt-3 border-t border-slate-900">
                  <span className="block text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1.5">Schema Preview</span>
                  <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pr-1">
                    {dataset.columns.map((col) => (
                      <span 
                        key={col.name} 
                        className="px-1.5 py-0.5 bg-dark-900 border border-slate-800 text-slate-300 text-[10px] rounded-sm"
                        title={`${col.name} (${col.type})`}
                      >
                        {col.name}:<span className="text-slate-500 text-[8px] font-bold">{col.type.substring(0,3)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
