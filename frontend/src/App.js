import React, { useState } from 'react';
import MonitoringDashboard from './components/MonitoringDashboard';
import BasinIntelligence from './components/BasinIntelligence';

function App() {
  const [activeTab, setActiveTab] = useState('monitoring');

  return (
    <div className="app-shell min-h-screen bg-[#141816]">
      <header className="topbar-shell">
        <div className="container mx-auto px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Logo and Title hellooooo hiii*/}
            <div className="flex items-center space-x-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F766E] via-[#16A34A] to-[#D97706] shadow-lg shadow-emerald-900/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">HydroFlow Intelligence</h1>
                <p className="text-xs font-medium text-[#64748B]">Trishuli River Basin, Nepal</p>
              </div>
            </div>
            
            {/* Two Simple Tabs */}
            <div className="flex flex-wrap gap-1.5">
              <button 
                onClick={() => setActiveTab('monitoring')}
                className={`nav-pill ${
                  activeTab === 'monitoring' 
                    ? 'nav-pill-active' 
                    : 'nav-pill-inactive'
                }`}
              >
                Monitoring
              </button>
              <button 
                onClick={() => setActiveTab('intelligence')}
                className={`nav-pill ${
                  activeTab === 'intelligence' 
                    ? 'nav-pill-active' 
                    : 'nav-pill-inactive'
                }`}
              >
                Intelligence
              </button>
            </div>
            
            {/* Live Status hello  */}
            <div className="flex items-center gap-2 self-start lg:self-auto">
              <div className="h-2.5 w-2.5 rounded-full bg-[#10B981] shadow-[0_0_0_4px_rgba(16,185,129,0.12)] animate-pulse"></div>
              <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">Live</span>
            </div>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-6 py-8 lg:py-10">
        {activeTab === 'monitoring' ? <MonitoringDashboard /> : <BasinIntelligence />}
      </main>
    </div>
  );
}

export default App;
