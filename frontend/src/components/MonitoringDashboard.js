import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import MapComponent from './MapComponent';
import { format } from 'date-fns';

import RiskMonitor from './RiskMonitor';

import TurbineMonitor from './TurbineMonitor';

const API_BASE = '/api';

export default function MonitoringDashboard() {
  const [projects, setProjects] = useState([]);
  const [selectedHydroId, setSelectedHydroId] = useState(null);
  const [selectedHydroData, setSelectedHydroData] = useState(null);
  const [trends, setTrends] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch projects on load
  useEffect(() => {
    fetchProjects();
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch sensor data when project is selected
  useEffect(() => {
    if (selectedHydroId) {
      fetchSensorData(selectedHydroId);
      fetchTrends(selectedHydroId);
    }
  }, [selectedHydroId]);

  const fetchProjects = async () => {
    try {
      console.log('Fetching projects...');
      const response = await axios.get(`${API_BASE}/hydropower/`);
      console.log('Projects received:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        setProjects(response.data);
        if (response.data.length > 0) {
          setSelectedHydroId(response.data[0].hydro_id);
        }
      } else {
        console.error('Invalid projects data:', response.data);
        setError('Invalid data format from server');
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching projects:', err);
      setError('Failed to load projects. Make sure backend is running on port 8000');
      setLoading(false);
    }
  };

  const fetchSensorData = async (hydroId) => {
    try {
      console.log('Fetching sensor data for hydro:', hydroId);
      const response = await axios.get(`${API_BASE}/sensor-data/${hydroId}/`);
      console.log('Sensor data received:', response.data);
      setSelectedHydroData(response.data);
    } catch (err) {
      console.error('Error fetching sensor data:', err);
    }
  };

  const fetchTrends = async (hydroId) => {
    try {
      const response = await axios.get(`${API_BASE}/sensor-trends/${hydroId}/`);
      console.log('Trends received:', response.data);
      setTrends(response.data || []);
    } catch (err) {
      console.error('Error fetching trends:', err);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/alerts/`);
      console.log('Alerts received:', response.data);
      setAlerts(response.data || []);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    }
  };

  const getStatusBadge = (value, normalMin, normalMax, unit) => {
    if (value === undefined || value === null) {
      return { text: 'No Data', color: 'status-chip-neutral', icon: '?' };
    }
    if (value < normalMin) {
      return { text: 'Below Normal', color: 'status-chip-warning', icon: '▼' };
    } else if (value > normalMax) {
      return { text: 'Above Normal', color: 'status-chip-warning', icon: '▲' };
    } else {
      return { text: 'Normal', color: 'status-chip-success', icon: '●' };
    }
  };

  const SensorCard = ({ title, value, unit, normalMin, normalMax }) => {
    if (value === undefined || value === null) {
      return (
        <div className="stat-card">
          <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
          <p className="text-2xl font-bold text-[#94A3B8]">No Data</p>
        </div>
      );
    }
    const status = getStatusBadge(value, normalMin, normalMax, unit);
    return (
      <div className="stat-card">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
          <span className={`status-chip ${status.color}`}>
            {status.icon} {status.text}
          </span>
        </div>
        <p className="text-2xl font-bold tracking-tight text-[#0F172A]">
          {typeof value === 'number' ? value.toFixed(1) : value}<span className="text-sm text-[#64748B] ml-1">{unit}</span>
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="soft-section soft-section-inner text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0EA5E9]"></div>
          <p className="text-[#64748B]">Loading Trishuli River Basin data...</p>
          <p className="text-xs text-[#94A3B8] mt-2">Make sure backend is running on port 8000</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="soft-section soft-section-inner text-center">
          <p className="mb-2 text-xl font-semibold text-[#DC2626]">⚠️ {error}</p>
          <p className="text-sm">Make sure the backend is running: python manage.py runserver</p>
          <button 
            onClick={() => window.location.reload()} 
            className="surface-button mt-4"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="soft-section soft-section-inner text-center">
          <p className="text-xl mb-2">⚠️ No Projects Found</p>
          <p className="text-sm">Run: python manual_populate.py to populate the database</p>
        </div>
      </div>
    );
  }

  const selectedProject = projects.find(p => p.hydro_id === selectedHydroId);

  return (
    <div className="space-y-6">
      {/* Map and Alert Panel - At the top */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map Section */}
        <div className="map-panel lg:col-span-2">
          <div className="panel-header soft-section-inner pb-0">
            <h3 className="panel-title text-lg">
              🗺️ Trishuli River Basin, Nepal
            </h3>
            <div className="flex items-center space-x-2 text-xs text-[#64748B]">
              <div className="h-2 w-2 rounded-full bg-[#10B981]"></div>
              <span>Upstream</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              <div className="h-2 w-2 rounded-full bg-[#0EA5E9]"></div>
              <span>Downstream</span>
            </div>
          </div>
          <div className="h-[450px] px-5 pb-5 pt-3">
            <MapComponent projects={projects} onSelectHydro={setSelectedHydroId} selectedHydroId={selectedHydroId} />
          </div>
          
          {/* Flow Legend */}
          <div className="border-t border-[#E2E8F0] px-5 py-4">
            <div className="flex items-center justify-center space-x-6 text-xs">
              <div className="flex items-center space-x-2">
                <div className="h-0.5 w-16 bg-gradient-to-r from-[#0EA5E9] to-[#0369A1]"></div>
                <span className="text-[#64748B]">River Flow Direction →</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-3 w-3 rounded-full bg-[#10B981]"></div>
                <span className="text-[#64748B]">Station (Operational)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-3 w-3 rounded-full bg-[#EF4444] animate-pulse"></div>
                <span className="text-[#64748B]">Station (Alert Active)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Alert Panel */}
        <div className="soft-section">
          <div className="panel-header soft-section-inner pb-0">
            <h3 className="panel-title text-lg">
              ⚠️ Alert Panel
            </h3>
            <div className="h-2 w-2 rounded-full bg-[#EF4444] animate-pulse"></div>
          </div>
          <div className="space-y-3 max-h-[450px] overflow-y-auto px-5 pb-5 pt-3">
            {!alerts || alerts.length === 0 ? (
              <div className="py-8 text-center text-[#64748B]">
                <p>✅ No active alerts</p>
                <p className="text-xs mt-2">All systems normal</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div 
                  key={alert.alert_id} 
                  className={`rounded-xl border p-3 ${
                    alert.severity === 'Critical' ? 'border-[#EF4444] bg-[#FEF2F2]' :
                    alert.severity === 'High' ? 'border-[#F97316] bg-[#FFF7ED]' :
                    alert.severity === 'Medium' ? 'border-[#F59E0B] bg-[#FFFBEB]' :
                    'border-[#0EA5E9] bg-[#F0F9FF]'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-sm text-[#0F172A]">{alert.hydro_name || 'Unknown'}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          alert.severity === 'Critical' ? 'bg-[#EF4444]/10 text-[#EF4444]' :
                          alert.severity === 'High' ? 'bg-[#F97316]/10 text-[#F97316]' :
                          'bg-[#F59E0B]/10 text-[#F59E0B]'
                        }`}>
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569]">{alert.message}</p>
                      <p className="text-xs text-[#94A3B8] mt-1">
                        {alert.timestamp ? format(new Date(alert.timestamp), 'MMM dd, HH:mm') : 'Just now'}
                      </p>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${
                      alert.severity === 'Critical' ? 'bg-[#EF4444] animate-pulse' :
                      alert.severity === 'High' ? 'bg-[#F97316]' : 'bg-[#F59E0B]'
                    }`}></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

     
     

      {/* Hydro Selector Dropdown */}
      <div className="soft-section soft-section-inner">
        <label className="block text-sm font-medium text-[#0F172A] mb-3">
          🔽 Select Hydropower Station
        </label>
        <select 
          className="surface-select md:w-96"
          value={selectedHydroId || ''}
          onChange={(e) => setSelectedHydroId(parseInt(e.target.value))}
        >
          {projects.map(project => (
            <option key={project.hydro_id} value={project.hydro_id}>
              {project.hydro_name} ({project.installed_capacity_mw} MW)
              {project.upstream_hydro ? ` ← ${project.upstream_hydro.hydro_name}` : ' ← Upstream Start'}
              {project.downstream_hydro ? ` → ${project.downstream_hydro.hydro_name}` : ' → River End'}
            </option>
          ))}
        </select>
      </div>

      {/* Sensor Data Display */}
      {selectedHydroData && selectedProject && (
        <>
          {/* Station Header with Flow Relationships */}
          <div className="soft-section soft-section-inner">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#0F172A]">{selectedProject.hydro_name}</h2>
                <div className="flex flex-col space-y-1 mt-2 text-sm">
                  {selectedProject.upstream_hydro && (
                    <div className="flex items-center space-x-2 text-[#64748B]">
                      <span>⬆️ Upstream:</span>
                      <span className="text-[#0EA5E9] font-medium">{selectedProject.upstream_hydro.hydro_name}</span>
                      <span className="text-xs">(shares flow + sediment data)</span>
                    </div>
                  )}
                  {selectedProject.downstream_hydro && (
                    <div className="flex items-center space-x-2 text-[#64748B]">
                      <span>⬇️ Downstream:</span>
                      <span className="text-[#10B981] font-medium">{selectedProject.downstream_hydro.hydro_name}</span>
                      <span className="text-xs">(receives flow & predicts surge)</span>
                    </div>
                  )}
                  <div className="text-xs text-[#94A3B8] mt-1">
                    📍 Location: {selectedProject.latitude}, {selectedProject.longitude}
                  </div>
                </div>
              </div>
              <div className={`status-chip ${
                selectedHydroData.plant_status === 'Active' ? 'status-chip-success' :
                selectedHydroData.plant_status === 'Maintenance' ? 'status-chip-warning' :
                'status-chip-danger'
              }`}>
                {selectedHydroData.turbine_status === 'Operational' ? '🟢 Operational' : '⚠️ ' + (selectedHydroData.turbine_status || 'Warning')}
              </div>
            </div>
          </div>

          {/* Operational Variables */}
          <div className="soft-section soft-section-inner">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-[#0F172A]">
              <span className="text-2xl mr-2">⚡</span> Operational Data
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <SensorCard 
                title="Water Inflow" 
                value={selectedHydroData.water_inflow_m3s} 
                unit="m³/s"
                normalMin={150}
                normalMax={350}
              />
              <SensorCard 
                title="Water Outflow" 
                value={selectedHydroData.water_outflow_m3s} 
                unit="m³/s"
                normalMin={140}
                normalMax={320}
              />
              <SensorCard 
                title="Reservoir Level" 
                value={selectedHydroData.reservoir_level_m} 
                unit="%"
                normalMin={40}
                normalMax={85}
              />
              <SensorCard 
                title="Power Generation" 
                value={selectedHydroData.power_generation_mw} 
                unit="MW"
                normalMin={selectedProject.installed_capacity_mw * 0.4}
                normalMax={selectedProject.installed_capacity_mw * 0.9}
              />
              <SensorCard 
                title="Turbine Efficiency" 
                value={selectedHydroData.turbine_efficiency_percent} 
                unit="%"
                normalMin={78}
                normalMax={92}
              />
              <SensorCard 
                title="Gate Opening" 
                value={selectedHydroData.gate_opening_percent} 
                unit="%"
                normalMin={30}
                normalMax={80}
              />
            </div>
          </div>

          {/* Environmental Variables */}
          <div className="soft-section soft-section-inner">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-[#0F172A]">
              <span className="text-2xl mr-2">🌿</span> Environmental Data
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <SensorCard 
                title="Rainfall" 
                value={selectedHydroData.rainfall_mm} 
                unit="mm"
                normalMin={0}
                normalMax={30}
              />
              <SensorCard 
                title="Sediment Load" 
                value={selectedHydroData.sediment_load_ppm} 
                unit="ppm"
                normalMin={0}
                normalMax={400}
              />
              <SensorCard 
                title="Water Temperature" 
                value={selectedHydroData.water_temperature_c} 
                unit="°C"
                normalMin={10}
                normalMax={20}
              />
              <SensorCard 
                title="pH Level" 
                value={selectedHydroData.ph_level} 
                unit=""
                normalMin={6.5}
                normalMax={8.5}
              />
              <SensorCard 
                title="Turbidity" 
                value={selectedHydroData.turbidity_ntu} 
                unit="NTU"
                normalMin={0}
                normalMax={10}
              />
              <SensorCard 
                title="Dissolved Oxygen" 
                value={selectedHydroData.dissolved_oxygen_mgL} 
                unit="mg/L"
                normalMin={5.5}
                normalMax={9}
              />
            </div>
          </div>

          <TurbineMonitor selectedHydroId={selectedHydroId} />

           <RiskMonitor />

          {/* Charts */}
          {trends && trends.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="chart-panel">
                <h3 className="text-sm font-semibold text-[#0F172A] mb-4">📈 Water Flow Trends (Last 24 Hours)</h3>
                <ResponsiveContainer width="100%" height={350}>
                  <ComposedChart data={trends}>
                    <defs>
                      <linearGradient id="flowGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#94A3B8" 
                      tickFormatter={(t) => t ? format(new Date(t), 'HH:mm') : ''}
                    />
                    <YAxis stroke="#94A3B8" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px' }}
                      labelFormatter={(label) => label ? format(new Date(label), 'MMM dd, HH:mm') : ''}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="water_inflow_m3s" 
                      stroke="#0EA5E9" 
                      fill="url(#flowGradient)"
                      name="Inflow (m³/s)"
                      strokeWidth={2}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="water_outflow_m3s" 
                      stroke="#06B6D4" 
                      fill="none"
                      name="Outflow (m³/s)"
                      strokeWidth={2}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-panel">
                <h3 className="text-sm font-semibold text-[#0F172A] mb-4">⚡ Power Generation Trends (Last 24 Hours)</h3>
                <ResponsiveContainer width="100%" height={350}>
                  <ComposedChart data={trends}>
                    <defs>
                      <linearGradient id="powerGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.28}/>
                        <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#94A3B8" 
                      tickFormatter={(t) => t ? format(new Date(t), 'HH:mm') : ''}
                    />
                    <YAxis yAxisId="left" stroke="#0EA5E9" />
                    <YAxis yAxisId="right" orientation="right" stroke="#0F172A" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px' }}
                    />
                    <Legend />
                    <Area 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="power_generation_mw" 
                      stroke="#0EA5E9" 
                      fill="url(#powerGradient)"
                      name="Power (MW)"
                      strokeWidth={2}
                    />
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="turbine_efficiency_percent" 
                      stroke="#0F172A" 
                      name="Efficiency (%)"
                      strokeWidth={2}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
