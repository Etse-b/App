import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, ArrowUp, ArrowDown, Send, Sparkles, 
  User, ShieldAlert, Cpu, CornerDownRight, Clock, MapPin, RefreshCw
} from 'lucide-react';
import { Jodel, Reply, UserState } from '../types';
import { COLOR_MAP } from '../utils/colors';

interface ThreadProps {
  postId: string;
  userState: UserState;
  onBackToFeed: () => void;
  onUpdateKarma: (scoreDiff: number) => void;
  onVotePost: (postId: string, type: 'up' | 'down') => void;
  addNotification?: (message: string, type?: 'success' | 'info' | 'warning' | 'momo' | 'radar') => void;
}

export default function Thread({ 
  postId, 
  userState, 
  onBackToFeed, 
  onUpdateKarma,
  onVotePost,
  addNotification
}: ThreadProps) {
  const [post, setPost] = useState<Jodel | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [inviteAi, setInviteAi] = useState(true);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [aiCompanionActive, setAiCompanionActive] = useState(false);

  // Fetch thread details & comments
  const fetchThreadData = async () => {
    try {
      setLoading(true);
      const postRes = await fetch(`/api/jodels/${postId}`);
      const repliesRes = await fetch(`/api/jodels/${postId}/replies`);

      if (postRes.ok && repliesRes.ok) {
        const postData = await postRes.json();
        const repliesData = await repliesRes.json();
        setPost(postData);
        setReplies(repliesData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreadData();
  }, [postId]);

  // Submit dynamic comment
  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !post) return;

    try {
      setSubmittingReply(true);
      const res = await fetch(`/api/jodels/${postId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: replyText, isAi: false })
      });

      if (res.ok) {
        const newReply = await res.json();
        setReplies(prev => [...prev, newReply]);
        setPost(prev => prev ? { ...prev, repliesCount: prev.repliesCount + 1 } : null);
        setReplyText('');
        onUpdateKarma(5); // Karma boost for replying!
        if (addNotification) {
          addNotification("Anonymous reply submitted! +5 Karma acquired. 💬", "success");
        }

        // If 'inviteAi' is checked, trigger Gemini response immediately
        if (inviteAi) {
          triggerAiCompanionReply();
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReply(false);
    }
  };

  // Triggers Gemini to reply dynamically
  const triggerAiCompanionReply = async () => {
    if (!post) return;
    try {
      setAiCompanionActive(true);
      if (addNotification) {
        addNotification("Summoning AI Companion to analyze the gossip thread... 🔮", "info");
      }
      const res = await fetch(`/api/ai/companion-reply/${postId}`, {
        method: 'POST',
      });
      if (res.ok) {
        const newAiReply = await res.json();
        // Append the AI reply
        setReplies(prev => [...prev, newAiReply]);
        setPost(prev => prev ? { ...prev, repliesCount: prev.repliesCount + 1, isAiReplied: true } : null);
        onUpdateKarma(1); // Small karma contribution
        if (addNotification) {
          addNotification("Gemini Companion just spoke in this thread! 🤖✨", "success");
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiCompanionActive(false);
    }
  };

  // Vote replies
  const handleVoteReply = async (replyId: string, type: 'up' | 'down') => {
    const currentVote = userState.votedReplies[replyId];
    if (currentVote === type) return;

    try {
      const res = await fetch(`/api/jodels/${postId}/replies/${replyId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type })
      });

      if (res.ok) {
        setReplies(prev => prev.map(r => {
          if (r.id === replyId) {
            let change = 0;
            if (type === 'up') change = currentVote === 'down' ? 2 : 1;
            if (type === 'down') change = currentVote === 'up' ? -2 : -1;
            return { ...r, votes: r.votes + change };
          }
          return r;
        }));

        userState.votedReplies[replyId] = type;
        onUpdateKarma(type === 'up' ? 1 : -1);
      }
    } catch (err) {
      console.error(err);
    }
  };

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

  // Maps index or special reply tags
  const renderReplierTag = (r: Reply) => {
    if (r.isAi) {
      return (
        <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-indigo-500/20 border border-indigo-400/20 text-indigo-200 font-extrabold rounded-md uppercase tracking-wider">
          <Cpu className="w-2.5 h-2.5" /> AI Space Companion
        </span>
      );
    }
    if (r.replierNumber === 99) {
      return (
        <span className="text-[10px] font-black px-2 py-0.5 bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-md uppercase tracking-wide">
          Campus Bot 🤖
        </span>
      );
    }
    return (
      <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-white/10 text-white/70 rounded-md">
        Replier #{r.replierNumber}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-white/50" id="thread-loading-view">
        <RefreshCw className="w-8 h-8 animate-spin text-amber-500 mb-4" />
        <p className="text-sm font-bold">Retrieving anonymous conversation pool...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="glass-card p-12 text-center flex flex-col items-center justify-center gap-4 text-white/50" id="thread-not-found">
        <ShieldAlert className="w-12 h-12 text-rose-500 animate-bounce" />
        <div>
          <h3 className="font-extrabold text-white text-lg">Whisper Unavailable</h3>
          <p className="text-xs text-white/40 leading-relaxed">
            This space post may have been deleted, archived, or is out of your perimeter.
          </p>
        </div>
        <button 
          onClick={onBackToFeed} 
          className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-lg transition-all border border-white/5 cursor-pointer"
        >
          Return to Feed
        </button>
      </div>
    );
  }

  const hasUpvoted = userState.votedPosts[post.id] === 'up';
  const hasDownvoted = userState.votedPosts[post.id] === 'down';

  return (
    <div className="flex flex-col gap-5" id="thread-container-view">
      
      {/* Back button pill */}
      <button
        id="btn-back-to-feed"
        onClick={onBackToFeed}
        className="self-start flex items-center gap-1.5 text-white/70 hover:text-white font-bold text-xs transition-all py-1.5 px-3.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-full cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Local Feed
      </button>

      {/* Hero Parent Post Card with Matching Left color highlight */}
      <div className="flex rounded-3xl overflow-hidden glass-card relative p-0 border border-white/10" id="thread-parent-post-block">
        <div className={`post-accent ${COLOR_MAP[post.color].bg}`} />
        
        <div className="flex-1 pl-7 pr-4 py-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[10px] text-white/40 font-bold select-none">
            <span className="bg-white/10 px-2.5 py-0.5 rounded text-white/80 border border-white/5 uppercase font-extrabold tracking-wider text-[9px]">
              {post.channel}
            </span>
            <span>•</span>
            <span className="flex items-center gap-0.5 text-white/50">
              <MapPin className="w-2.5 h-2.5" />
              {post.distance} km away
            </span>
            <span>•</span>
            <span className="flex items-center gap-0.5 text-white/50">
              <Clock className="w-2.5 h-2.5" />
              {getRelativeTimeString(post.createdAt)}
            </span>
          </div>

          <p className="text-xl font-bold leading-relaxed text-white break-words pr-2 whitespace-pre-wrap">
            {post.content}
          </p>

          <div className="border-t border-white/5 pt-3 flex items-center justify-between">
            <span className="text-[10px] text-white/30 font-bold tracking-wider uppercase font-mono">
              ANON ID: {post.id}
            </span>
            {post.isAiReplied && (
              <span className="flex items-center gap-1 text-[9px] px-2.5 py-0.5 bg-indigo-500/15 border border-indigo-400/25 text-indigo-350 font-extrabold rounded-full select-none uppercase tracking-widest leading-none">
                <Sparkles className="w-2.5 h-2.5 text-indigo-300" /> AI Coupled
              </span>
            )}
          </div>
        </div>

        {/* Voting block */}
        <div className="w-14 items-center justify-center flex flex-col shrink-0 border-l border-white/5 bg-white/2 select-none">
          <button
            onClick={() => onVotePost(post.id, 'up')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              hasUpvoted 
                ? 'text-emerald-400 bg-white/10' 
                : 'text-white/40 hover:text-emerald-400 hover:bg-white/5'
            }`}
          >
            <ArrowUp className="w-5 h-5 stroke-[2.5]" />
          </button>
          
          <span className={`text-sm font-black tracking-tight my-1 ${
            post.votes > 0 ? 'text-emerald-300 bg-emerald-500/10 px-1 py-0.5 rounded-md' : post.votes < 0 ? 'text-rose-400' : 'text-white/50'
          }`}>
            {post.votes > 0 ? `+${post.votes}` : post.votes}
          </span>

          <button
            onClick={() => onVotePost(post.id, 'down')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              hasDownvoted 
                ? 'text-rose-450 bg-white/10' 
                : 'text-white/40 hover:text-rose-400 hover:bg-white/5'
            }`}
          >
            <ArrowDown className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Discussion status divider */}
      <h3 className="text-[10px] uppercase font-black tracking-widest text-white/40 border-b border-white/5 pb-2 flex items-center gap-1.5 mt-2">
        <CornerDownRight className="w-3.5 h-3.5 text-white/30" /> Local Conversation Pool ({post.repliesCount} whispers)
      </h3>

      {/* List of active comments */}
      <div className="flex flex-col gap-3" id="thread-replies-list">
        {replies.length === 0 ? (
          <div className="glass-card p-6 text-center text-xs text-white/40 font-bold italic" id="replies-empty">
            Absolute silence here. Send a reply to break the local ice!
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {replies.map((reply) => {
              const replyUpvoted = userState.votedReplies[reply.id] === 'up';
              const replyDownvoted = userState.votedReplies[reply.id] === 'down';

              return (
                <motion.div
                  key={reply.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  id={`reply-card-${reply.id}`}
                  className={`flex rounded-2xl glass-card relative p-0 border border-white/10 overflow-hidden ${
                    reply.isAi ? 'border-indigo-400/25 bg-indigo-505/10' : ''
                  }`}
                >
                  <div className="flex-1 pl-5 pr-4 py-4 flex flex-col gap-2">
                    <div className="flex items-center gap-2 select-none">
                      {renderReplierTag(reply)}
                      <span className="text-[10px] text-white/30 font-bold">
                        {getRelativeTimeString(reply.createdAt)}
                      </span>
                    </div>

                    <p className="text-[14px] font-medium leading-relaxed text-white pr-2 break-words">
                      {reply.content}
                    </p>
                  </div>

                  {/* Reply Specific Voting Controls */}
                  <div className="w-12 bg-white/2 border-l border-white/5 flex flex-col items-center justify-center select-none shrink-0">
                    <button
                      onClick={() => handleVoteReply(reply.id, 'up')}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        replyUpvoted ? 'text-emerald-400 bg-white/5' : 'text-white/30 hover:text-emerald-400'
                      }`}
                    >
                      <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                    </button>

                    <span className="text-[10px] font-black text-white/50 text-center my-0.5">
                      {reply.votes}
                    </span>

                    <button
                      onClick={() => handleVoteReply(reply.id, 'down')}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        replyDownvoted ? 'text-rose-455 bg-white/5' : 'text-white/30 hover:text-rose-400'
                      }`}
                    >
                      <ArrowDown className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* AI Typing loading state indicator */}
        {aiCompanionActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex rounded-2xl border border-dashed border-indigo-400/30 bg-indigo-500/5 p-4 gap-3 items-center"
            id="ai-companion-typing-active"
          >
            <div className="w-7 h-7 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div className="flex-1">
              <div className="h-3 w-1/4 bg-white/10 animate-pulse rounded mb-1.5" />
              <div className="h-3.5 w-1/2 bg-white/5 animate-pulse rounded" />
            </div>
          </motion.div>
        )}
      </div>

      {/* Add Anonymous Reply Draft Form */}
      <form 
        onSubmit={handleSubmitReply} 
        id="reply-creation-form"
        className="glass-card p-4.5 flex flex-col gap-3"
      >
        <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-white/40">
          <span>Cast Private Reply</span>
          <span className="font-mono">{replyText.length}/300</span>
        </div>
        
        <div className="flex gap-2.5">
          <input
            type="text"
            placeholder="Draft quiet response to original poster..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            disabled={submittingReply}
            maxLength={300}
            className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/30 focus:outline-hidden focus:border-white/20 focus:bg-white/8 transition-all"
            id="reply-text-input"
          />
          <button
            type="submit"
            disabled={!replyText.trim() || submittingReply}
            className="px-4.5 bg-indigo-550 hover:bg-indigo-600 disabled:opacity-40 text-white font-bold rounded-xl flex items-center justify-center border border-white/5 transition-all active:scale-95 cursor-pointer shrink-0"
            id="reply-submit-button"
            title="Send anonymous reply"
          >
            <Send className="w-4 h-4 text-indigo-150" />
          </button>
        </div>

        {/* AI opt-in companion element inside replies */}
        <div className="flex items-center justify-between border-t border-white/5 pt-2.5">
          <div className="flex items-center gap-1.5 select-none">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span className="text-[11px] font-bold text-white/55">Summon AI Companion Response to thread</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              checked={inviteAi} 
              onChange={(e) => setInviteAi(e.target.checked)}
              className="sr-only peer"
              id="ai-companion-invitation-toggle"
            />
            <div className="w-9 h-5 bg-white/10 rounded-full peer peer-focus:outline-hidden peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-500"></div>
          </label>
        </div>
      </form>
    </div>
  );
}
