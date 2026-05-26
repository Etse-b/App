import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowUp, ArrowDown, MessageCircle, Sparkles, Send, 
  MapPin, CheckCircle, Search, HelpCircle, RefreshCw, AlertTriangle
} from 'lucide-react';
import { Jodel, JodelColor, UserState } from '../types';
import { COLOR_MAP, CHANNELS } from '../utils/colors';

interface FeedProps {
  userState: UserState;
  onSelectPost: (id: string) => void;
  onUpdateKarma: (scoreDiff: number) => void;
  onVotePost: (postId: string, type: 'up' | 'down') => void;
  userLat: number;
  userLng: number;
  radius: number;
  addNotification?: (message: string, type?: 'success' | 'info' | 'warning' | 'momo' | 'radar') => void;
}

export default function Feed({ 
  userState, 
  onSelectPost, 
  onUpdateKarma,
  onVotePost,
  userLat,
  userLng,
  radius,
  addNotification
}: FeedProps) {
  const [jodels, setJodels] = useState<Jodel[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<'newest' | 'discussed' | 'votes'>('newest');
  const [channel, setChannel] = useState<string>('#all');
  const [distanceMode, setDistanceMode] = useState<'any' | 'very_close' | 'close' | 'far'>('any');
  const [searchQuery, setSearchQuery] = useState('');

  // Post creation state
  const [isCreating, setIsCreating] = useState(false);
  const [postText, setPostText] = useState('');
  const [postColor, setPostColor] = useState<JodelColor>('orange');
  const [postChannel, setPostChannel] = useState<string>('#casual');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);

  // Fetch Jodels
  const fetchJodels = async () => {
    try {
       setLoading(true);
       const queryParams = new URLSearchParams({
         sort,
         channel,
         lat: userLat.toString(),
         lng: userLng.toString(),
         radius: radius.toString()
       });
       if (distanceMode !== 'any') {
         queryParams.append('distanceMode', distanceMode);
       }
 
       const res = await fetch(`/api/jodels?${queryParams.toString()}`);
       if (res.ok) {
         const data = await res.json();
         setJodels(data);
       }
     } catch (error) {
       console.error("Error fetching jodels:", error);
     } finally {
       setLoading(false);
     }
   };
 
   useEffect(() => {
     fetchJodels();
   }, [sort, channel, distanceMode, userLat, userLng, radius]);

  // Handle post creation submit
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim()) return;

    try {
      const response = await fetch('/api/jodels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: postText,
          color: postColor,
          channel: postChannel,
          lat: userLat,
          lng: userLng
        }),
      });

      if (response.ok) {
        const newPost = await response.json();
        setJodels(prev => [newPost, ...prev]);
        setPostText('');
        setAiFeedback(null);
        setIsCreating(false);
        onUpdateKarma(10); // Gain karma for posting!
        if (addNotification) {
          addNotification(`Anonymous whisper broadcasted to ${postChannel}! +10 Karma earned. 📣`, 'success');
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // AI Assistant tagger within creator
  const handleAiTagAndClean = async () => {
    if (!postText.trim()) return;
    try {
      setAiLoading(true);
      setAiFeedback(null);
      const res = await fetch('/api/ai/clean-and-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: postText })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.isSafe === false) {
          setAiFeedback(`⚠️ ${data.feedback}`);
          if (addNotification) {
            addNotification(`Gemini Content Warning: ${data.feedback}`, 'warning');
          }
        } else {
          // Combine clean text with auto-suggested tags
          let formatted = data.cleanText;
          if (data.tags && data.tags.length > 0) {
            formatted += `\n\n${data.tags.join(' ')}`;
          }
          setPostText(formatted);
          setAiFeedback(`✨ Polished! ${data.feedback}`);
          if (addNotification) {
            addNotification(`Whisper polished by Gemini AI! Auto-formatted tags added. ✨`, 'success');
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  // Filter jodels based on query
  const searchedJodels = jodels.filter(j => 
    j.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.channel.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRelativeTimeString = (isoString: string) => {
    const postTime = new Date(isoString).getTime();
    const now = Date.now();
    const diffMs = now - postTime;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return `${diffDay}d ago`;
  };

  return (
    <div className="flex flex-col gap-6" id="feed-root-view">
      {/* Search & Location Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between glass-card p-4 rounded-xl" id="search-filter-panel">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
          <input
            type="text"
            placeholder="Search campus thoughts or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 glass-input text-sm text-white placeholder-white/30"
            id="feed-search-input"
          />
        </div>

        <div className="flex gap-2 items-center w-full md:w-auto overflow-x-auto pb-1 md:pb-0" id="distance-selection-panel">
          <span className="text-white/60 text-xs font-medium flex items-center gap-1 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-white/40" /> Filter Distance:
          </span>
          {(['any', 'very_close', 'close', 'far'] as const).map((dm) => (
            <button
              key={dm}
              id={`btn-distance-${dm}`}
              onClick={() => setDistanceMode(dm)}
              className={`text-xs px-2.5 py-1 rounded-full border border-white/10 transition-all shrink-0 capitalize ${
                distanceMode === dm
                  ? 'bg-amber-500 border-amber-500 text-white font-bold shadow-md'
                  : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              {dm === 'any' ? 'Omnipresent' : dm.replace('_', ' ')}
            </button>
          ))}
          <button 
            id="refresh-feed-button"
            onClick={fetchJodels} 
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 active:rotate-90 transition-all ml-1 shrink-0 cursor-pointer"
            title="Refresh Feed"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Write Jodel Trigger Card */}
      <AnimatePresence mode="wait">
        {!isCreating ? (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            id="jodel-trigger-card"
            onClick={() => setIsCreating(true)}
            className="bg-amber-500 hover:bg-amber-600 cursor-pointer text-white p-5 rounded-xl shadow-md flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 rounded-lg group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5 text-amber-100" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-amber-50 leading-tight">Got campus gossip?</h3>
                <p className="text-sm text-yellow-100">Post anonymously of what is happening around you right now.</p>
              </div>
            </div>
            <Send className="w-5 h-5 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onSubmit={handleCreatePost}
            id="jodel-creator-form"
            className="glass-card p-6 rounded-xl flex flex-col gap-4 relative overflow-hidden"
          >
            {/* Live Color Strip Accent */}
            <div className={`absolute top-0 left-0 right-0 h-2.5 ${COLOR_MAP[postColor].bg}`} />

            <div className="flex justify-between items-center pt-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white/50">Draft your local whisper</span>
              <button 
                type="button" 
                onClick={() => setIsCreating(false)}
                className="text-xs py-1 px-2.5 rounded-lg text-white/60 hover:bg-white/10 font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {/* Post content textarea */}
            <div className="relative">
              <textarea
                placeholder="Share a thought, ask a secret question, confession or spread localized positive vibes..."
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                maxLength={300}
                rows={4}
                className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-hidden focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                id="jodel-creation-textarea"
              />
              <span className="absolute bottom-3 right-3 text-[10px] font-bold text-white/40 font-mono">
                {postText.length}/300
              </span>
            </div>

            {/* AI Assistant Helpers */}
            <div className="flex flex-col gap-2">
              <div className="flex gap-2 items-center">
                <button
                  type="button"
                  onClick={handleAiTagAndClean}
                  disabled={aiLoading || !postText.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-500/30 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-xs font-bold transition-colors cursor-pointer"
                  id="btn-ai-clean-and-tag"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  {aiLoading ? "Gemini polishing..." : "Polish & Tag with Gemini"}
                </button>
              </div>
              {aiFeedback && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white/80 font-medium leading-relaxed"
                >
                  {aiFeedback}
                </motion.div>
              )}
            </div>

            {/* Color picker & Channel settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center border-t border-white/10 pt-4">
              {/* Color select bubbles */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-white/40 uppercase tracking-wide">Background Accent</span>
                <div className="flex gap-2.5 flex-wrap">
                  {(Object.keys(COLOR_MAP) as JodelColor[]).map((col) => (
                    <button
                      key={col}
                      type="button"
                      id={`color-bubble-${col}`}
                      onClick={() => setPostColor(col)}
                      className={`w-6 h-6 rounded-full ${COLOR_MAP[col].bg} relative transition-transform ${
                        postColor === col ? 'scale-125 ring-2 ring-white/60 ring-offset-2 ring-offset-slate-900 shadow-md' : 'hover:scale-110'
                      }`}
                      title={COLOR_MAP[col].name}
                    >
                      {postColor === col && (
                        <div className="absolute inset-0 m-auto w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tag/Channel picker dropdown */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-white/40 uppercase tracking-wide">Publish Channel</span>
                <select
                  value={postChannel}
                  onChange={(e) => setPostChannel(e.target.value)}
                  className="w-full bg-slate-950/80 border border-white/15 text-white/90 text-xs rounded-lg px-3 py-2 font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500 transition-colors cursor-pointer"
                  id="post-channel-selector"
                >
                  {CHANNELS.filter(c => c.tag !== '#all').map(c => (
                    <option key={c.tag} value={c.tag} className="bg-slate-900 text-white">
                      {c.tag} — {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={!postText.trim()}
              className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
              id="submit-jodel-btn"
            >
              <Send className="w-4 h-4" /> Scatter Anonymous Whisper (+10 Karma)
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Categories Horizontal Scrolling bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-white/10" id="category-scroller">
        {CHANNELS.map((ch) => (
          <button
            key={ch.tag}
            id={`tab-channel-${ch.tag.replace('#', '')}`}
            onClick={() => setChannel(ch.tag)}
            className={`text-xs px-3.5 py-2 rounded-full shrink-0 font-bold transition-all shadow-xs border ${
              channel === ch.tag
                ? 'bg-amber-500 border-amber-500 text-white shadow-md'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/85'
            }`}
            title={ch.desc}
          >
            {ch.tag === '#all' ? '🌍 All Channels' : ch.tag}
          </button>
        ))}
      </div>

      {/* Sort selection tabs: Newer vs Discussed vs High Score */}
      <div className="flex bg-black/40 border border-white/10 p-1 rounded-xl" id="feed-sorting-tabs">
        {(['newest', 'discussed', 'votes'] as const).map((sorting) => (
          <button
            key={sorting}
            id={`btn-sort-${sorting}`}
            onClick={() => setSort(sorting)}
            className={`flex-1 text-center text-xs py-2 rounded-lg font-bold uppercase tracking-wider transition-all select-none cursor-pointer ${
              sort === sorting
                ? 'bg-white/15 text-white shadow-md'
                : 'text-white/40 hover:text-white/60'
            }`}
          >
            {sorting === 'newest' ? '🔥 New' : sorting === 'discussed' ? '💬 Highly Discussed' : '🏆 Top Voted'}
          </button>
        ))}
      </div>

      {/* Feed List Output */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400" id="feed-loading-view">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-sm font-medium">Listening to active campus frequency...</p>
        </div>
      ) : searchedJodels.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-4 text-white/60" id="feed-empty-view">
          <HelpCircle className="w-12 h-12 text-white/30" />
          <div>
            <h4 className="font-bold text-white text-lg">Silence on this frequency</h4>
            <p className="text-sm text-white/40 max-w-sm mt-1">
              No anonymous posts fit this filter scope of {channel}. Be the fire starter and create the first Jodel!
            </p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
          >
            Create Whisper (+10 karma)
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4" id="feed-posts-container">
          {searchedJodels.map((jodel, index) => {
            const hasUpvoted = userState.votedPosts[jodel.id] === 'up';
            const hasDownvoted = userState.votedPosts[jodel.id] === 'down';

            return (
              <motion.div
                key={jodel.id}
                id={`jodel-card-${jodel.id}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.5) }}
                className="flex rounded-2xl overflow-hidden glass-card glass-card-hover transition-all group relative duration-300"
              >
                {/* Left Colored Accent Block matching Frosted Glass specs */}
                <div className={`w-3 shrink-0 ${COLOR_MAP[jodel.color].bg}`} />

                {/* Main clickable post container */}
                <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                  <div 
                    onClick={() => onSelectPost(jodel.id)}
                    className="cursor-pointer flex-1 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2 text-[10px] text-white/40 font-bold select-none">
                      <span className="bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-md text-white/80 border border-white/10 transition-colors">
                        {jodel.channel}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5" />
                        {jodel.distance} km away
                      </span>
                      <span>•</span>
                      <span>{getRelativeTimeString(jodel.createdAt)}</span>
                    </div>

                    <p className="text-[15px] font-semibold leading-relaxed text-white pr-6 break-words whitespace-pre-wrap">
                      {jodel.content}
                    </p>
                  </div>

                  {/* Comments and AI indicators */}
                  <div className="border-t border-white/10 pt-3.5 flex items-center justify-between">
                    <button
                      id={`btn-comments-trigger-${jodel.id}`}
                      onClick={() => onSelectPost(jodel.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-white/60 hover:text-white transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 text-white/40" />
                      <span>{jodel.repliesCount} anonymous replies</span>
                    </button>

                    {jodel.isAiReplied && (
                      <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 font-extrabold rounded-full animate-pulse select-none">
                        <Sparkles className="w-3 h-3 text-indigo-400" /> AI Interacted
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Voting controls Block */}
                <div className="w-14 items-center justify-center flex flex-col shrink-0 border-l border-white/10 bg-black/15 select-none">
                  <button
                    id={`post-${jodel.id}-vote-up`}
                    onClick={() => onVotePost(jodel.id, 'up')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      hasUpvoted 
                        ? 'text-emerald-400 bg-emerald-500/10' 
                        : 'text-white/40 hover:text-emerald-400 hover:bg-white/5'
                    }`}
                    title="Upvote Jodel (+1 score)"
                  >
                    <ArrowUp className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <span className={`text-sm font-black tracking-tight my-1.5 ${
                    jodel.votes > 0 ? 'text-emerald-400 font-black' : jodel.votes < 0 ? 'text-rose-400 font-black' : 'text-white/40'
                  }`}>
                    {jodel.votes}
                  </span>

                  <button
                    id={`post-${jodel.id}-vote-down`}
                    onClick={() => onVotePost(jodel.id, 'down')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      hasDownvoted 
                        ? 'text-rose-400 bg-rose-500/10' 
                        : 'text-white/40 hover:text-rose-400 hover:bg-white/5'
                    }`}
                    title="Downvote Jodel (-1 score)"
                  >
                    <ArrowDown className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
