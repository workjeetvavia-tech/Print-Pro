
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { PrintFile, PrintStatus, AIAdvice } from './types';
import { FileIcon } from './components/FileIcon';
import { analyzePrintQueue, generatePythonScript } from './services/geminiService';

const App: React.FC = () => {
  const [files, setFiles] = useState<PrintFile[]>([]);
  const [status, setStatus] = useState<PrintStatus>({
    isPrinting: false,
    progress: 0,
    currentFile: null,
  });
  const [statusLabel, setStatusLabel] = useState<string>('Ready');
  const [aiAdvice, setAiAdvice] = useState<AIAdvice | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [activeTab, setActiveTab] = useState<'queue' | 'automation'>('queue');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleSelectFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const newFiles: PrintFile[] = Array.from(selectedFiles).map((f: File) => ({
        id: crypto.randomUUID(),
        name: f.name,
        size: f.size,
        type: f.type,
        lastModified: f.lastModified,
      }));
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const clearFiles = () => {
    setFiles([]);
    setAiAdvice(null);
    setGeneratedScript(null);
    setStatusLabel('Ready');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  // Simulating a background thread execution
  const handlePrintAll = async () => {
    if (files.length === 0) return;
    
    setStatus({ isPrinting: true, progress: 0, currentFile: files[0].name });
    setStatusLabel(`Printing ${files[0].name}...`);

    for (let i = 0; i < files.length; i++) {
      const currentFileName = files[i].name;
      setStatus(prev => ({ ...prev, currentFile: currentFileName }));
      setStatusLabel(`Printing ${currentFileName}...`);
      
      // Simulating job delay (3 seconds as requested)
      // We do it in chunks to show progress while keeping UI interactive
      const steps = 30;
      for (let p = 0; p <= steps; p++) {
        await new Promise(resolve => setTimeout(resolve, 100)); // 3 seconds total per file
        const fileProgress = (p / steps) * 100;
        const overallProgress = Math.round(((i / files.length) * 100) + (fileProgress / files.length));
        setStatus(prev => ({ ...prev, progress: overallProgress }));
      }
    }

    setStatusLabel('Print Job Complete');
    setStatus({ isPrinting: false, progress: 100, currentFile: null });
    
    setTimeout(() => {
      setStatusLabel('Ready');
      setStatus({ isPrinting: false, progress: 0, currentFile: null });
    }, 3000);
  };

  const fetchAIAdvice = useCallback(async () => {
    if (files.length === 0) return;
    setIsAnalyzing(true);
    const advice = await analyzePrintQueue(files);
    setAiAdvice(advice);
    setIsAnalyzing(false);
  }, [files]);

  const handleGenerateScript = async () => {
    if (files.length === 0) return;
    setIsGeneratingScript(true);
    const script = await generatePythonScript(files);
    setGeneratedScript(script);
    setIsGeneratingScript(false);
    setActiveTab('automation');
  };

  useEffect(() => {
    if (files.length > 0 && !status.isPrinting) {
      const timer = setTimeout(() => { fetchAIAdvice(); }, 1000);
      return () => clearTimeout(timer);
    }
  }, [files, fetchAIAdvice, status.isPrinting]);

  const copyToClipboard = () => {
    if (generatedScript) {
      navigator.clipboard.writeText(generatedScript);
      alert('Script copied to clipboard!');
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#0f172a] p-4 lg:p-8 select-none">
      {/* Sidebar */}
      <div className="hidden lg:flex flex-col w-64 bg-[#1e293b] rounded-l-2xl border-r border-slate-700/50 p-6">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
          </div>
          <h1 className="font-bold text-lg tracking-tight text-white">Print Pro</h1>
        </div>

        <nav className="space-y-2 flex-1">
          <button 
            onClick={() => setActiveTab('queue')}
            className={`w-full text-left px-4 py-2.5 rounded-lg font-medium flex items-center gap-3 transition-colors ${activeTab === 'queue' ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            Queue
          </button>
          <button 
            onClick={() => setActiveTab('automation')}
            className={`w-full text-left px-4 py-2.5 rounded-lg font-medium flex items-center gap-3 transition-colors ${activeTab === 'automation' ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            Automation
          </button>
          <button className="w-full text-left px-4 py-2.5 text-slate-400 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-3">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            History
          </button>
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-700/50">
          <div className="p-4 bg-slate-800/50 rounded-xl">
            <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Status Label</div>
            <div className={`text-sm font-medium ${status.isPrinting ? 'text-indigo-400 animate-pulse' : 'text-slate-400'}`}>
              {statusLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Main Area */}
      <main className="flex-1 flex flex-col bg-[#1e293b] lg:rounded-r-2xl shadow-2xl relative overflow-hidden">
        <header className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between bg-slate-800/20">
          <div>
            <h2 className="text-xl font-semibold text-white">{activeTab === 'queue' ? 'Print Queue' : 'Python Automation'}</h2>
            <p className="text-sm text-slate-400">{files.length} active documents</p>
          </div>
          <div className="flex gap-3">
            <input type="file" multiple onChange={handleSelectFiles} className="hidden" ref={fileInputRef} />
            <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 transition-all">Select Files</button>
            <button onClick={clearFiles} className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium rounded-lg border border-red-500/20 transition-all">Clear List</button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-3">
            {activeTab === 'queue' ? (
              files.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-700/50 rounded-xl">
                  <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <p>Queue is empty. Select files to begin.</p>
                </div>
              ) : (
                files.map((file) => (
                  <div key={file.id} className="group flex items-center gap-4 p-4 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:border-indigo-500/30 transition-all">
                    <FileIcon type={file.type} />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-slate-200 truncate">{file.name}</h3>
                      <p className="text-xs text-slate-500">{formatSize(file.size)} • {file.type}</p>
                    </div>
                    {!status.isPrinting && (
                      <button onClick={() => removeFile(file.id)} className="p-2 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    )}
                  </div>
                ))
              )
            ) : (
              <div className="h-full flex flex-col">
                {generatedScript ? (
                  <div className="flex-1 flex flex-col bg-slate-900 rounded-xl border border-slate-700 overflow-hidden shadow-inner">
                    <div className="px-4 py-2 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
                      <span className="text-xs font-mono text-slate-400">custom_print_app.py</span>
                      <button onClick={copyToClipboard} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">Copy Script</button>
                    </div>
                    <pre className="flex-1 p-6 font-mono text-sm text-slate-300 overflow-auto custom-scrollbar whitespace-pre-wrap leading-relaxed">
                      {generatedScript}
                    </pre>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-700/50 rounded-xl text-center px-10">
                    <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
                    <p className="mb-2 font-medium">Generate CustomTkinter Script</p>
                    <p className="text-sm">Creates a threaded desktop app with real-time status updates and spooler delay.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* AI Sidebar */}
          <div className="w-full lg:w-80 bg-slate-900/40 border-l border-slate-700/50 p-6 flex flex-col">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-1.5 bg-indigo-500 rounded-lg shadow-lg shadow-indigo-500/20">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1a1 1 0 112 0v1a1 1 0 11-2 0zM13.536 14.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm-7.071 0l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414z" /></svg>
              </div>
              <h4 className="text-sm font-bold text-slate-200 uppercase tracking-tight">Optimization Center</h4>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2 mb-6">
              {isAnalyzing ? (
                <div className="text-center py-10 text-slate-500 text-xs animate-pulse">Running diagnostic...</div>
              ) : aiAdvice ? (
                <>
                  <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20 text-xs text-indigo-300 leading-relaxed italic">"{aiAdvice.summary}"</div>
                  {aiAdvice.recommendations.map((rec, i) => (
                    <div key={i} className="flex gap-3 text-xs text-slate-400">
                      <div className="mt-1 w-1.5 h-1.5 bg-indigo-500 rounded-full flex-shrink-0"></div>
                      <p>{rec}</p>
                    </div>
                  ))}
                </>
              ) : (
                <p className="text-slate-600 text-xs text-center italic">Awaiting document analysis...</p>
              )}
            </div>

            <button 
              onClick={handleGenerateScript}
              disabled={files.length === 0 || isGeneratingScript || status.isPrinting}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
            >
              {isGeneratingScript ? <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>}
              EXPORT DESKTOP GUI CODE
            </button>
          </div>
        </div>

        <footer className="p-6 bg-slate-900/90 border-t border-slate-700/50 backdrop-blur-md">
          {status.isPrinting ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center font-mono">
                <span className="text-xs text-indigo-400 animate-pulse tracking-widest font-bold uppercase">
                  {statusLabel}
                </span>
                <span className="text-xs font-bold text-white bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30">
                  {status.progress}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner border border-slate-700">
                <div 
                  className="bg-gradient-to-r from-indigo-600 to-indigo-400 h-full transition-all duration-300 ease-out shadow-lg shadow-indigo-500/50" 
                  style={{ width: `${status.progress}%` }}
                ></div>
              </div>
            </div>
          ) : (
            <button 
              onClick={handlePrintAll} 
              disabled={files.length === 0}
              className={`w-full py-5 rounded-xl font-bold text-xl tracking-widest shadow-2xl flex items-center justify-center gap-3 transition-all ${files.length > 0 ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-indigo-500/30 active:scale-[0.97]' : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              PRINT ALL DOCUMENTS
            </button>
          )}
        </footer>
      </main>
    </div>
  );
};

export default App;
