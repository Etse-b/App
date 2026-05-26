export type JodelColor = 'orange' | 'teal' | 'coral' | 'blue' | 'green' | 'yellow' | 'purple';

export interface Jodel {
  id: string;
  content: string;
  color: JodelColor;
  createdAt: string;
  votes: number;
  repliesCount: number;
  channel: string;
  distance: number; // in km
  userLatitude?: number;
  userLongitude?: number;
  isAiReplied?: boolean;
}

export interface Reply {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
  votes: number;
  replierNumber: number; // 0 for OP, 1 for Replier 1, 2 for Replier 2, etc.
  isAi?: boolean;
}

export interface VibeReport {
  timestamp: string;
  vibe: string; // Chill, Chaotic, Wholesome, Anxious, Witty
  summary: string;
  trends: string[];
  bulletinPoints: string[];
  funnyQuote: string;
}

export interface UserState {
  karma: number;
  votedPosts: Record<string, 'up' | 'down' | null>;
  votedReplies: Record<string, 'up' | 'down' | null>;
  userLocation: {
    lat: number;
    lng: number;
    name: string;
  };
}
