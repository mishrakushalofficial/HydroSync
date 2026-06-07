import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE = '/api';

export default function RiskMonitor() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentHistory, setCurrentHistory] = useState([]);

  useEffect(() => {
    fetchPredictions();
    const interval = setInterval(fetchPredictions, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchPredictions = async () => {
    try {
      const response = await axios.get(`${API_BASE}/predictions/`);
      setPredictions(response.data);
      
      if (response.data && response.data.length > 0) {
        const newReadings = response.data.map(p => ({
          time: new Date().toLocaleTimeString(),
          current: p.current_amps,
          hydro: p.hydro_name
        }));
        
        setCurrentHistory(prev => {
          const updated = [...prev, ...newReadings];
          return updated.slice(-10);
        });
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching predictions:', error);
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch(riskLevel) {
      case 'CRITICAL': return 'status-chip-danger';
      case 'HIGH': return 'status-chip-warning';
      case 'MEDIUM': return 'status-chip-warning';
      case 'LOW': return 'status-chip-accent';
      default: return 'status-chip-success';
    }
  };

  const getRiskBadge = (riskLevel) => {
    const badges = {
      'CRITICAL': '🔴 CRITICAL',
      'HIGH': '🟠 HIGH',
      'MEDIUM': '🟡 MEDIUM',
      'LOW': '🔵 LOW',
      'NORMAL': '🟢 NORMAL'
    };
    return badges[riskLevel] || '⚪ UNKNOWN';
  };

  const getRiskTone = (percent) => {
    if (percent > 70) return 'status-chip-danger';
    if (percent > 40) return 'status-chip-warning';
    return 'status-chip-success';
  };

  if (loading) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">Loading predictions...</div>
      </div>
    );
  }

  if (!predictions || predictions.length === 0) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">
          ⚠️ No data available. Waiting for ESP sensor...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {predictions.map((pred) => {
        const hydroHistory = currentHistory.filter((item) => item.hydro === pred.hydro_name);
        const riskPercent = pred.flood_risk.risk_percentage;

        return (
          <div key={pred.hydro_id} className="soft-section soft-section-inner surface-quiet">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-[#0F172A]">{pred.hydro_name}</h3>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Last update: {new Date(pred.timestamp).toLocaleTimeString()}
                </p>
              </div>
              <div className={`status-chip ${getRiskColor(pred.flood_risk.risk_level)}`}>
                {getRiskBadge(pred.flood_risk.risk_level)}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="stat-card surface-mint">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#0F172A]">Distance</p>
                  <span className={`status-chip ${getRiskTone(riskPercent)}`}>
                    {riskPercent > 70 ? 'Critical' : riskPercent > 40 ? 'Elevated' : 'Stable'}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <p className="text-3xl font-bold tracking-tight text-[#0F172A]">
                    {pred.distance_cm}<span className="ml-1 text-base text-[#64748B]">cm</span>
                  </p>
                  <p className="max-w-[12rem] text-right text-xs leading-5 text-[#64748B]">
                    {pred.flood_risk.message}
                  </p>
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#64748B]">Flood Risk</p>
                  <p className="text-2xl font-bold tracking-tight text-[#0EA5E9]">{riskPercent}%</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="stat-card surface-ice">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#0F172A]">Current</p>
                    <span className={`status-chip ${pred.turbine.is_abnormal ? 'status-chip-danger' : 'status-chip-success'}`}>
                      {pred.turbine.status}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <p className={`text-3xl font-bold tracking-tight ${pred.current_amps > 2.5 ? 'text-[#EF4444] animate-pulse' : 'text-[#0EA5E9]'}`}>
                      {pred.current_amps}<span className="ml-1 text-base text-[#64748B]">A</span>
                    </p>
                    <p className="max-w-[12rem] text-right text-xs leading-5 text-[#64748B]">
                      {pred.turbine.message}
                    </p>
                  </div>
                  {pred.current_amps > 2.5 && (
                    <p className="mt-2 text-xs font-semibold text-[#EF4444]">⚡ SPIKE!</p>
                  )}
                </div>

                <div className="stat-card surface-quiet">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#0F172A]">Current Readings (A)</p>
                    <span className="text-xs text-[#64748B]">{hydroHistory.length} samples</span>
                  </div>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={hydroHistory.length > 0 ? hydroHistory : currentHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="time" tick={false} axisLine={false} tickLine={false} />
                      <YAxis stroke="#94A3B8" tick={{ fontSize: 10 }} domain={[0, 5]} tickCount={5} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '10px' }}
                        formatter={(value) => [`${value} A`, 'Current']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="current" 
                        stroke={pred.current_amps > 2.5 ? "#EF4444" : "#0EA5E9"} 
                        strokeWidth={3}
                        dot={{ r: 3, fill: pred.current_amps > 2.5 ? "#EF4444" : "#0EA5E9" }}
                        activeDot={{ r: 5 }}
                        isAnimationActive={true}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
