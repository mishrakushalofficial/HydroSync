import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function MapComponent({ projects, onSelectHydro, selectedHydroId }) {
  const mapRef = useRef(null);
  const markersRef = useRef({});

  useEffect(() => {
    if (!mapRef.current) {
      // Center on Trishuli River Basin, Nepal
      mapRef.current = L.map('map').setView([27.95, 85.20], 8.5);
      
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(mapRef.current);
      
      console.log('Map initialized');
    }
    
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !projects || projects.length === 0) {
      console.log('Map or projects not ready', { map: !!mapRef.current, projects: projects?.length });
      return;
    }

    console.log('Updating map with projects:', projects);

    // Clear existing markers and lines
    Object.values(markersRef.current).forEach(marker => {
      if (marker) marker.remove();
    });
    markersRef.current = {};

    // Clear existing layers except tile layer
    mapRef.current.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline || layer instanceof L.CircleMarker) {
        mapRef.current.removeLayer(layer);
      }
    });

    // Sort projects by latitude (upstream to downstream)
    const sortedProjects = [...projects].sort((a, b) => b.latitude - a.latitude);
    
    // Draw river connection lines
    const riverPoints = sortedProjects.map(p => [p.latitude, p.longitude]);
    if (riverPoints.length > 1) {
      // Main river line
      L.polyline(riverPoints, {
        color: '#0EA5E9',
        weight: 4,
        opacity: 0.85,
      }).addTo(mapRef.current);
      
      // Add glow effect
      L.polyline(riverPoints, {
        color: '#93C5FD',
        weight: 8,
        opacity: 0.28,
      }).addTo(mapRef.current);
      
      // Add flow direction arrows
      for (let i = 0; i < riverPoints.length - 1; i++) {
        const start = riverPoints[i];
        const end = riverPoints[i + 1];
        const midLat = (start[0] + end[0]) / 2;
        const midLng = (start[1] + end[1]) / 2;
        
        const arrowIcon = L.divIcon({
          html: '<div style="font-size: 16px; color: #0EA5E9; filter: drop-shadow(0 0 6px rgba(14,165,233,.35));">▼</div>',
          iconSize: [16, 16],
          className: 'flow-arrow'
        });
        L.marker([midLat, midLng], { icon: arrowIcon }).addTo(mapRef.current);
      }
    }

    // Add markers for each hydropower project
    projects.forEach(project => {
      const hasAlert = project.alert_count > 0;
      const isSelected = selectedHydroId === project.hydro_id;
      
      const customIcon = L.divIcon({
        html: `<div class="relative">
          <div class="flex h-9 w-9 items-center justify-center rounded-full border-2 ${hasAlert ? 'border-[#EF4444] bg-[#FEF2F2]' : 'border-[#0EA5E9] bg-[#EFF6FF]'} shadow-lg shadow-slate-900/10 transition-all duration-300 ${
            isSelected ? 'scale-110 ring-4 ring-[#0EA5E9]/20' : 'hover:scale-105'
          }">
            <svg class="h-4 w-4 ${hasAlert ? 'text-[#EF4444]' : 'text-[#0EA5E9]'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
          </div>
          ${hasAlert ? '<div class="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#EF4444] animate-ping"></div>' : ''}
          <div class="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-bold ${
            hasAlert ? 'text-[#DC2626]' : 'text-[#0369A1]'
          }">
            ${project.hydro_name.split(' ').slice(0,2).join(' ')}
          </div>
        </div>`,
        iconSize: [32, 48],
        className: 'cursor-pointer'
      });

      const marker = L.marker([project.latitude, project.longitude], { icon: customIcon })
        .addTo(mapRef.current)
        .bindPopup(`
          <div class="min-w-[240px] rounded-xl border border-[#94A3B8]/30 bg-gradient-to-br from-[#E0E5D8] via-[#D2DFCF] to-[#E8DAC2] p-3 text-[#0F172A]">
            <div class="mb-2 text-lg font-bold">🏭 ${project.hydro_name}</div>
            <div class="space-y-1 text-sm">
              <div class="flex justify-between">
                <span class="text-[#64748B]">Current Power:</span>
                <span class="font-bold text-[#0EA5E9]">${project.current_power} MW</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#64748B]">Capacity:</span>
                <span>${project.installed_capacity_mw} MW</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#64748B]">Water Inflow:</span>
                <span>${project.water_inflow} m³/s</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#64748B]">Reservoir Level:</span>
                <span>${project.reservoir_level}%</span>
              </div>
            </div>
            ${project.alert_count > 0 ? '<div class="mt-2 border-t border-[#E2E8F0] pt-2 text-xs text-[#DC2626]">⚠️ ' + project.alert_count + ' Active Alert(s)</div>' : ''}
            <div class="mt-2 text-center text-xs text-[#94A3B8]">Click for detailed data</div>
          </div>
        `);
      
      
      marker.on('click', () => {
        console.log('Marker clicked:', project.hydro_id, project.hydro_name);
        onSelectHydro(project.hydro_id);
      });
      
      markersRef.current[project.hydro_id] = marker;
    });

    // Fit bounds to show all markers
    if (projects.length > 0) {
      const bounds = L.latLngBounds(projects.map(p => [p.latitude, p.longitude]));
      mapRef.current.fitBounds(bounds.pad(0.2));
    }
  }, [projects, onSelectHydro, selectedHydroId]);

  return <div id="map" className="h-full w-full rounded-xl" style={{ background: '#F8FAFC' }} />;
}
