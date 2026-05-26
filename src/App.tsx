import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Compass, MapPin, Award, Shield, 
  RefreshCw, Layers, Check, Info, Radio, Zap
} from 'lucide-react';
import Feed from './components/Feed';
import Thread from './components/Thread';
import VibeBulletin from './components/VibeBulletin';
import { UserState } from './types';

// Hotspot Preset Coordinates of Ghanaian Universities
const PRESETS = [
  { name: 'University of Ghana (UG Legon)', lat: 5.6508, lng: -0.1870, emoji: '🌲', short: 'UG Legon' },
  { name: 'KNUST (Kumasi Campus)', lat: 6.6745, lng: -1.5716, emoji: '⚡', short: 'KNUST' },
  { name: 'University of Cape Coast (UCC)', lat: 5.1051, lng: -1.2849, emoji: '📚', short: 'UCC' },
  { name: 'Ashesi University (Berekuso)', lat: 5.7600, lng: -0.2195, emoji: '🏛️', short: 'Ashesi' },
  { name: 'UPSA (Professional Studies)', lat: 5.6480, lng: -0.1650, emoji: '💼', short: 'UPSA' },
  { name: 'UDS (Tamale Campus)', lat: 9.4008, lng: -0.8393, emoji: '☀️', short: 'UDS' },
  { name: 'University of Education (Winneba)', lat: 5.3435, lng: -0.6272, emoji: '🎓', short: 'UEW' },
  { name: 'University of Mines & Tech (UMaT)', lat: 5.2981, lng: -1.9961, emoji: '⛏️', short: 'UMaT' },
  { name: 'Univ of Health & Allied Sci (UHAS)', lat: 6.1130, lng: 0.4815, emoji: '🏥', short: 'UHAS' },
  { name: 'Academic City Univ Coll (Haatso)', lat: 5.6989, lng: -0.2117, emoji: '🚀', short: 'AcadCity' },
  { name: 'Central University (Miotso)', lat: 5.7621, lng: 0.0935, emoji: '🏰', short: 'Central' },
  { name: 'Ghana Comm Tech Univ (Tesano)', lat: 5.5947, lng: -0.2241, emoji: '💻', short: 'GCTU' },
  { name: 'Valley View University (Oyibi)', lat: 5.7672, lng: -0.1190, emoji: '🌾', short: 'ValleyView' },
  { name: 'Ho Technical University (HTU)', lat: 6.0967, lng: 0.4631, emoji: '🔧', short: 'HTU' },
  { name: 'Takoradi Technical Univ (TTU)', lat: 4.8989, lng: -1.7702, emoji: '🏗️', short: 'TTU' },
  { name: 'Koforidua Technical Univ (KTU)', lat: 6.1032, lng: -0.2588, emoji: '📈', short: 'KTU' }
];

// Haversine distance calculator
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return parseFloat((R * c).toFixed(2));
}

export default function App() {
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [currentPreset, setCurrentPreset] = useState(PRESETS[0]);
  const [activeTab, setActiveTab] = useState<'feed' | 'radar' | 'vibe' | 'vim_profile'>('feed');
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    message: string;
    type: 'success' | 'info' | 'warning' | 'momo' | 'radar';
    time: string;
  }>>([]);

  const addNotification = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'momo' | 'radar' = 'info'
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newNotif = { id, message, type, time };
    setNotifications(prev => [newNotif, ...prev].slice(0, 5));
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4500);
  };
  
  // Coordinates State
  const [lat, setLat] = useState<number>(PRESETS[0].lat);
  const [lng, setLng] = useState<number>(PRESETS[0].lng);
  const [locationName, setLocationName] = useState<string>(PRESETS[0].name);
  const [usingDeviceLocation, setUsingDeviceLocation] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [liveTracking, setLiveTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  // Search filter radius state (custom range: 1km to 50km)
  const [radius, setRadius] = useState<number>(10); // Default 10km filter radius

  // User State including Karma
  const [userState, setUserState] = useState<UserState>(() => {
    const cached = localStorage.getItem('bigspace_user_state_v2');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error(e);
      }
    }
    return {
      karma: 4120, // Starting default karma
      votedPosts: {},
      votedReplies: {},
      userLocation: {
        lat: PRESETS[0].lat,
        lng: PRESETS[0].lng,
        name: PRESETS[0].name
      }
    };
  });

  // Save state
  useEffect(() => {
    localStorage.setItem('bigspace_user_state_v2', JSON.stringify(userState));
  }, [userState]);

  // Real-time GPS Tracking effect
  useEffect(() => {
    if (!liveTracking) {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        setWatchId(null);
      }
      return;
    }

    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser space.");
      setLiveTracking(false);
      return;
    }

    setGeoLoading(true);
    const id = navigator.geolocation.watchPosition(
      (position) => {
        const userLatitude = position.coords.latitude;
        const userLongitude = position.coords.longitude;
        setLat(userLatitude);
        setLng(userLongitude);
        setUsingDeviceLocation(true);
        setLocationName("Device Live GPS 📡");
        setGeoLoading(false);

        // Update user state location
        setUserState(prev => ({
          ...prev,
          userLocation: {
            lat: userLatitude,
            lng: userLongitude,
            name: "Device Live GPS"
          }
        }));
      },
      (error) => {
        console.error("Watch error:", error);
        alert(`Failed to track GPS real-time: ${error.message}. Returning to local manual preset.`);
        setLiveTracking(false);
        setGeoLoading(false);
        setUsingDeviceLocation(false);
        handleSelectPreset(PRESETS[0]);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    setWatchId(id);

    return () => {
      navigator.geolocation.clearWatch(id);
    };
  }, [liveTracking]);

  // Handle standard manual Geolocation API tracking lookup
  const handleDetectDeviceLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser status.");
      return;
    }

    setLiveTracking(false); // clear active watcher
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLatitude = position.coords.latitude;
        const userLongitude = position.coords.longitude;
        setLat(userLatitude);
        setLng(userLongitude);
        setUsingDeviceLocation(true);
        setLocationName("Your Precise GPS Coordinates 📍");
        setGeoLoading(false);

        // Update user state location
        setUserState(prev => ({
          ...prev,
          userLocation: {
            lat: userLatitude,
            lng: userLongitude,
            name: "Detected Physical Space"
          }
        }));
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert(`Location access denied or timed out (${error.message}). Falling back to virtual campus hotspots!`);
        setGeoLoading(false);
        setUsingDeviceLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Preset swap
  const handleSelectPreset = (preset: typeof PRESETS[0]) => {
    setLiveTracking(false); // stop live tracking when choosing static preset
    setCurrentPreset(preset);
    setLat(preset.lat);
    setLng(preset.lng);
    setLocationName(preset.name);
    setUsingDeviceLocation(false);
    addNotification(`Teleported! Entering local mesh frequency of ${preset.short}. 👩‍🎓📡`, 'radar');

    setUserState(prev => ({
      ...prev,
      userLocation: {
        lat: preset.lat,
        lng: preset.lng,
        name: preset.name
      }
    }));
  };

  // Karma helper
  const handleUpdateKarma = (scoreDiff: number) => {
    setUserState(prev => ({
      ...prev,
      karma: Math.max(0, prev.karma + scoreDiff)
    }));
  };

  // Upvote/Downvote Jodel handler
  const handleVotePost = async (postId: string, type: 'up' | 'down') => {
    const currentVote = userState.votedPosts[postId];
    if (currentVote === type) return; // Prevent double trigger with same vote

    try {
      const res = await fetch(`/api/jodels/${postId}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        setUserState(prev => {
          const updatedVotes = { ...prev.votedPosts, [postId]: type };
          return {
            ...prev,
            votedPosts: updatedVotes
          };
        });

        // Gain/lose minor karma
        handleUpdateKarma(type === 'up' ? 2 : -2);
        addNotification(
          type === 'up' 
            ? "Upvoted anonymously! Local whisper amplified (+2 Vim Karma). 🚀" 
            : "Downvoted anonymously! Local whisper dimmed (-2 Vim Karma).", 
          type === 'up' ? 'success' : 'warning'
        );
      }
    } catch (e) {
      console.error("Failed to vote:", e);
    }
  };

  // Determine avatar icon based on Karma Rank
  const getKarmaAvatarBadge = (karma: number) => {
    if (karma >= 10000) return { emoji: '👑', label: 'Vandal King / Queen' };
    if (karma >= 5000) return { emoji: '🦉', label: 'Campus Star' };
    if (karma >= 2000) return { emoji: '🦌', label: 'Legon Scholar' };
    return { emoji: '🌱', label: 'Freshman' };
  };

  const badge = getKarmaAvatarBadge(userState.karma);

  const getNearestUniversity = (currentLat: number, currentLng: number) => {
    let nearest = PRESETS[0];
    let minDistance = Infinity;
    
    PRESETS.forEach(p => {
      const dist = calculateDistance(currentLat, currentLng, p.lat, p.lng);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = p;
      }
    });

    return { preset: nearest, distance: minDistance };
  };

  const nearestUni = getNearestUniversity(lat, lng);

  return (
    <div className="mesh-gradient min-height-screen flex flex-col p-4 md:p-6 text-white overflow-x-hidden relative" id="app-root-container">
      
      {/* On-screen Notification Center Overlay */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none" id="notification-center-overlay">
        <AnimatePresence>
          {notifications.map((n) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className="pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-white/20 p-4 rounded-xl shadow-2xl flex items-start gap-3 w-full"
              id={`toast-${n.id}`}
            >
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-lg shrink-0">
                <span>{n.type === 'success' ? '✅' : n.type === 'warning' ? '⚠️' : n.type === 'momo' ? '💸' : n.type === 'radar' ? '📡' : '✨'}</span>
              </div>
              <div className="flex-1 col-span-1">
                <p className="text-xs text-white/95 font-semibold leading-relaxed pr-2">{n.message}</p>
                <div className="flex justify-between items-center mt-1 pt-1 border-t border-white/5">
                  <span className="text-[9px] font-mono text-white/40">{n.time}</span>
                  <span className="text-[8px] bg-white/5 px-1 py-0.2 rounded text-amber-300 uppercase tracking-widest font-black">CampusStar 🇬🇭</span>
                </div>
              </div>
              <button 
                onClick={() => setNotifications(prev => prev.filter(notif => notif.id !== n.id))}
                className="text-white/40 hover:text-white font-bold text-xs shrink-0 cursor-pointer p-0.5"
                id={`btn-dismiss-toast-${n.id}`}
              >
                ✕
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main Single-Page Compact Dashboard Wrapper */}
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 flex-1 pb-24">
        
        {/* Custom Compact Header */}
        <header className="glass-card p-4 flex flex-col sm:flex-row justify-between items-center gap-3" id="app-header-block">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center shadow-lg select-none">
              <span className="text-lg font-black text-white">C</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                  CAMPUSSTAR
                </span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/20 uppercase tracking-widest font-black text-amber-300">
                  Ghana 🇬🇭
                </span>
              </div>
              <p className="text-[10px] text-white/50 font-medium">Anonymous University Gossip, Satellite Maps & Vibration Board</p>
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="text-white/40">Vim Level Score:</span>{' '}
            <span className="font-extrabold text-amber-400 font-mono text-xs bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md">
              {badge.emoji} {userState.karma.toLocaleString()}
            </span>
          </div>
        </header>

        {/* Dynamic Nav View Area */}
        <div className="flex-1 flex flex-col gap-5" id="tabbed-viewport">
          <AnimatePresence mode="wait">
            
            {/* View 1: Gossip Feed Tab */}
            {activeTab === 'feed' && (
              <motion.div
                key="feed-tab-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col gap-5"
              >
                {selectedPostId ? (
                  <Thread
                    postId={selectedPostId}
                    userState={userState}
                    onBackToFeed={() => setSelectedPostId(null)}
                    onUpdateKarma={handleUpdateKarma}
                    onVotePost={handleVotePost}
                    addNotification={addNotification}
                  />
                ) : (
                  <Feed
                    userState={userState}
                    userLat={lat}
                    userLng={lng}
                    radius={radius}
                    onSelectPost={setSelectedPostId}
                    onUpdateKarma={handleUpdateKarma}
                    onVotePost={handleVotePost}
                    addNotification={addNotification}
                  />
                )}
              </motion.div>
            )}

            {/* View 2: Radar Tracker Tab */}
            {activeTab === 'radar' && (
              <motion.div
                key="radar-tab-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col gap-5 bg-white/5 p-5 rounded-2xl border border-white/10"
              >
                {/* Visual Locator Controller */}
                <div className="flex flex-col gap-3.5 bg-black/25 p-4 rounded-xl border border-white/5">
                  <div className="flex justify-between items-center border-b border-white/5 pb-2">
                    <span className="text-xs uppercase font-extrabold text-white/50 tracking-wider">📡 Active Latitude / Longitude</span>
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded truncate max-w-[200px]">
                      {locationName}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-[11px] font-mono text-white/60">
                      <span>Lat: {lat.toFixed(5)}</span>
                      <span>Lng: {lng.toFixed(5)}</span>
                    </div>

                    <div className="flex gap-2.5">
                      <button
                        onClick={() => {
                          setLiveTracking(!liveTracking);
                          addNotification(liveTracking ? "Disabled real-time GPS tracking orbit." : "Synchronizing physically with standard GPS satellites... 📡", 'radar');
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          liveTracking
                            ? 'bg-emerald-500 border-emerald-400 text-slate-900 shadow-md shadow-emerald-500/20'
                            : 'bg-white/5 hover:bg-white/10 text-white/80 border-white/10'
                        }`}
                        id="btn-toggle-live-gps"
                      >
                        <Radio className={`w-3.5 h-3.5 ${liveTracking ? 'text-slate-900 animate-pulse' : 'text-slate-400'}`} />
                        {liveTracking ? "Live GPS: ON" : "Watch GPS Status"}
                      </button>

                      <button
                        onClick={() => {
                          handleDetectDeviceLocation();
                          addNotification("Pinging device physical coordinates center for latch! 📍", 'radar');
                        }}
                        disabled={geoLoading}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/15 text-white/90 border border-white/10 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        id="btn-detect-location"
                      >
                        <MapPin className="w-3.5 h-3.5 text-rose-455 animate-bounce" />
                        Sync GPS Once
                      </button>
                    </div>
                  </div>
                </div>

                {/* Radius Sensitivity slider field */}
                <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex flex-col gap-1.5">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-white/50">Vicinity Search Field</span>
                    <span className="text-xs font-black text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
                      🧭 {radius} kilometers
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={radius}
                    onChange={(e) => {
                      const newRadius = parseInt(e.target.value);
                      setRadius(newRadius);
                      addNotification(`Proximity search field expanded to ${newRadius} km vicinity. ✨`, 'radar');
                    }}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-hidden"
                    id="radial-slider-input"
                  />
                  <div className="flex justify-between text-[9px] text-white/30 font-mono mt-0.5">
                    <span>1 km (Hostel gates)</span>
                    <span>15 km (Campus limits)</span>
                    <span>50 km (Across Region)</span>
                  </div>
                </div>

                {/* Satellite Map radar Plotter */}
                <div className="bg-black/35 p-5 rounded-2xl border border-white/5 flex flex-col items-center">
                  <style dangerouslySetInnerHTML={{__html: `
                    @keyframes radar-sweep {
                      0% { transform: rotate(0deg); }
                      100% { transform: rotate(360deg); }
                    }
                    .radar-sweep-line {
                      transform-origin: 110px 110px;
                      animation: radar-sweep 5s linear infinite;
                    }
                  `}} />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 animate-pulse mb-3 self-start flex items-center gap-1">
                    <Radio className="w-3 h-3 text-emerald-400 animate-ping" /> Satellite Beacon Plotter Output
                  </span>

                  <div className="relative w-[220px] h-[220px] rounded-full bg-slate-950 overflow-hidden border border-emerald-500/20 flex items-center justify-center">
                    <svg width="220" height="220" className="absolute inset-0 z-10">
                      <circle cx="110" cy="110" r="100" fill="none" stroke="rgba(16, 185, 129, 0.15)" strokeWidth="1" />
                      <circle cx="110" cy="110" r="70" fill="none" stroke="rgba(16, 185, 129, 0.08)" strokeWidth="1" strokeDasharray="3 3" />
                      <circle cx="110" cy="110" r="40" fill="none" stroke="rgba(16, 185, 129, 0.08)" strokeWidth="1" />
                      <line x1="110" y1="10" x2="110" y2="210" stroke="rgba(16, 185, 129, 0.06)" strokeWidth="1" />
                      <line x1="10" y1="110" x2="210" y2="110" stroke="rgba(16, 185, 129, 0.06)" strokeWidth="1" />
                      <line x1="110" y1="110" x2="110" y2="10" stroke="rgba(16, 185, 129, 0.25)" strokeWidth="2" className="radar-sweep-line" />
                      <circle cx="110" cy="110" r="100" fill="url(#radarSweepGlow2)" className="radar-sweep-line pointer-events-none opacity-20" />
                      <defs>
                        <radialGradient id="radarSweepGlow2" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="transparent" />
                          <stop offset="90%" stopColor="transparent" />
                          <stop offset="100%" stopColor="#10b981" />
                        </radialGradient>
                      </defs>

                      {PRESETS.map((p) => {
                        const dy = (p.lat - lat) * 110.57;
                        const dx = (p.lng - lng) * 111.32 * Math.cos(lat * Math.PI / 180);
                        const distance = Math.sqrt(dx*dx + dy*dy);
                        const maxRadarDistance = radius;
                        const scaleFactor = 100 / maxRadarDistance;
                        const plotDist = distance * scaleFactor;
                        const isInside = distance <= maxRadarDistance;
                        const plotRadius = isInside ? plotDist : 100;
                        const angle = Math.atan2(dy, dx);
                        const cx = 110 + plotRadius * Math.cos(angle);
                        const cy = 110 - plotRadius * Math.sin(angle);
                        const isOrbitCenter = !usingDeviceLocation && currentPreset.name === p.name;

                        return (
                          <g
                            key={p.name}
                            className="cursor-pointer group/node"
                            onClick={() => {
                              handleSelectPreset(p);
                            }}
                          >
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isOrbitCenter ? "10" : "8"}
                              fill="none"
                              stroke={isOrbitCenter ? "rgba(245, 158, 11, 0.6)" : isInside ? "rgba(14, 165, 233, 0.4)" : "rgba(255, 255, 255, 0.1)"}
                              className="opacity-0 group-hover/node:opacity-100 transition-opacity"
                            />
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isOrbitCenter ? "5" : isInside ? "4" : "3"}
                              className={`${
                                isOrbitCenter
                                  ? "fill-amber-400 stroke-amber-200 stroke-1"
                                  : isInside
                                    ? "fill-sky-400 stroke-black animate-pulse"
                                    : "fill-white/25 stroke-transparent"
                              }`}
                            />
                            <title>{p.short} - {distance.toFixed(1)} km away</title>
                          </g>
                        );
                      })}

                      <circle cx="110" cy="110" r="14" className="fill-emerald-500/10 stroke-emerald-500/25 stroke-1 animate-pulse" />
                      <circle cx="110" cy="110" r="4" className="fill-emerald-400 stroke-slate-900 stroke-2" />
                    </svg>

                    <div className="absolute bottom-2 left-3 z-20 text-[7px] text-emerald-400/50 font-mono uppercase tracking-widest leading-none">
                      SCANNING FREQUENCY
                    </div>
                  </div>

                  <div className="w-full mt-4 p-2.5 bg-white/5 rounded-xl border border-white/5 text-center text-xs">
                    <span className="text-white/50">Nearest active node:</span>{' '}
                    <span className="font-extrabold text-white">
                      {nearestUni.preset.emoji} {nearestUni.preset.short}
                    </span>{' '}
                    <span className="text-emerald-450 font-mono font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded ml-1">
                      {nearestUni.distance} km
                    </span>
                  </div>
                </div>

                {/* Campus Orbits presets list */}
                <div className="flex flex-col gap-2 bg-black/25 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">Teleport Manual Orbit Coordinates</span>
                  <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10" id="radar-mesh-presets">
                    {PRESETS.map((p) => {
                      const isActive = !usingDeviceLocation && currentPreset.name === p.name;
                      return (
                        <button
                          key={p.name}
                          onClick={() => handleSelectPreset(p)}
                          className={`flex items-center justify-between p-2.5 rounded-xl text-left border text-xs font-semibold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-amber-500 border-amber-500 text-white'
                              : 'bg-white/5 hover:bg-white/10 text-white/80 border-white/5'
                          }`}
                          id={`preset-btn-${p.short}`}
                        >
                          <span className="truncate">{p.emoji} {p.short}</span>
                          {isActive && <Check className="w-3 h-3 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* View 3: Vibe News Bulletin Tab */}
            {activeTab === 'vibe' && (
              <motion.div
                key="vibe-tab-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col gap-5"
              >
                <VibeBulletin />
              </motion.div>
            )}

            {/* View 4: Vim Hub & Interactive Fields Simulator Tab */}
            {activeTab === 'vim_profile' && (
              <motion.div
                key="vim-profile-tab-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col gap-5"
              >
                {/* Visual Avatar Card */}
                <div className="glass-card p-5 flex items-center gap-4 relative overflow-hidden" id="profile-karma-panel">
                  <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center border border-white/20 text-3xl shadow-md select-none shrink-0">
                    <span>{badge.emoji}</span>
                  </div>

                  <div className="flex-1">
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                      Student Badge: {badge.label}
                    </span>
                    <h2 className="text-xl font-black text-white tracking-tight">
                      Karma Level: {userState.karma.toLocaleString()} Vim
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] bg-indigo-500/30 px-2 py-0.5 rounded-full text-indigo-300 font-extrabold uppercase font-mono">
                        Level {Math.floor(userState.karma / 1000) + 1}
                      </span>
                      <span className="text-[10px] text-white/40">Sensed Near: {currentPreset.short}</span>
                    </div>
                  </div>
                </div>

                {/* CLICKABLE FIELDS SIMULATOR ZONE */}
                <div className="glass-card p-5 flex flex-col gap-4" id="clickable-fields-simulator">
                  <div>
                    <h3 className="text-base font-black text-white tracking-tight uppercase flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
                      Ghanaian University Fields Simulator
                    </h3>
                    <p className="text-xs text-white/50 font-medium mt-0.5">
                      Click the fields below to trigger localized physical campus actions. Each click triggers live system alerts directly onto your screen!
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="mock-fields-grid">
                    
                    {/* Field 1: Auntie Muni Stand */}
                    <button
                      onClick={() => {
                        addNotification("Auntie Muni Stand Field: Ordered GHS 25 Waakye package with egg, sausage, and extra shito! 🍲🌶️ Perfect campus synergy.", "success");
                        handleUpdateKarma(15);
                      }}
                      className="border border-white/10 hover:border-amber-400 bg-white/5 hover:bg-amber-400/5 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-muni-waakye"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">🍲</span>
                        <span className="text-[9px] bg-amber-400/10 border border-amber-400/30 font-bold uppercase text-amber-400 px-2 py-0.5 rounded">
                          +15 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Waakye Hotspot Field</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Click order field at standard student packaging stands near UCC, Legon or GCTU vicinity.
                      </p>
                    </button>

                    {/* Field 2: Momo Alert Field */}
                    <button
                      onClick={() => {
                        addNotification("Momo Alert: Received 300 GHS in pocket funds! Hostel rent security optimized. 📱💰 Balance sync successful.", "momo");
                        handleUpdateKarma(30);
                      }}
                      className="border border-white/10 hover:border-indigo-400 bg-white/5 hover:bg-indigo-400/5 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-momo-topup"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">📱</span>
                        <span className="text-[9px] bg-indigo-400/10 border border-indigo-400/30 font-bold uppercase text-indigo-400 px-2 py-0.5 rounded animate-pulse">
                          +30 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Mobile Money Cashout Field</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Trigger mock student pocket money transfer field from parent/guardian in Accra.
                      </p>
                    </button>

                    {/* Field 3: KNUST Bus Chant Field */}
                    <button
                      onClick={() => {
                        addNotification("KNUST Shuttle Path: 'Conti vs Katanga' traditional battle of vocals active! 🥁⚡ Student chanting is vibrating.", "info");
                        handleUpdateKarma(20);
                      }}
                      className="border border-white/10 hover:border-emerald-400 bg-white/5 hover:bg-emerald-400/10 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-knust-chant"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">🥁</span>
                        <span className="text-[9px] bg-emerald-400/10 border border-emerald-400/30 font-bold uppercase text-emerald-400 px-2 py-0.5 rounded">
                          +20 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Shuttle Terminal Chant Field</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Register voice check with Unity or University Hall traditional chorus councils on Campus.
                      </p>
                    </button>

                    {/* Field 4: UCC Extreme Study Lab */}
                    <button
                      onClick={() => {
                        addNotification("UCC Science Library Field: Pumping coffee & reviewing 500 pages of biochemistry under candles! 🕯️📚 Stress unlocked.", "warning");
                        handleUpdateKarma(25);
                      }}
                      className="border border-white/10 hover:border-rose-400 bg-white/5 hover:bg-rose-450/5 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-ucc-physics"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">📚</span>
                        <span className="text-[9px] bg-rose-400/10 border border-rose-400/30 font-bold uppercase text-rose-455 px-2 py-0.5 rounded">
                          +25 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Cafeteria 3:00AM Reading Field</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Engage heavy academic pressure reviews. UCC standard intensive homework simulation.
                      </p>
                    </button>

                    {/* Field 5: UPSA Gate Fashion check */}
                    <button
                      onClick={() => {
                        addNotification("UPSA Entrance Wardens: Looking absolutely slick inside corporate tie & briefcase check. 👔🔥 Entry granted comfortably.", "success");
                        handleUpdateKarma(15);
                      }}
                      className="border border-white/10 hover:border-amber-500 bg-white/5 hover:bg-amber-500/5 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-upsa-suits"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">👔</span>
                        <span className="text-[9px] bg-amber-500/10 border border-amber-500/30 font-bold uppercase text-amber-500 px-2 py-0.5 rounded">
                          +15 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Corporate Dress Code Field</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Succeed boardroom suit standard inspection checks at student professional entries.
                      </p>
                    </button>

                    {/* Field 6: UG Library Crisps Guard */}
                    <button
                      onClick={() => {
                        addNotification("UG Legon Balme Library Field: BUSTED opening noisy plantain chips! Reading room guard is starting an argument. 🌲🤫 Aura points docked.", "warning");
                        handleUpdateKarma(-5);
                      }}
                      className="border border-white/10 hover:border-red-500 bg-white/5 hover:bg-rose-500/5 p-4 rounded-xl text-left transition-all active:scale-[0.98] cursor-pointer group"
                      id="field-ug-library"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl group-hover:scale-115 duration-200 transition-transform">🤫</span>
                        <span className="text-[9px] bg-red-500/10 border border-red-500/30 font-bold uppercase text-rose-500 px-2 py-0.5 rounded">
                          -5 Vim Karma
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-xs leading-normal">Reading Room Crisps Cracker</h4>
                      <p className="text-[10px] text-white/55 leading-relaxed mt-1">
                        Crack a packet of Ghanaian plantain snaps inside silent zones. Extremely risky!
                      </p>
                    </button>

                  </div>
                </div>

                {/* Secure footer indicators */}
                <div className="glass-card p-4 text-center flex flex-col justify-center items-center" id="platform-auth-foot">
                  <span className="text-[10px] text-white/40 uppercase tracking-widest leading-none">ANONYMOUS CHANNELS ACTIVE</span>
                  <p className="text-[11px] font-bold text-emerald-450 mt-1 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> SECURITY STATUS: ENCRYPTED PORT PERIMETER ACTIVE
                  </p>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* BOTTOM TAB BUTTON NAVIGATION BAR (Placed underneath the fields block) */}
        <nav className="fixed bottom-4 left-4 right-4 z-40 max-w-2xl mx-auto bg-slate-950/85 backdrop-blur-md rounded-2xl border border-white/15 p-2.5 shadow-2xl flex justify-around items-center" id="bottom-tabs-underneath-dock">
          
          {/* Button 1: Feed tab trigger */}
          <button
            onClick={() => {
              setActiveTab('feed');
              addNotification("Opening Campus Star Gossip feed grid... 📣", "info");
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
            id="tab-btn-feed"
          >
            <span className="text-lg leading-none">📣</span>
            <span className="text-[9px] font-extrabold tracking-wide mt-1 uppercase text-center truncate w-full">Gossip Feed</span>
          </button>

          {/* Button 2: Radar Tracker trigger */}
          <button
            onClick={() => {
              setActiveTab('radar');
              addNotification("Radar Calibration Grid mounted. Re-scanning university beacon loops... 📡", "info");
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'radar'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
            id="tab-btn-radar"
          >
            <span className="text-lg leading-none">📡</span>
            <span className="text-[9px] font-extrabold tracking-wide mt-1 uppercase text-center truncate w-full">Radar</span>
          </button>

          {/* Button 3: Vibe news trigger */}
          <button
            onClick={() => {
              setActiveTab('vibe');
              addNotification("Opening AI Vibe News Bulletin. Polishing campus gossip with Gemini... 🔮🤖", "info");
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'vibe'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
            id="tab-btn-vibe"
          >
            <span className="text-lg leading-none">📰</span>
            <span className="text-[9px] font-extrabold tracking-wide mt-1 uppercase text-center truncate w-full">Vibe News</span>
          </button>

          {/* Button 4: Vim Hub trigger */}
          <button
            onClick={() => {
              setActiveTab('vim_profile');
              addNotification("Vim Hub established! Accessing local custom field interactive checks... ⚡", "info");
            }}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'vim_profile'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
            id="tab-btn-profile"
          >
            <span className="text-lg leading-none">⚡</span>
            <span className="text-[9px] font-extrabold tracking-wide mt-1 uppercase text-center truncate w-full">Vim Center</span>
          </button>

        </nav>

      </div>
    </div>
  );
}
