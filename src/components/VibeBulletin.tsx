import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, RefreshCw, LayoutIcon, FileText, Compass, 
  MessageSquare, Hash, Award, HelpCircle, Trophy
} from 'lucide-react';
import { VibeReport } from '../types';

export default function VibeBulletin() {
  const [report, setReport] = useState<VibeReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  const fetchVibeReport = async () => {
    try {
      setLoading(true);
      setLoadingStep(0);
      
      const res = await fetch('/api/ai/vibes-summary', {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Cycling witty loading messages for BigSpace theme
  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingStep(prev => (prev + 1) % 4);
    }, 1800);
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    fetchVibeReport();
  }, []);

  const loadingMessages = [
    "Listening quietly to library crying frequencies...",
    "Scanning cardboard pizza quality indexes...",
    "Estimating overall boba straw acoustic disturbances...",
    "Polishing positive local vibrations via Gemini AI..."
  ];

  return (
    <div className="glass-card p-5 flex flex-col gap-5" id="vibe-bulletin-view">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-base font-black text-white tracking-tight flex items-center gap-1.5 uppercase">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            Vibe News Bulletin
          </h2>
          <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mt-0.5">
            AI-Powered Analysis of Local Conversations
          </p>
        </div>
        
        <button
          onClick={fetchVibeReport}
          disabled={loading}
          id="btn-re-analyze-vibes"
          className="flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/15 disabled:bg-white/5 text-white/90 disabled:text-white/30 border border-white/5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? "Analyzing..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 text-white/50" id="vibes-loading-panel">
          <div className="relative w-12 h-12 mb-4">
            <div className="absolute inset-0 border-4 border-indigo-500/10 rounded-full" />
            <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-xs font-bold text-indigo-300 animate-pulse text-center leading-relaxed">
            {loadingMessages[loadingStep]}
          </p>
          <p className="text-[10px] text-white/30 mt-1.5 font-bold uppercase tracking-wider">Integrating latest whispers...</p>
        </div>
      ) : report ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col gap-4.5"
          id="vibe-report-printed"
        >
          {/* Vibe Status Card */}
          <div className="bg-gradient-to-tr from-indigo-700/50 to-purple-650/50 border border-indigo-500/20 p-4.5 rounded-2xl text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-xl" />
            <span className="text-[9px] font-black uppercase tracking-wider bg-white/10 border border-white/5 px-2 py-0.5 rounded-md" id="report-timestamp">
              Digest: {new Date(report.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <h3 className="text-lg font-black tracking-tight mt-2.5" id="report-vibe-title">
              Current Mood: <span className="text-amber-300">{report.vibe}</span>
            </h3>
            <p className="text-white/85 text-xs font-medium mt-1.5 leading-relaxed" id="report-vibe-summary">
              {report.summary}
            </p>
          </div>

          {/* Hot Trends */}
          <div className="bg-white/3 border border-white/5 p-4 rounded-xl">
            <h4 className="text-[10px] uppercase font-bold text-white/40 tracking-wider flex items-center gap-1.5 mb-2.5 select-none">
              <Hash className="w-3.5 h-3.5 text-white/35" /> Hot Trending Topics
            </h4>
            <div className="flex flex-wrap gap-1.5" id="report-trends-pool">
              {report.trends.map((tag) => (
                <span
                  key={tag}
                  className="bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 text-[11px] font-bold px-2.5 py-1 rounded-full transition-all cursor-default"
                >
                  {tag.startsWith('#') ? tag : `#${tag}`}
                </span>
              ))}
            </div>
          </div>

          {/* Main Bulletin columns */}
          <div className="bg-white/3 border border-white/5 p-4 rounded-xl">
            <h4 className="text-[10px] uppercase font-bold text-white/40 tracking-wider flex items-center gap-1.5 mb-3 select-none">
              <FileText className="w-3.5 h-3.5 text-white/35" /> Dynamic Local Digest
            </h4>
            <div className="flex flex-col gap-3" id="report-points-pool">
              {report.bulletinPoints.map((point, index) => (
                <div key={index} className="flex gap-3 items-start">
                  <div className="w-4.5 h-4.5 rounded-full bg-amber-500/15 border border-amber-500/20 text-amber-300 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    {index + 1}
                  </div>
                  <p className="text-[11.5px] font-medium text-white/80 leading-relaxed pt-0.5">
                    {point}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Featured Quote */}
          {report.funnyQuote && (
            <div className="bg-amber-400/5 rounded-xl p-4 border border-amber-400/10 flex flex-col gap-1.5 relative">
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1 select-none">
                <Award className="w-3.5 h-3.5 text-amber-400" /> Best Local Quote Pick
              </span>
              <p className="text-[11.5px] italic font-medium leading-relaxed text-amber-100 pr-5">
                "{report.funnyQuote}"
              </p>
            </div>
          )}
          
          <div className="text-[8px] text-white/30 font-bold uppercase tracking-wider text-center select-none pt-1">
            *SECURED REAL-TIME SERVER-SIDE GEMINI BROADCAST
          </div>
        </motion.div>
      ) : (
        <div className="text-center py-6 flex flex-col items-center gap-3 text-white/40" id="vibes-fail">
          <HelpCircle className="w-10 h-10 text-white/10" />
          <div>
            <h4 className="font-bold text-white text-sm">No report analyzed yet</h4>
            <p className="text-[11px] text-white/30 leading-relaxed">Let Gemini gather active conversations in this space to print a vibe overview.</p>
          </div>
          <button
            onClick={fetchVibeReport}
            className="mt-1 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg cursor-pointer"
          >
            Run Intelligence Analysis
          </button>
        </div>
      )}
    </div>
  );
}
