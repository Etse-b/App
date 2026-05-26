import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// -----------------------------------------------------------------------------
// Shared Jodel & Reply Types on Server (matching client types)
// -----------------------------------------------------------------------------
type JodelColor = 'orange' | 'teal' | 'coral' | 'blue' | 'green' | 'yellow' | 'purple';

interface Jodel {
  id: string;
  content: string;
  color: JodelColor;
  createdAt: string; // ISO String
  votes: number;
  repliesCount: number;
  channel: string;
  distance: number; // Simulated base distance offset
  userLatitude?: number;
  userLongitude?: number;
  isAiReplied?: boolean;
}

interface Reply {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
  votes: number;
  replierNumber: number; // 0 for OP, 1 for Replier 1, etc.
  isAi?: boolean;
}

// -----------------------------------------------------------------------------
// In-Memory Database (Pre-populated for instant campus environment)
// -----------------------------------------------------------------------------
const COLORS: JodelColor[] = ['orange', 'teal', 'coral', 'blue', 'green', 'yellow', 'purple'];

const INITIAL_JODELS: Jodel[] = [
  {
    id: "j-1",
    content: "The waakye queue at Legon Night Market is currently longer than the lines for voter registration. Chale, help a hungry final year student with momo 😭🍛.",
    color: "teal",
    createdAt: new Date(Date.now() - 5 * 60000).toISOString(), // 5 mins ago
    votes: 42,
    repliesCount: 3,
    channel: "#casual",
    distance: 0.2,
    userLatitude: 5.6508,
    userLongitude: -0.1870,
    isAiReplied: false,
  },
  {
    id: "j-2",
    content: "Katanga and Unity (Conti) boys putting aside their dispute for once just to chase the same shuttle from Commercial Area to Engineering block. Absolute legends inside Kumasi! 😂🚌",
    color: "orange",
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(), // 25 mins ago
    votes: 89,
    repliesCount: 3,
    channel: "#campus",
    distance: 1.4,
    userLatitude: 6.6745,
    userLongitude: -1.5716,
    isAiReplied: true,
  },
  {
    id: "j-3",
    content: "To the UPSA student who smiled at me during the accounting midterm while we were both wearing corporate suits in 35-degree heat: you are gorgeous, and you gave me the vim to fail beautifully.",
    color: "coral",
    createdAt: new Date(Date.now() - 50 * 60000).toISOString(), 
    votes: 112,
    repliesCount: 2,
    channel: "#confessions",
    distance: 0.8,
    userLatitude: 5.6480,
    userLongitude: -0.1650,
    isAiReplied: false,
  },
  {
    id: "j-4",
    content: "UCC is a total pressure cooker. How am I reading at Casford Hall since 8 PM and still feeling like I don't know page one of Intro Economics? Is UCC GPA a mythological creature? 😭",
    color: "blue",
    createdAt: new Date(Date.now() - 3 * 3600000).toISOString(), // 3 hours ago
    votes: 24,
    repliesCount: 1,
    channel: "#questions",
    distance: 1.2,
    userLatitude: 5.1051,
    userLongitude: -1.2849,
    isAiReplied: false,
  },
  {
    id: "j-5",
    content: "PSA: There is a very polite student politician standing outside the Ashesi Archer Cornfield pretending he cares about your campus Wi-Fi speed. Do not fall for his professional manifestos.",
    color: "green",
    createdAt: new Date(Date.now() - 6 * 3600000).toISOString(), // 6 hours ago
    votes: 156,
    repliesCount: 2,
    channel: "#campus",
    distance: 0.1,
    userLatitude: 5.7600,
    userLongitude: -0.2195,
    isAiReplied: true,
  },
  {
    id: "j-6",
    content: "If my parents ask, I spent the entire weekend doing research in Balme library. If you ask, does anyone know how my left sneaker reached the top roof of Pentagon Hostel?",
    color: "purple",
    createdAt: new Date(Date.now() - 12 * 3600000).toISOString(), // 12 hours ago
    votes: 68,
    repliesCount: 1,
    channel: "#casual",
    distance: 2.1,
    userLatitude: 5.6515,
    userLongitude: -0.1865,
    isAiReplied: false,
  },
  {
    id: "j-7",
    content: "Chale, why do the shuttle drivers at KNUST speed up the moment they see you running and waving like a local airplane? It's like a personal sport for them.",
    color: "yellow",
    createdAt: new Date(Date.now() - 18 * 3600000).toISOString(), // 18 hours ago
    votes: 51,
    repliesCount: 1,
    channel: "#questions",
    distance: 1.1,
    userLatitude: 6.6730,
    userLongitude: -1.5725,
    isAiReplied: false,
  }
];

const INITIAL_REPLIES: Reply[] = [
  {
    id: "r-1",
    postId: "j-1",
    content: "Momo doesn't grow on trees, chale! But the Auntie Muni waakye is worth every minute of that long queue.",
    createdAt: new Date(Date.now() - 4 * 60000).toISOString(),
    votes: 12,
    replierNumber: 1,
  },
  {
    id: "r-2",
    postId: "j-1",
    content: "Please if you are in the queue buy two parcels for me. I am currently stuck in Balme library weeping over statistics.",
    createdAt: new Date(Date.now() - 3 * 60000).toISOString(),
    votes: 8,
    replierNumber: 2,
  },
  {
    id: "r-3",
    postId: "j-1",
    content: "Let's form a coalition to pay! Good luck Legon friends, we have just 3 days of midterms remaining.",
    createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
    votes: 5,
    replierNumber: 3,
  },
  {
    id: "r-4",
    postId: "j-2",
    content: "Chale, Conti boys running side-by-side with Katanga boys for a shuttle is the highest levels of peace treaty ever achieved in Kumasi.",
    createdAt: new Date(Date.now() - 22 * 60000).toISOString(),
    votes: 21,
    replierNumber: 1,
  },
  {
    id: "r-5",
    postId: "j-2",
    content: "I saw someone drop his bag inside the shuttle through the window just to reserve a seat. Conti spirit is too wild! 💀",
    createdAt: new Date(Date.now() - 18 * 60000).toISOString(),
    votes: 19,
    replierNumber: 2,
  },
  {
    id: "r-6",
    postId: "j-2",
    content: "Katanga Vandal ⚡: Chale, Conti boys have vim but Katanga has speed! No shuttle is leaving us behind in Kumasi. Pure fire inside KNUST! 🔥✊",
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    votes: 35,
    replierNumber: 3,
    isAi: true,
  },
  {
    id: "r-7",
    postId: "j-3",
    content: "Awww! UPSA romance in the heat. True corporate bonding. At least you both look fine while sweating in professional attire.",
    createdAt: new Date(Date.now() - 48 * 60000).toISOString(),
    votes: 11,
    replierNumber: 1,
  },
  {
    id: "r-8",
    postId: "j-5",
    content: "He smiled at me and gave me a flyer. He promised 5G campus internet but right now even checking my student email is taking 10 minutes.",
    createdAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    votes: 31,
    replierNumber: 1,
  },
  {
    id: "r-9",
    postId: "j-5",
    content: "Ashesi Tech Bro 🧑‍💻: Chale, why wait for the politician? Build a custom secondary local server route. Pushing to GitHub is more reliable than manifestos! 🚀🧠",
    createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    votes: 45,
    replierNumber: 2,
    isAi: true,
  }
];

let jodels: Jodel[] = [...INITIAL_JODELS];
let replies: Reply[] = [...INITIAL_REPLIES];

// -----------------------------------------------------------------------------
// Gemini Service Lazy Initialization & Helpers
// -----------------------------------------------------------------------------
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiInstance = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiInstance;
}

// Helper to determine distance using latitude/longitude if available
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // radius of earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// -----------------------------------------------------------------------------
// API Endpoints: Core Jodel Functionality
// -----------------------------------------------------------------------------

// Post categories/channels metadata
app.get("/api/channels", (req, res) => {
  res.json({
    channels: ["#all", "#casual", "#gossip", "#questions", "#confessions", "#campus", "#ai-chat"]
  });
});

// GET list of Jodels
app.get("/api/jodels", (req, res) => {
  let { sort, channel, lat, lng, distanceMode, radius } = req.query;
  let filtered = [...jodels];

  // 1. Filter by channel
  if (channel && channel !== "#all") {
    filtered = filtered.filter(j => j.channel.toLowerCase() === (channel as string).toLowerCase());
  }

  // 2. Filter by coordinates if provided
  const userLat = lat ? parseFloat(lat as string) : null;
  const userLng = lng ? parseFloat(lng as string) : null;
  const customRadius = radius ? parseFloat(radius as string) : null;

  if (userLat !== null && userLng !== null && !isNaN(userLat) && !isNaN(userLng)) {
    // If coordinates are set, compute actual distance dynamically for posts with coordinates,
    // otherwise fallback to their static simulated distance.
    filtered = filtered.map(j => {
      if (j.userLatitude !== undefined && j.userLongitude !== undefined) {
        return {
          ...j,
          distance: parseFloat(getDistance(userLat, userLng, j.userLatitude, j.userLongitude).toFixed(1))
        };
      }
      return j;
    });

    // Distance filtration
    if (customRadius !== null && !isNaN(customRadius)) {
      filtered = filtered.filter(j => j.distance <= customRadius);
    } else {
      // Distance Mode: very_close (<2km), close (<7km), far (<30km)
      if (distanceMode === 'very_close') {
        filtered = filtered.filter(j => j.distance <= 2.0);
      } else if (distanceMode === 'close') {
        filtered = filtered.filter(j => j.distance <= 7.0);
      } else if (distanceMode === 'far') {
        filtered = filtered.filter(j => j.distance <= 30.0);
      }
    }
  }

  // 3. Sort Jodels
  if (sort === 'discussed') {
    // Most discussed (replies count)
    filtered.sort((a, b) => b.repliesCount - a.repliesCount);
  } else if (sort === 'votes') {
    // High Score
    filtered.sort((a, b) => b.votes - a.votes);
  } else {
    // Newest
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  res.json(filtered);
});

// GET single Jodel by ID
app.get("/api/jodels/:id", (req, res) => {
  const jodel = jodels.find(j => j.id === req.params.id);
  if (!jodel) {
    return res.status(404).json({ error: "Jodel not found" });
  }
  res.json(jodel);
});

// GET replies for a Jodel
app.get("/api/jodels/:id/replies", (req, res) => {
  const postReplies = replies.filter(r => r.postId === req.params.id);
  // Sort replies chronologically
  postReplies.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  res.json(postReplies);
});

// POST to create a Jodel
app.post("/api/jodels", (req, res) => {
  const { content, color, channel, lat, lng } = req.body;
  if (!content || content.trim() === "") {
    return res.status(400).json({ error: "Content is required" });
  }

  const selectedColor: JodelColor = color && COLORS.includes(color) 
    ? color 
    : COLORS[Math.floor(Math.random() * COLORS.length)];

  const selectedChannel = channel && channel.startsWith("#") ? channel : "#casual";

  const newJodel: Jodel = {
    id: `j-${Date.now()}`,
    content: content.substring(0, 300), // Max length
    color: selectedColor,
    createdAt: new Date().toISOString(),
    votes: 0,
    repliesCount: 0,
    channel: selectedChannel,
    distance: parseFloat((Math.random() * 4.5 + 0.1).toFixed(1)), // Sim random distance nearby
    userLatitude: lat ? parseFloat(lat) : 37.7749,
    userLongitude: lng ? parseFloat(lng) : -122.4194,
    isAiReplied: false,
  };

  jodels.unshift(newJodel);
  res.status(201).json(newJodel);
});

// POST a reply to a Jodel
app.post("/api/jodels/:id/replies", (req, res) => {
  const { content, isAi } = req.body;
  const postId = req.params.id;

  const jodel = jodels.find(j => j.id === postId);
  if (!jodel) {
    return res.status(404).json({ error: "Jodel post not found" });
  }

  if (!content || content.trim() === "") {
    return res.status(400).json({ error: "Content is required" });
  }

  // Calculate replier number.
  // OP is always replierNumber 0 (or labeled 'OP').
  // Sub-repliers get assigned a sequential number if they are not OP.
  // We can see if this mock client has replier records to map unique number.
  // Simplifying: find all replies for this post, count how many distinct replierNumbers there are.
  const existingReplies = replies.filter(r => r.postId === postId);
  const replierNumber = isAi ? 99 : existingReplies.length + 1; // 99 for AI Bot or incremental

  const newReply: Reply = {
    id: `r-${Date.now()}`,
    postId,
    content: content.substring(0, 300),
    createdAt: new Date().toISOString(),
    votes: 0,
    replierNumber,
    isAi: !!isAi,
  };

  replies.push(newReply);
  jodel.repliesCount += 1;

  res.status(201).json(newReply);
});

// POST vote on a Jodel
app.post("/api/jodels/:id/vote", (req, res) => {
  const { type } = req.body; // 'up' or 'down'
  const jodel = jodels.find(j => j.id === req.params.id);
  if (!jodel) {
    return res.status(404).json({ error: "Jodel not found" });
  }

  if (type === 'up') {
    jodel.votes += 1;
  } else if (type === 'down') {
    jodel.votes -= 1;
  }

  // If a Jodel gets heavily downvoted, let's keep it but flag or decrease rank.
  res.json({ success: true, votes: jodel.votes });
});

// POST vote on a Reply
app.post("/api/jodels/:postId/replies/:replyId/vote", (req, res) => {
  const { type } = req.body;
  const reply = replies.find(r => r.id === req.params.replyId && r.postId === req.params.postId);
  if (!reply) {
    return res.status(404).json({ error: "Reply not found" });
  }

  if (type === 'up') {
    reply.votes += 1;
  } else if (type === 'down') {
    reply.votes -= 1;
  }

  res.json({ success: true, votes: reply.votes });
});


// -----------------------------------------------------------------------------
// API Endpoints: Modern AI Upgrades powered by Gemini
// -----------------------------------------------------------------------------

// UPGRADE 1: City Vibes & Trend Bulletins (Gemini analyzing the localized feed)
app.post("/api/ai/vibes-summary", async (req, res) => {
  const client = getGeminiClient();

  // If Gemini is not set up, provide realistic, highly customized local gossip summaries
  if (!client) {
    const fallbackReports = [
      {
        timestamp: new Date().toISOString(),
        vibe: "Gbona & Caffeinated (Vim Alert!)",
        summary: "Ghanaian campus grids are buzzing. Legon students are surviving on Night Market waakye queue stamina, while KNUST is sprinting after shuttles in the Commercial Area. UCC pressure is officially at maximum boil on this beautiful Accra-Kumasi-Cape Coast axis.",
        trends: ["#NightMarketWaakye", "#ContiVsKatanga", "#UCCPressureCooker", "#MomoCrisis"],
        bulletinPoints: [
          "Night Market Waakye: Queues have officially stretched past the chemistry annex. Students report high-level negotiations for fried plantain.",
          "Katanga Shuttle Race: Commercial area witnesses sprinting events as engineers rush for lecture rides. Vim is absolutely full.",
          "Casford midnight study: The silence rooms are filled with UCC scholars drinking coffee, revising notes, and wondering why economics feels like rocket science."
        ],
        funnyQuote: "\"Why does UPSA dress code feel like a corporate board meeting in 35-degree weather? Asking for my tie.\""
      },
      {
        timestamp: new Date().toISOString(),
        vibe: "Wholesome & High Vim",
        summary: "A very beautiful supportive aura across campuses. Legon freshers are successfully finding their chemistry labs, Ashesi students are hailing the honor code integrity at Archer Cornfield, and UPSA corporate attire looks premium.",
        trends: ["#HonorCodeVibe", "#UPSAStyling", "#LegonFreshers", "#CommercialAreaJuice"],
        bulletinPoints: [
          "Ashesi Honor Code Sparkles: A found MacBook charger was safely returned without a single item missing. Pure integrity in Berekuso!",
          "UPSA Styling Boardroom: Sighting students looking absolute boss-level in custom corporate apparel despite 32°C heat readings.",
          "Balme Library Search Party: Freshers spotted using satellite coordinate aids to hunt for tutorial halls. We guide you!"
        ],
        funnyQuote: "\"Chale, let's form a coalition to buy waakye so we don't perish!\""
      }
    ];

    const randomReport = fallbackReports[Math.floor(Math.random() * fallbackReports.length)];
    return res.json({ ...randomReport, note: "Fallback simulated because process.env.GEMINI_API_KEY is not configured." });
  }

  try {
    // Collect last 15 jodels to use as context
    const currentJodelsContext = jodels.map(j => {
      return `[Post id: ${j.id}] Channel: ${j.channel}, Content: "${j.content}", Score: ${j.votes}, Channel: ${j.channel}`;
    }).slice(0, 15).join("\n");

    const prompt = `You are the witty, highly observant campus AI gossip narrator of 'CampusStar Ghana' (Ghana's premier anonymous hyper-local university feed). 
Analyze the following active anonymous student posts in our localized campuses (University of Ghana, KNUST, UCC, Ashesi, UPSA, UDS):

${currentJodelsContext}

Based on this feed, generate a cohesive 'Vibe News Bulletin' JSON report tailored to Ghanaian university culture. 
The tone MUST be extremely funny, modern, relatable to Ghanaian university students, utilizing a bit of lighthearted campus sarcasm, local terms (like Chale, Vim, Momo, hostel life, waakye, Night market, Conti vs Katanga boy rivalries, UCC academic density/pressure), and genuine warmth. Avoid dry summaries.

Provide response with exactly this JSON schema structure:
{
  "timestamp": "ISO timestamp",
  "vibe": "A fun status/mood phrase (e.g. 'Highly Caffeinated Legon Confessions', 'Chaotic UCC Midterm Pressure')",
  "summary": "A witty 2-3 sentence paragraph capturing the current mood, campus drama, or funny trend in the local campus network based on posts.",
  "trends": ["array of 3 to 5 funny trending hashtags based directly on posts"],
  "bulletinPoints": ["Array of 3 specific witty breakdowns of events mentioned in the posts (e.g., explaining the waakye queues, shuttle chasing, corporate dress codes, or honor code)"],
  "funnyQuote": "Pick the funniest quote or paraphrase from the posts and add a sassy AI commentator punchline."
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            timestamp: { type: Type.STRING },
            vibe: { type: Type.STRING },
            summary: { type: Type.STRING },
            trends: { type: Type.ARRAY, items: { type: Type.STRING } },
            bulletinPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            funnyQuote: { type: Type.STRING }
          },
          required: ["timestamp", "vibe", "summary", "trends", "bulletinPoints", "funnyQuote"]
        }
      }
    });

    const report = JSON.parse(response.text || "{}");
    res.json(report);

  } catch (error: any) {
    console.error("Gemini Vibes Error:", error);
    res.status(500).json({ error: "Failed to generate AI vibe bulletin.", details: error.message });
  }
});

// UPGRADE 2: Companion Automatic AI Banner Reply
app.post("/api/ai/companion-reply/:id", async (req, res) => {
  const { id } = req.params;
  const post = jodels.find(j => j.id === id);
  if (!post) {
    return res.status(404).json({ error: "Jodel not found" });
  }

  const client = getGeminiClient();

  // Pick a random persona
  const personas = [
    { name: "Legon Sugar Daddy 👑", description: "Witty, deep pocket mentor from Accra who always tells you to relax, gives out virtual cash (momo) advice, and orders Night Market waakye instead of worrying." },
    { name: "Katanga Vandal ⚡", description: "Extremely energetic, highly supportive KNUST student who speaks local Ghanaian campus slang (Chale, Oppey, Vim, Gbona, Mo, Accra-Kumasi transit) and motivates you with pure action!" },
    { name: "UCC Pressure Scholar 📚", description: "Overloaded studious Cape Coast mastermind who has read the entire syllabus three times, drinks instant coffee raw, and warns you about UCC exams with humorous sarcasm." },
    { name: "Ashesi Tech Bro 🧑‍💻", description: "Berekuso hillside coder who is pushing python algorithms to GitHub, talking about his NextJS startup ideas, eating pizza, and saying 'chale, technology is the vibe'." }
  ];
  const selectedPersona = personas[Math.floor(Math.random() * personas.length)];

  if (!client) {
    // Fallback humorous response
    const fallbacks: Record<string, string[]> = {
      "j-1": [
        "Legon Sugar Daddy 👑: Don't stress your head, my child. The Balme Library book will not run away. I have sent 50 GHS to your local momo. Go get the extra egg and sausage in Auntie Muni's queue!",
        "Katanga Vandal ⚡: Legon waakye queue is a test of ancestral willpower! Stand company, chale!"
      ],
      "j-2": [
        "Katanga Vandal ⚡: Chale! Conti boys have vim but Katanga has speed! No shuttle is leaving us behind at the Commercial Area. Unity and Katanga solidarity is absolute! 🔥✊",
        "Ashesi Tech Bro 🧑‍💻: Why chase manual shuttles on campus? Chale, let's build an Uber-for-Shuttles Mobile App startup in Kumasi and pitch it for seed funding."
      ],
      "j-3": [
        "Legon Sugar Daddy 👑: Bonding in corporate attire inside UPSA? Very neat. Let me wire you both some iced barley water to cool the boardroom heat."
      ]
    };

    const fallbackList = fallbacks[post.id] || [
      `${selectedPersona.name}: Chale, this post has massive vim. Keep focus and do not panic!`,
      `${selectedPersona.name}: As your local AI Campus Star helper, I rate this thought 10/10 for raw relatable energy.`
    ];

    const randomOfflineReply = fallbackList[Math.floor(Math.random() * fallbackList.length)];
    
    // Create actual reply record so it is persistent!
    const replyId = `r-ai-${Date.now()}`;
    const newReply: Reply = {
      id: replyId,
      postId: post.id,
      content: randomOfflineReply,
      createdAt: new Date().toISOString(),
      votes: 15,
      replierNumber: 777, // Special AI identifier
      isAi: true
    };

    replies.push(newReply);
    post.repliesCount += 1;
    post.isAiReplied = true;

    return res.json(newReply);
  }

  try {
    // Retrieve previous replies to provide conversational flow
    const existingComments = replies
      .filter(r => r.postId === post.id)
      .map(r => `[Replier ${r.replierNumber}]: "${r.content}"`)
      .join("\n");

    const prompt = `You are '${selectedPersona.name}', an anonymous student companion on an anonymous Ghanaian university feed with this persona profile: ${selectedPersona.description}.
    
We are on 'CampusStar Ghana' anonymous university network. Here is the student post you are responding to:
"${post.content}"

And here are previous replies from other students:
${existingComments || "(No previous replies)"}

Draft an anonymous brief reply in the distinctive, highly amusing, and hyper-realistic persona of ${selectedPersona.name}. Emphasize local Ghanaian student culture, terms (such as Chale, Vim, Mo, Momo, Gbona, Oppey, waakye, Night Market), and specific landmarks if applicable. Keep it under 250 characters. Use 1 relevant emoji. Do not output credentials.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const outputText = response.text || `${selectedPersona.name}: Spooky! I am here to witness this.`;

    // Save actual reply record
    const replyId = `r-ai-${Date.now()}`;
    const newReply: Reply = {
      id: replyId,
      postId: post.id,
      content: outputText.trim().substring(0, 300),
      createdAt: new Date().toISOString(),
      votes: 3,
      replierNumber: 777,
      isAi: true
    };

    replies.push(newReply);
    post.repliesCount += 1;
    post.isAiReplied = true;

    res.json(newReply);

  } catch (error: any) {
    console.error("Gemini Companion Error:", error);
    res.status(500).json({ error: "AI Companion failed to respond.", details: error.message });
  }
});

// UPGRADE 3: AI Smart Moderate & Content Auto-Tags Helper
app.post("/api/ai/clean-and-tag", async (req, res) => {
  const { content } = req.body;
  if (!content || content.trim() === "") {
    return res.json({ cleanText: "", tags: [], feedback: "Empty Jodel" });
  }

  const client = getGeminiClient();

  // Static offline fallback
  if (!client) {
    const defaultTags: Record<string, string[]> = {
      "pizza": ["#kioskpizza", "#midnightmunchies", "#carbload"],
      "library": ["#librarysuffering", "#silentcrying", "#examweeks"],
      "dog": ["#sciencequad", "#manipulativeretriever", "#puppydogs"],
      "hoodie": ["#confessions", "#crushalert", "#linearsuffering"],
      "study": ["#academicspiral", "#silenceroom", "#gpaoverhours"],
    };

    const matchedTags: string[] = [];
    const lowerContent = content.toLowerCase();
    for (const [key, tList] of Object.entries(defaultTags)) {
      if (lowerContent.includes(key)) {
        matchedTags.push(...tList);
      }
    }

    if (matchedTags.length === 0) {
      matchedTags.push("#campusgossip", "#localvibe");
    }

    return res.json({
      cleanText: content,
      tags: matchedTags.slice(0, 3),
      feedback: "Draft polished under local offline rules.",
      isSafe: true
    });
  }

  try {
    const prompt = `Review this draft anonymous Jodel post text:
"${content}"

We must verify:
1. Safety: Is it safe for an anonymous platform? (True if it does NOT contain bullying, doxxing target details, real phone numbers, real names of students, hate speech, or address harassment. Moderate strictly but fairly. Sarcasm is perfectly okay).
2. Clean text: Polish the formatting if it is overly messy (keep the direct raw student aesthetic, do not make it sound overly formal, just clean spacing).
3. Hashtags: Supply 2 to 3 funny, highly specific, college-lifestyle trending hashtags (e.g. #silentcrying, #carbload) suited for this post.

Provide JSON response strictly matching this scheme:
{
  "isSafe": true/false,
  "cleanText": "polished text string",
  "tags": ["#tag1", "#tag2", "#tag3"],
  "feedback": "Friendly, short explanation/tip for the writer about their post (1 sentence maximum)."
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isSafe: { type: Type.BOOLEAN },
            cleanText: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            feedback: { type: Type.STRING }
          },
          required: ["isSafe", "cleanText", "tags", "feedback"]
        }
      }
    });

    const parsedResult = JSON.parse(response.text || "{}");
    res.json(parsedResult);

  } catch (error: any) {
    console.error("Gemini Clean & Tag Error:", error);
    res.json({
      isSafe: true,
      cleanText: content,
      tags: ["#campusvibe"],
      feedback: "Auto-tags active."
    });
  }
});


// -----------------------------------------------------------------------------
// Webpack/Vite Server Integration & SPA Fallback
// -----------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
