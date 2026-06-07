import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ComposedChart, Area
} from 'recharts';

const API_BASE = '/api/intelligence/';

export default function BasinIntelligence() {
  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Simulator parameters
  const [params, setParams] = useState({
    river_stage: 3.2,
    discharge: 250,
    sediment_concentration: 180,
    distance: 12,
    elevation_drop: 45
  });
  
  // Calculated values
  const [velocity, setVelocity] = useState(0);
  const [timeToReach, setTimeToReach] = useState(0);
  const [floodRisk, setFloodRisk] = useState('SAFE');
  const [sedimentRisk, setSedimentRisk] = useState('SAFE');
  const [masterStatus, setMasterStatus] = useState('SAFE');

  const CHANNEL_WIDTH = 40;
  const GAUGE_CIRCUMFERENCE = 251.2;

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    calculatePhysics();
  }, [params]);

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API_BASE}data/`);
      setLogs(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching logs:', error);
      setLoading(false);
    }
  };

  const calculatePhysics = () => {
    const { river_stage, discharge, sediment_concentration, distance, elevation_drop } = params;
    
    const effectiveStage = river_stage > 0.1 ? river_stage : 0.1;
    const slope = elevation_drop / (distance * 1000.0);
    let newVelocity = (discharge / (CHANNEL_WIDTH * effectiveStage)) * (1.0 + 8.0 * Math.sqrt(slope));
    if (newVelocity > 15.0) newVelocity = 15.0;
    
    const effectiveVelocity = newVelocity > 0.05 ? newVelocity : 0.05;
    let newTimeToReach = distance / (effectiveVelocity * 3.6);
    
    setVelocity(newVelocity);
    setTimeToReach(newTimeToReach);
    
    // Flood risk
    let newFloodRisk = 'SAFE';
    if (river_stage >= 4.0 && river_stage < 7.0) newFloodRisk = 'WATCH';
    else if (river_stage >= 7.0 && river_stage < 10.0) newFloodRisk = 'ALARM';
    else if (river_stage >= 10.0) newFloodRisk = 'DANGER';
    setFloodRisk(newFloodRisk);
    
    // Sediment risk
    let newSedimentRisk = 'SAFE';
    if (sediment_concentration >= 500 && sediment_concentration < 1500) newSedimentRisk = 'WATCH';
    else if (sediment_concentration >= 1500 && sediment_concentration < 3000) newSedimentRisk = 'ALARM';
    else if (sediment_concentration >= 3000) newSedimentRisk = 'DANGER';
    setSedimentRisk(newSedimentRisk);
    
    // Master status
    const weights = { SAFE: 0, WATCH: 1, ALARM: 2, DANGER: 3 };
    const maxWeight = Math.max(weights[newFloodRisk], weights[newSedimentRisk]);
    if (maxWeight === 0) setMasterStatus('SAFE');
    else if (maxWeight === 1) setMasterStatus('WATCH');
    else if (maxWeight === 2) setMasterStatus('ALARM');
    else setMasterStatus('DANGER');
  };

  const handleSliderChange = (name, value) => {
    setParams(prev => ({ ...prev, [name]: parseFloat(value) }));
  };

  const saveSnapshot = async () => {
    setSaving(true);
    try {
      const payload = {
        river_stage: params.river_stage,
        discharge: params.discharge,
        sediment_concentration: params.sediment_concentration,
        distance: params.distance,
        elevation_drop: params.elevation_drop,
        velocity: velocity,
        time_to_reach: timeToReach,
        flood_risk: floodRisk,
        sediment_risk: sedimentRisk,
        status: masterStatus
      };
      
      const response = await axios.post(`${API_BASE}save/`, payload);
      if (response.data.status === 'success') {
        fetchLogs(); // Refresh logs
      }
    } catch (error) {
      console.error('Error saving:', error);
    }
    setSaving(false);
  };

  const deleteLog = async (id) => {
    try {
      await axios.delete(`${API_BASE}delete/${id}/`);
      fetchLogs();
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      SAFE: 'text-green-600 bg-green-50',
      WATCH: 'text-yellow-600 bg-yellow-50',
      ALARM: 'text-orange-600 bg-orange-50',
      DANGER: 'text-red-600 bg-red-50'
    };
    return colors[status] || 'text-gray-600 bg-gray-50';
  };

  const getGaugeFill = (value, max) => {
    const percent = Math.min(1.0, value / max);
    return GAUGE_CIRCUMFERENCE * (1 - percent);
  };

  const GaugeCircle = ({ value, max, label, unit, color }) => {
    const offset = getGaugeFill(value, max);
    return (
      <div className="text-center">
        <div className="relative inline-block">
          <svg className="w-32 h-32" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#E2E8F0" strokeWidth="8" />
            <circle 
              cx="50" cy="50" r="40" fill="none" 
              stroke={color} strokeWidth="8" 
              strokeDasharray={GAUGE_CIRCUMFERENCE}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-[#0F172A]">{value.toFixed(1)}</span>
            <span className="text-xs text-[#64748B]">{unit}</span>
          </div>
        </div>
        <p className="text-sm font-medium text-[#0F172A] mt-2">{label}</p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0EA5E9]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Master Status Card */}
      <div className={`bg-white rounded-xl shadow-sm border p-6 ${
        masterStatus === 'SAFE' ? 'border-green-200' :
        masterStatus === 'WATCH' ? 'border-yellow-200' :
        masterStatus === 'ALARM' ? 'border-orange-200' : 'border-red-200'
      }`}>
        <div className="text-center">
          <p className="text-sm text-[#64748B]">MASTER EMERGENCY STATUS</p>
          <h2 className={`text-4xl font-bold mt-2 ${
            masterStatus === 'SAFE' ? 'text-green-600' :
            masterStatus === 'WATCH' ? 'text-yellow-600' :
            masterStatus === 'ALARM' ? 'text-orange-600' : 'text-red-600'
          }`}>{masterStatus}</h2>
          <p className="text-sm text-[#64748B] mt-2">
            {masterStatus === 'SAFE' && 'All parameters are within normal operational envelopes.'}
            {masterStatus === 'WATCH' && 'Elevated indicators detected. Standard alert warnings active.'}
            {masterStatus === 'ALARM' && 'High danger threshold violated. Immediate attention required.'}
            {masterStatus === 'DANGER' && 'CRITICAL SITUATION! Emergency protocols activated.'}
          </p>
        </div>
      </div>

      {/* Gauges Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <GaugeCircle 
            value={params.river_stage} max={15} label="River Stage" unit="m"
            color={floodRisk === 'SAFE' ? '#10B981' : floodRisk === 'WATCH' ? '#F59E0B' : floodRisk === 'ALARM' ? '#F97316' : '#EF4444'}
          />
          <div className="mt-3 text-center">
            <span className={`text-sm font-medium px-2 py-1 rounded-full ${getStatusColor(floodRisk)}`}>
              {floodRisk}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <GaugeCircle 
            value={params.sediment_concentration} max={5000} label="Sediment SSC" unit="mg/L"
            color={sedimentRisk === 'SAFE' ? '#10B981' : sedimentRisk === 'WATCH' ? '#F59E0B' : sedimentRisk === 'ALARM' ? '#F97316' : '#EF4444'}
          />
          <div className="mt-3 text-center">
            <span className={`text-sm font-medium px-2 py-1 rounded-full ${getStatusColor(sedimentRisk)}`}>
              {sedimentRisk}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <GaugeCircle 
            value={timeToReach} max={12} label="Time to Reach" unit={timeToReach >= 1 ? "hrs" : "min"}
            color="#818CF8"
          />
          <div className="mt-3 text-center">
            <p className="text-xs text-[#64748B]">Velocity: {velocity.toFixed(2)} m/s</p>
            <p className="text-xs text-[#64748B]">Distance: {params.distance} km</p>
          </div>
        </div>
      </div>

      {/* Controls Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sliders */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-[#0F172A]">Simulator Parameters</h3>
            <button 
              onClick={() => setParams({ river_stage: 3.2, discharge: 250, sediment_concentration: 180, distance: 12, elevation_drop: 45 })}
              className="px-3 py-1 text-sm bg-[#F1F5F9] text-[#64748B] rounded-lg hover:bg-[#E2E8F0]"
            >
              Reset
            </button>
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-sm text-[#64748B] mb-1">
                <span>River Stage (Depth)</span>
                <span>{params.river_stage.toFixed(1)} m</span>
              </div>
              <input type="range" min="0.5" max="15" step="0.1" value={params.river_stage}
                onChange={(e) => handleSliderChange('river_stage', e.target.value)}
                className="w-full h-2 bg-[#E2E8F0] rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-[#64748B] mb-1">
                <span>Water Discharge Rate</span>
                <span>{params.discharge.toFixed(0)} m³/s</span>
              </div>
              <input type="range" min="10" max="2000" step="10" value={params.discharge}
                onChange={(e) => handleSliderChange('discharge', e.target.value)}
                className="w-full h-2 bg-[#E2E8F0] rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-[#64748B] mb-1">
                <span>Suspended Sediment Concentration</span>
                <span>{params.sediment_concentration.toFixed(0)} mg/L</span>
              </div>
              <input type="range" min="10" max="5000" step="10" value={params.sediment_concentration}
                onChange={(e) => handleSliderChange('sediment_concentration', e.target.value)}
                className="w-full h-2 bg-[#E2E8F0] rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-[#64748B] mb-1">
                <span>Downstream Distance</span>
                <span>{params.distance.toFixed(0)} km</span>
              </div>
              <input type="range" min="1" max="50" step="1" value={params.distance}
                onChange={(e) => handleSliderChange('distance', e.target.value)}
                className="w-full h-2 bg-[#E2E8F0] rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-[#64748B] mb-1">
                <span>Elevation Drop</span>
                <span>{params.elevation_drop.toFixed(0)} m</span>
              </div>
              <input type="range" min="2" max="300" step="1" value={params.elevation_drop}
                onChange={(e) => handleSliderChange('elevation_drop', e.target.value)}
                className="w-full h-2 bg-[#E2E8F0] rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <button 
              onClick={saveSnapshot} disabled={saving}
              className="w-full py-2 bg-[#0EA5E9] text-white rounded-lg font-medium hover:bg-[#0369A1] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Log Telemetry Snapshot'}
            </button>
          </div>
        </div>

        {/* Recent Logs Table */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-[#0F172A]">Recent Telemetry Logs</h3>
            <button onClick={fetchLogs} className="text-xs text-[#0EA5E9] hover:underline">Refresh</button>
          </div>
          
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#E2E8F0]">
                  <th className="text-left py-2 text-[#64748B] font-medium">Time</th>
                  <th className="text-left py-2 text-[#64748B] font-medium">Stage</th>
                  <th className="text-left py-2 text-[#64748B] font-medium">SSC</th>
                  <th className="text-left py-2 text-[#64748B] font-medium">Time</th>
                  <th className="text-left py-2 text-[#64748B] font-medium">Status</th>
                  <th className="text-left py-2 text-[#64748B] font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 10).map((log) => (
                  <tr key={log.id} className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC]">
                    <td className="py-2 text-[#0F172A] font-mono text-xs">{log.timestamp.split(' ')[1]}</td>
                    <td className="py-2">{log.river_stage.toFixed(1)} m</td>
                    <td className="py-2">{log.sediment_concentration.toFixed(0)} mg/L</td>
                    <td className="py-2">{log.time_to_reach.toFixed(1)} hrs</td>
                    <td className="py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2">
                      <button onClick={() => deleteLog(log.id)} className="text-red-400 hover:text-red-600">
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Trend Chart */}
      {logs.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-[#E2E8F0] p-5">
          <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Telemetry Trends</h3>
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={logs.slice().reverse()}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="timestamp" stroke="#64748B" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="left" stroke="#0EA5E9" label={{ value: 'Stage (m)', angle: -90, position: 'insideLeft', fill: '#0EA5E9' }} />
              <YAxis yAxisId="right" orientation="right" stroke="#818CF8" label={{ value: 'SSC (mg/L)', angle: 90, position: 'insideRight', fill: '#818CF8' }} />
              <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px' }} />
              <Legend />
              <Area yAxisId="left" type="monotone" dataKey="river_stage" stroke="#0EA5E9" fill="#0EA5E9" fillOpacity={0.1} name="River Stage (m)" />
              <Line yAxisId="right" type="monotone" dataKey="sediment_concentration" stroke="#818CF8" name="Sediment (mg/L)" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}