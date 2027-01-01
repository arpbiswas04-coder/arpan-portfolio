import { gsap } from 'gsap';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, Send, CheckCircle2, Download, ExternalLink, Sparkles, User, Briefcase, Rocket, FileText, Github, Linkedin, Award } from 'lucide-react';
import { MediaLightbox } from './MediaLightbox';
import { ProjectDetails, VideoThumbnail, type Project } from './ProjectDetails';
import { supabase } from '../lib/supabase';

const projectImages = import.meta.glob<string>('../../projects/*.{png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const certificateImages = import.meta.glob<string>('../../certificates/*.{png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const gallery = (prefix: string) => Object.entries(projectImages)
  .filter(([path]) => path.split('/').pop()!.toLowerCase().startsWith(prefix.toLowerCase()))
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, url]) => url);
// Original media stays available in the lightbox; cards use smaller previews.
const thumbnailByUrl = Object.fromEntries(
  [...Object.entries(projectImages), ...Object.entries(certificateImages)].map(([path, url]) =>
    [url, `/thumbnails/${encodeURIComponent(path.split('/').pop()!)}.jpg`])
);
const thumbnail = (url: string) => url.startsWith("/healthai/") || url.startsWith("/smart-parking/") || url === "/rocket-land-descent.png" ? url : thumbnailByUrl[url] ?? `/thumbnails/${encodeURIComponent(url.split('/').pop()!)}.jpg`;

const certificates = [
  { title: "Bug Busters: Code Kolkata 2026 — Winner", src: certificateImages["../../certificates/Winner_Code_Kolkata.png"] },
  { title: "Bug Busters: Code Kolkata 2026 — Finalist", src: certificateImages["../../certificates/Finalist_Code_Kolkata.png"] },
  { title: "Winter Hacks 2026 — WeMakeDevs × AWS · Participation", src: certificateImages["../../certificates/wemakedevs-certificate-7XTJ4863G8.png"] },
  { title: "Bharatiya Antariksh Hackathon", src: certificateImages["../../certificates/Bhartiya Antariksh Hackathon.jpeg"] },
  { title: "Build with Bharat 2.0", src: certificateImages["../../certificates/Build wih Bharat 2.0.jpg"] },
  { title: "Codevoyage 2026", src: certificateImages["../../certificates/Codevoyage 2026.jpeg"] },
  { title: "Hack4Haldia 2026 (MLH)", src: certificateImages["../../certificates/Hack4Haldia.jpeg"] },
  { title: "Hackyard 2026", src: certificateImages["../../certificates/Hackyard 2026.jpg"] },
  { title: "MLH Hacktoberfest 2026", src: certificateImages["../../certificates/MLH Hacktoberfest 2026.png"] },
  { title: "NASA Space Apps Challenge 2026, Haldia", src: certificateImages["../../certificates/Nasa Space Apps Challenge 2026.jpeg"] },
  { title: "Tejas India Hackathon 2026", src: certificateImages["../../certificates/Tejas India Hackathon 2026.jpg"] },
  { title: "WhyCode4U × IIT Guwahati Hackathon 2026", src: certificateImages["../../certificates/WhyCode4U.png"] },
  { title: "Artificial Intelligence Fundamentals — IBM", src: certificateImages["../../certificates/IBM.jpeg"] },
  { title: "Engineer AI Agents with Agent Development Kit (ADK) — Google Cloud", src: certificateImages["../../certificates/Google Cloud.png"] },
  { title: "Build with AI Agent Builder Camp — GeeksforGeeks × Google for Developers", src: certificateImages["../../certificates/Geeks for Geeks.jpeg"] },
  { title: "Introduction to Model Context Protocol — Anthropic", src: certificateImages["../../certificates/Anthropic.png"] },
];

interface InfoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: string;
}

type TabType = 'MENU' | 'ABOUT' | 'PROJECTS' | 'EXPERIENCE' | 'CERTIFICATES' | 'RESUME' | "LET'S BUILD";

type TimelineItem =
  | { type: 'year'; role: string; company: string; period: string }
  | { type: 'event'; title: string; desc: string };

export const InfoDrawer: React.FC<InfoDrawerProps> = ({
  isOpen,
  onClose,
  initialTab = 'MENU',
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('MENU');
  const [selected, setSelected] = useState<Project | null>(null);
  const drawerBody = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const body = drawerBody.current;
    if (!isOpen || !body) return;
    body.scrollTop = 0;
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const items = activeTab === 'MENU' ? body.querySelectorAll('button') : body.children;
      gsap.from(items, {
        y: 12, opacity: 0, stagger: 0.035, duration: 0.32,
        ease: 'power2.out', clearProps: 'transform,opacity',
      });
    });
    return () => motion.revert();
  }, [activeTab, isOpen]);

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    projectType: '',
    message: '',
  });

  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    media: string[];
    currentIndex: number;
  }>({
    isOpen: false,
    media: [],
    currentIndex: 0,
  });

  const openLightbox = (media: string[], index: number = 0) => {
    setLightboxState({
      isOpen: true,
      media,
      currentIndex: index,
    });
  };

  const closeLightbox = () => {
    setLightboxState((prev) => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    setSelected(null);
    if (initialTab && initialTab !== 'MENU') {
      setActiveTab(initialTab as TabType);
    } else {
      setActiveTab('MENU');
    }
  }, [initialTab, isOpen]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setIsSending(true);
    setSendError(null);

    try {
      const { error } = await supabase.from('messages').insert({
        name: formData.name,
        email: formData.email,
        project_type: formData.projectType,
        message: formData.message,
      });

      if (error) {
        console.error('Error submitting form:', error);
        setSendError('Something went wrong — please try again or reach out directly.');
      } else {
        setFormSubmitted(true);
        setFormData({
          name: '',
          email: '',
          projectType: '',
          message: '',
        });
        setTimeout(() => {
          setFormSubmitted(false);
        }, 4000);
      }
    } catch (err) {
      console.error('Unexpected error submitting form:', err);
      setSendError('Something went wrong — please try again or reach out directly.');
    } finally {
      setIsSending(false);
    }
  };

  const navItems = [
    { id: 'ABOUT', label: 'ABOUT', desc: 'Background & Philosophy', icon: User },
    { id: 'PROJECTS', label: 'PROJECTS', desc: 'Featured Work & Case Studies', icon: Rocket },
    { id: 'EXPERIENCE', label: 'JOURNEY', desc: 'Academics, Projects & Hackathon Timeline', icon: Briefcase },
    { id: 'CERTIFICATES', label: 'CERTIFICATES', desc: 'Achievements & Learning Credentials', icon: Award },
    { id: 'RESUME', label: 'RESUME', desc: 'Technical Skills & CV', icon: FileText },
    { id: "LET'S BUILD", label: "LET'S BUILD", desc: 'Collaboration & Inquiries', icon: Sparkles },
    { id: 'TEAM', label: '4 LOOPS', desc: 'Meet my hackathon team', icon: User },
  ];

  const projectSections: { title: string; projects: Project[] }[] = [
    { title: 'Hackathon', projects: [
      {
        title: "BookLoop",
        category: "AWS Winter Hacks",
        desc: "A campus marketplace where students buy, sell and swap used textbooks. They can search by course and semester, save books to a personal shelf and arrange pickups on campus.",
        topics: ["textbook-exchange","campus-marketplace","python","aws-lambda","dynamodb"],
        example: "A student looking for a circuits textbook filters listings by semester and price, messages the seller and meets them at the library. The seller scans a QR code to confirm the handover.",
        problem: "Students finish a semester with textbooks they no longer need, while the next class struggles to find affordable copies nearby.",
        solution: "BookLoop connects students on the same campus and keeps each listing, conversation and pickup request together.",
        features: [
          "Filter books by college, course, semester, condition and price",
          "Save books to My Shelf and get alerts for matching listings",
          "Chat with sellers, schedule pickups and verify handovers by QR code",
        ],
        stack: ["Python", "AWS Lambda", "API Gateway", "DynamoDB", "Amazon S3"],
        architecture: "API Gateway routes requests to a Python Lambda function that serves the website and API. DynamoDB stores listings and pickup requests, while S3 stores book photos.",
        results: "Students can track both purchases and sales in one account. Conditional writes in DynamoDB prevent two buyers from booking the same copy.",
        link: "https://github.com/arpbiswas04-coder/Bookloop",
        demo: "https://1ivlqtpu90.execute-api.ap-southeast-2.amazonaws.com/",
        media: gallery("BookLoop "),
      },
      {
        title: "AWKWARD — Survive the Family Function",
        category: "LARPATHON",
        desc: "A 3D browser game about finishing six family obligations and getting home before your social battery runs out.",
        topics: ["typescript","threejs","webgl","vite","vitest","nodejs"],
        example: "For the wedding photo, you need Papa and Riya on stage. Ignore a relative on the way and you can lose Izzat. An apology in the family chat can win some back, but the clock keeps ticking.",
        problem: "How do you turn the pressure of an Indian family gathering into a game where even a quick glance at your phone can get you in trouble?",
        solution: "Players juggle errands, conversations and the family group chat. Avoiding a relative saves energy, but getting caught can cost you respect.",
        features: [
          "Customize your outfit for six celebrations, from Diwali to a wedding",
          "Manage social battery, Izzat and Nazar while relatives move around the venue",
          "Try the daily event, race the clock in Speedrun or play Rishtedaar Survival",
        ],
        stack: ["TypeScript", "Three.js", "Vite", "Vercel"],
        architecture: "TypeScript rules update a shared world state that Three.js renders as an isometric venue. Characters use A* pathfinding to reach destinations such as the family photo stage.",
        results: "The game runs in a browser without an account or download. Each gathering brings together 20 relatives and vendors with their own routines.",
        demo: "https://awkward-zeta.vercel.app/",
        link: "https://github.com/arpbiswas04-coder/AWKWARD",
        media: gallery("AWKWARD "),
      },
      {
        title: "Aero Atlas 2.0",
        category: "Space Robotics & Microwave Technology Summit & Business Pitch Competition — Team 4 Loops",
        desc: "A browser-based simulator for planning expeditions and exploring Mars and the Moon in first person using NASA terrain data.",
        topics: ["threejs","webgl","javascript","python","vite","cloudflare-pages"],
        example: "Scout a route through Jezero Crater using HiRISE terrain and check archived weather from the Perseverance rover’s MEDA instrument. Switch to the lunar south pole to see how the terrain changes with data from the Lunar Reconnaissance Orbiter.",
        problem: "Planning a surface walk takes more than measuring distance. Steep ground and limited supplies can make a short route difficult to finish.",
        solution: "Plan a route on a 3D map, then walk it in first person to see how terrain affects the expedition.",
        features: ["Compare slope and elevation on Mars and the Moon", "Walk a planned route through a helmet view", "Follow narrated tours in English, Hindi and Bengali"],
        stack: ["JavaScript", "Three.js", "WebGL", "Vite", "Cloudflare Pages"],
        architecture: "Three.js renders planetary terrain from NASA data. The planner uses slope and elevation to preview a route before a first-person surface walk.",
        results: "Explore Mars and the Moon, or follow a narrated tour in English, Hindi, or Bengali.",
        award: "Winner",
        demo: "https://aero-atlas.pages.dev",
        link: "https://github.com/arpbiswas04-coder/AeroAtlas-2.0",
        media: [
          "01-mars-globe.png", "10-marswalk-planner.png", "11-helmet-view.png",
          "14-moon-globe.jpg", "13-solar-system.jpg", "02-crater-elevation.png",
        ].map(file => `https://raw.githubusercontent.com/arpbiswas04-coder/AeroAtlas-2.0/HEAD/docs/screenshots/team-4-loops/${file}`),
      },
      {
        title: "Maitri",
        category: "BUG BUSTERS: CODE KOLKATA 2026 — Team 4 Loops",
        desc: "An Android safety app that lets users send an SOS to nearby responders and share their location with trusted contacts.",
        example: "When someone holds the SOS button, the server searches around the incident coordinates. The one-kilometre radius determines who can respond nearby, while the trusted circle controls who can follow the user’s location.",
        problem: "In an emergency, a trusted contact may be too far away to help. Sharing a location with everyone nearby also raises privacy concerns.",
        solution: "Maitri connects a person requesting help with nearby responders and keeps trusted contacts informed as the incident changes.",
        features: ["Hold for three seconds to send an SOS", "Find responders within a one-kilometre radius", "Control location sharing with a trusted circle"],
        stack: ["Kotlin", "FastAPI", "PostGIS", "Firebase", "WebSockets"],
        architecture: "The Kotlin app sends an SOS to FastAPI. PostGIS finds responders within one kilometre, and WebSockets deliver incident updates.",
        results: "A three-second press starts an alert. Users control who can see their location.",
        award: "Winner",
        link: "https://github.com/arpbiswas04-coder/maitri_",
        portrait: true,
        media: [
          "/maitri/home-dark.jpeg",
          "/maitri/home.jpeg",
          "/maitri/circle.jpeg",
          "/maitri/responder.jpeg",
          "/maitri/verification.jpeg",
          "/maitri/alerts-dark.jpeg",
          "/maitri/circle-dark.jpeg",
        ],
      },
      {
        title: "Aero Atlas",
        category: "NASA Space Apps Challenge 2026 — Team 4 Loops",
        desc: "A browser-based Mars exploration simulator combining 3D terrain, oxygen-aware route planning, and a mission journal.",
        example: "Try two paths to the same point on Mars. Add a waypoint to go around a ridge, check how much oxygen the detour costs, then record your observations in the browser’s mission journal.",
        problem: "A straight line across a Martian crater can hide steep slopes and a costly return trip. Explorers need to see the terrain and oxygen budget together.",
        solution: "Aero Atlas puts route planning directly on a 3D Mars map so explorers can compare paths before committing to a simulated walk.",
        features: ["Inspect 3D Martian terrain", "Plot waypoints and estimate oxygen use", "Save observations in a local mission journal"],
        stack: ["JavaScript", "Three.js", "WebGL", "GLSL", "Vite"],
        architecture: "Three.js renders terrain and routes in WebGL. The browser loads prepared terrain data and saves mission journals locally.",
        results: "Explorers compare routes against an oxygen budget before setting out on Mars.",
        award: "Winner",
        demo: "https://aeroatlas.onrender.com",
        link: "https://github.com/ayankrmondal2003-rgb/AeroAtlas",
        media: gallery("AeroAtlas"),
      },
      {
        title: "Type.e",
        category: "MLH Hacktoberfest 2026 — Team 4 LOOPS",
        desc: "An interactive typing platform with races, practice sessions, and performance statistics to help users improve speed and accuracy.",
        topics: ["typing-game","touch-typing","gamification","performance-analytics","hacktoberfest"],
        example: "Type a passage twice, first for speed and then for accuracy. Watch how quickly the car advances on each run and compare the error rate alongside words per minute.",
        problem: "A single typing score hides the trade-off between speed and accuracy and gives learners little direction for their next session.",
        solution: "Type.e turns typing practice into a race. Progress on the track reflects how much of the passage the player has typed.",
        features: ["Race through a passage in real time", "Track words per minute and accuracy", "Review performance across practice sessions"],
        stack: ["JavaScript", "Node.js", "HTML", "CSS"],
        demo: "https://type-e-krsc.onrender.com/",
        architecture: "The typing trainer maps progress through a passage to movement on a race track. Session statistics connect the race to typing practice.",
        results: "Compare speed and accuracy across practice sessions and races.",
        award: "Winner",
        link: "https://github.com/arpbiswas04-coder/GRID-COMMUNITY-HACKTOBERFEST",
        media: gallery("Type.e "),
      },
      {
        title: "FUNBOARD",
        category: "Hack4Haldia 2026 — Team 4 LOOPS",
        desc: "A collaborative whiteboard for brainstorming, sketching, and diagramming together in real time, with shared rooms and live drawing.",
        topics: ["collaborative-whiteboard","canvas-api","socket-io","websockets","nodejs"],
        example: "A teammate can sketch a screen layout and share the room link. As another person draws an arrow between screens, everyone in that room sees the stroke appear on the same canvas.",
        problem: "Remote teammates need to sketch ideas together without sending new screenshots after every change.",
        solution: "FUNBOARD gives each room a shared whiteboard and sends drawing updates to connected participants in real time.",
        features: ["Create a room and invite people by link or ID", "Draw together on one canvas", "See changes as teammates make them"],
        stack: ["Node.js", "Express", "Socket.IO", "WebSockets"],
        architecture: "A Node.js server uses Socket.IO to broadcast drawing events to everyone in a shared room.",
        results: "Participants join by room ID or link and see edits as teammates draw.",
        award: "Winner",
        demo: "https://funboard-0eyu.onrender.com/",
        link: "https://github.com/arpbiswas04-coder/TEAM-B-HACK-4-HALDIA-VOYAGE",
        media: gallery("Funboard "),
      },
      {
        title: "MatchVision",
        category: "CodeVoyage 2026 — Team 4 LOOPS",
        desc: "An AI-powered football analytics platform that turns match footage into player and ball tracking, movement heatmaps, and performance insights for teams and coaches.",
        topics: ["football-analytics","player-tracking","ball-tracking","computer-vision","video-analysis"],
        example: "A team can hold most of the possession and still spend little time near goal. Compare its passing patterns with player heatmaps to see where the team actually kept the ball.",
        problem: "Coaches reviewing match footage have to follow the ball and several players at once to understand changes in possession and team shape.",
        solution: "MatchVision turns match footage into tracks and team-level statistics that coaches can review alongside movement patterns.",
        features: ["Track players and the ball", "Group players by team", "Review possession, passes and movement heatmaps"],
        stack: ["Python", "YOLO", "PyTorch", "FastAPI", "React"],
        architecture: "A Python pipeline detects players and the ball with YOLO. FastAPI serves the analysis to a React dashboard.",
        results: "Review movement heatmaps, possession and passing patterns from match footage.",
        award: "Finalist",
        link: "https://github.com/arpbiswas04-coder/MatchVision-Codevoyage",
        demo: "https://matchvision-7jn7.onrender.com/",
        media: gallery("Matchvision "),
      },
      {
        title: "Karigar",
        category: "Build with Bharat 2.0 — Team 4 LOOPS",
        desc: "A digital platform connecting traditional artisans with customers, bringing authentic crafts from hands to homes.",
        topics: ["artisans","handicrafts","digital-marketplaces","react","vite"],
        example: "An artisan manages craft listings from the seller dashboard. A shopper can browse those pieces in another language without navigating through inventory or storefront controls.",
        problem: "Traditional artisans need a way to present their work online, while buyers need a simple way to discover crafts and their makers.",
        solution: "Karigar brings sellers and buyers into one marketplace with separate workspaces for managing and discovering handmade goods.",
        features: ["Browse craft listings as a buyer", "Manage a storefront as a seller", "Switch languages across the marketplace"],
        stack: ["React", "Vite", "React Router", "i18next"],
        architecture: "React Router separates buyer and seller dashboards. Each has its own state, with shared sign-in and translation support.",
        results: "Artisans can present their work to customers through a dedicated storefront.",
        award: "Semifinalist",
        link: "https://github.com/arpbiswas04-coder/KARIGAR",
        media: gallery("karigar "),
      },
      {
        title: 'Setu',
        category: 'Tejas India Hackathon — Team 4 Loops',
        desc: 'A marketplace platform connecting tourists with local vendors — homestays, guides, artisans, and experience providers — across Bihar, with AI-assisted trip discovery and bilingual content.',
        example: "For a trip built around a local craft, start with an artisan experience in Bihar. Use the bilingual listings to find a nearby stay and ask the travel assistant how to fit a guided visit into the itinerary.",
        problem: "Travelers planning a trip across Bihar often have to search separately for local guides, homestays and cultural experiences.",
        solution: "Setu brings local providers into one searchable marketplace and helps visitors build a trip around their interests.",
        features: ["Explore local stays and guides", "Discover artisan experiences", "Plan a trip with bilingual content and AI assistance"],
        stack: ["React", "Node.js", "Express", "SQLite"],
        architecture: "A React interface connects to a Node.js and Express backend with SQLite storage. Bilingual listings support trip discovery.",
        results: "Travelers can find local guides, homestays and craft experiences across Bihar.",
        award: "Finalist",
        link: 'https://github.com/arpbiswas04-coder/SETU---TEJAS-INDIA-HACKATHON',
        media: ['/SETU1.jpeg', '/SETU2.jpeg', '/SETU3.jpeg', '/SETU4.jpeg', '/SETU5.jpeg', '/SETU6.jpeg', '/SETU7.jpeg', '/SETU8.jpeg', '/SETU9.jpeg', '/SETU10.jpeg', '/SETU11.jpeg', '/SETU12.jpeg'],
      },
      {
        title: 'Meghdrishti',
        category: 'ISRO BAH 2026 — Team Trinova',
        desc: 'GenAI-based cloud removal and reconstruction system for LISS-IV satellite imagery, built for the Bharatiya Antariksh Hackathon 2026.',
        topics: ["cloud-removal","satellite-imagery","remote-sensing","gan","pytorch","image-reconstruction"],
        example: "Compare a cloudy Sentinel-2 scene with the generated reconstruction. Look at where a road meets the cloud edge to see whether it continues plausibly. The hidden stretch is a model estimate and may differ from the actual ground.",
        problem: "Clouds obscure surface details in satellite imagery, leaving gaps in scenes used for land observation.",
        solution: "Meghdrishti generates an estimate of cloud-covered regions so analysts can compare a reconstruction with the original observation.",
        features: ["Process LISS-IV and Sentinel-2 imagery", "Estimate hidden areas with a generative model", "Compare source and reconstructed images"],
        stack: ["Python", "PyTorch", "FastAPI", "GAN"],
        demo: "https://meghdrishti.vercel.app",
        architecture: "A PyTorch generative model reconstructs cloud-covered regions of satellite imagery. FastAPI exposes the model to the interface.",
        results: "Compare the cloud-obscured input with the reconstructed image.",
        link: 'https://github.com/arpbiswas04-coder/Meghdrishti',
        media: ['/MEGHDRISHTI1.jpeg', '/MEGHDRISHTI2.jpeg', '/MEGHDRISHTI3.jpeg', '/MEGHDRISHTI4.jpeg'],
      },
      {
        title: 'Multiple Disease Predictor',
        category: 'HackArena HIT',
        desc: 'An AI-powered diagnostic and wellness advisory system predicting heart and kidney disease risk using custom-trained ML models, with an interactive wellness advisory dashboard.',
        topics: ["heart-disease","kidney-disease","machine-learning","scikit-learn","streamlit"],
        example: "Switch between the heart and kidney examples to see how the input fields change. Each classifier uses its own set of measurements, so the two scores answer different questions. This is an educational demo.",
        problem: "Heart and kidney risk models use different inputs, making it difficult to explore both in one interface.",
        solution: "This educational dashboard brings two prediction models into a single interface with separate forms for each model.",
        features: ["Switch between heart and kidney models", "Enter model-specific measurements", "Review model estimates and wellness information"],
        stack: ["Python", "Streamlit", "scikit-learn", "Pandas", "NumPy"],
        architecture: "A Streamlit interface collects model inputs and passes them to separate heart and kidney disease classifiers.",
        results: "The dashboard displays model estimates alongside wellness information.",
        link: 'https://github.com/arpbiswas04-coder/HACKARENA-HIT',
        media: ["/healthai/home.png", "/healthai/dashboard.png", "/healthai/heart.png", "/healthai/kidney.png", "/healthai/results.png", "/healthai/wellness.png"],
      },
      {
        title: 'Smart Parking System',
        category: 'Embedded Systems',
        desc: 'A smart parking system (built in Tinkercad) with automated entry/exit gating via ultrasonic sensors, real-time slot occupancy tracking, and PIR-based eco power-saving for the display.',
        topics: ["smart-parking","arduino-uno","ultrasonic-sensor","embedded-systems","tinkercad"],
        example: "In Tinkercad, move a simulated car within 30 cm of the entry sensor to trigger the gate. Follow the space counter as the car enters and exits, then watch the display go idle when the motion sensor detects no activity.",
        problem: "A parking gate needs to respond to arriving vehicles while keeping the available-space count accurate as cars leave.",
        solution: "An Arduino simulation coordinates gate movement, space counting and a motion-sensitive display.",
        features: ["Detect approaching vehicles with ultrasonic sensors", "Operate entry and exit gates independently", "Reduce display power use when the lot is idle"],
        stack: ["Arduino", "C++", "Tinkercad"],
        architecture: "An Arduino reads ultrasonic sensors and drives servo gates. A motion sensor controls the display when the lot is idle.",
        results: "The Tinkercad simulation tracks available spaces as vehicles enter and leave.",
        link: 'https://github.com/arpbiswas04-coder/Smart-Parking-System',
        media: ["/smart-parking/wiring.png", "/smart-parking/schematic-1.png", "/smart-parking/schematic-2.png", "/smart-parking/components.png"],
      },
    ] },
    { title: 'Personal', projects: [
      {
        title: "WebSticky",
        category: "Chrome Extension",
        desc: "A Chrome extension for leaving sticky notes, highlights and checklists beside the text they refer to. Reopen a page and WebSticky looks for the passages you marked.",
        topics: ["chrome-extension","web-annotation","sticky-notes","react","typescript"],
        example: "Highlight a tricky step in a tutorial and pin a checklist beside it. When you return, open the side panel to see what you still need to try.",
        problem: "A bookmark saves the page, but finding the paragraph that prompted a question can mean reading the whole article again.",
        solution: "WebSticky keeps each note with its page and uses the selected text and surrounding context to find the passage again after edits.",
        features: [
          "Highlight text and pin notes to specific parts of a page",
          "Set reminders and review notes in the Chrome side panel",
          "Search across saved notes and export a backup",
        ],
        stack: ["TypeScript", "React", "WXT", "Chrome Extensions API"],
        architecture: "A content script matches saved quotes against page text and draws highlights with the CSS Custom Highlight API. The extension stores notes locally and schedules reminders with Chrome alarms.",
        results: "Notes stay available without an account. If a passage changes too much to match reliably, WebSticky keeps the note for manual reattachment.",
        link: "https://github.com/arpbiswas04-coder/WebSticky",
        demo: "https://websticky.vercel.app/",
        demoLabel: "Visit",
        media: gallery("WebSticky "),
      },
      {
        title: "Heartlab",
        category: "Deep Learning & Medical Imaging",
        desc: "An interactive dashboard for two educational experiments in cardiac data analysis. Explore how neural networks classify ECG beats and trace the left atrium in MRI scans.",
        topics: ["ecg-classification","mri-segmentation","pytorch","monai","3d-unet"],
        example: "Select supraventricular beats in the ECG explorer and filter for mistakes. Switch between the original and refined models to see how many beats each classified as normal.",
        problem: "The original classifier reached 97.19% accuracy but missed more than a third of supraventricular beats. Overall accuracy hid that gap.",
        solution: "Three additional networks recheck normal and supraventricular predictions. A separate MRI experiment compares predicted left atrium boundaries with reference annotations.",
        features: [
          "Filter ECG waveforms by true class and prediction outcome",
          "Compare confusion matrices, precision and recall across five beat classes",
          "Review MRI probability maps alongside reference outlines and per-scan Dice scores",
        ],
        stack: ["Python", "PyTorch", "MONAI", "Jupyter", "JavaScript"],
        architecture: "PyTorch networks classify individual ECG beats. A MONAI 3D U-Net segments MRI volumes from a separate dataset. The dashboard displays saved results offline without a Python server.",
        results: "On 21,892 test beats, supraventricular recall rose from 65.11% to 84.17%. The U-Net averaged 0.7452 Dice on the four validation scans also used to select the checkpoint. Neither experiment has clinical validation.",
        link: "https://github.com/arpbiswas04-coder/Heart-Problem-Prediction",
        demo: "https://arpbiswas04-coder.github.io/Heart-Problem-Prediction/",
        media: gallery("Heartlab "),
      },
      {
        title: "Humanoid",
        category: "Reinforcement Learning",
        desc: "A simulated humanoid learns to balance and walk in MuJoCo. Soft Actor-Critic trains the robot to control 17 motors using rewards alone, without demonstrations or scripted footsteps.",
        topics: ["reinforcement-learning","mujoco","soft-actor-critic","robotics","pytorch"],
        example: "Watch the 100K, 500K and 600K controllers start from the same pose. Compare how long each stays upright and how far it travels before losing balance.",
        problem: "A robot can earn rewards for moving forward even if it soon falls. How can we tell which stage of training produces the steadiest walk?",
        solution: "I saved controllers throughout two training runs and tested each from the same 20 starting poses, measuring balance and forward displacement separately.",
        features: [
          "Replay three training checkpoints side by side",
          "Compare the original and revised reward functions",
          "Track time upright, forward displacement and total reward",
        ],
        stack: ["Python", "MuJoCo", "Gymnasium", "Stable-Baselines3", "PyTorch"],
        architecture: "Gymnasium supplies joint and contact data from MuJoCo to a neural network. Soft Actor-Critic learns continuous motor commands, and a separate evaluation uses fixed starting conditions for each controller.",
        results: "The 600K controller stayed upright for all 15 seconds in 14 of 20 trials. The tuned 800K controller travelled the farthest on average at 5.17 metres.",
        link: "https://github.com/arpbiswas04-coder/Humanoid",
        media: [
          "/humanoid/11-100k-500k-550k.mp4",
          "/humanoid/12-100k-500k-600k.mp4",
          "/humanoid/14-100k-500k-700k.mp4",
          "/humanoid/compare-600k-900k-950k.mp4",
          "/humanoid/tuned-1000k.mp4",
        ],
      },
      {
        title: "Quakes",
        category: "Machine Learning & Geospatial Visualization",
        desc: "An interactive 3D globe for exploring historical earthquakes, following live USGS reports and comparing annual earthquake forecasts with recorded events.",
        topics: ["earthquake-forecasting","machine-learning","threejs","usgs","backtesting"],
        example: "Replay 2025 around Japan, then switch on the forecast layer to see which earthquakes fell inside the areas the model ranked highest.",
        problem: "A map of past earthquakes shows where activity clusters, but how well do those patterns carry over to a new year?",
        solution: "Quakes estimates the annual chance of at least one magnitude 5.5 or larger earthquake in each of 16,200 grid cells. It cannot predict the exact time or location of an event.",
        features: [
          "Replay seismic activity from 1990 onward alongside tectonic plate boundaries",
          "Filter live USGS reports by magnitude, location and time window",
          "Compare two forecast models with historical frequencies from 2014 through 2025",
        ],
        stack: ["Python", "scikit-learn", "JavaScript", "Three.js", "Canvas"],
        architecture: "Python groups USGS records into 2° × 2° cells and trains models on earlier years. Three.js and Canvas display the forecasts and observed earthquakes on a globe.",
        results: "In the 2025 backtest, the top 5% of cells ranked by the V3 model included 204 of the 257 cells that recorded an M5.5+ earthquake (79.38% coverage).",
        link: "https://github.com/arpbiswas04-coder/Earthquake-Prediction",
        demo: "https://arpbiswas04-coder.github.io/Earthquake-Prediction/",
        media: gallery("Quakes "),
      },
      {
        title: "Rocket Catch 3D",
        category: "Reinforcement Learning",
        desc: "A neural controller steers a descending booster and coordinates two tower arms to catch it in a 3D simulation.",
        topics: ["mujoco","imitation-learning","ppo","control-systems","robotics","pytorch"],
        example: "Watch the last few metres of descent. The booster has to slow down and line up with the tower while the arms move into position. Even a gentle descent can miss the catch if the booster drifts sideways.",
        problem: "A descending booster has to align with a narrow tower while the catcher arms close at precisely the right moment.",
        solution: "A simulated controller learns from demonstrations and reinforcement learning to coordinate the booster and both catcher arms.",
        features: ["Coordinate three engine throttles", "Steer the booster and control yaw", "Inspect the catch in an interactive 3D viewer"],
        stack: ["Python", "MuJoCo", "PyTorch", "PPO"],
        architecture: "A neural controller learns from demonstrations and PPO in MuJoCo. It coordinates three throttles, thrust direction and two catcher arms.",
        results: "The interactive viewer shows how the booster aligns with a single recovery tower.",
        link: "https://github.com/arpbiswas04-coder/Rocket-Catch-3D-Reinforcement-learning",
        media: [
          "/Catcher1.mp4", "/Catcher2.mp4",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Rocket-Catch-3D-Reinforcement-learning/HEAD/media/previews/3d-polished-tower.png",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Rocket-Catch-3D-Reinforcement-learning/HEAD/media/previews/3d-polished-close.png",
        ],
      },
      {
        title: "Rocket Land 3D",
        category: "Reinforcement Learning",
        desc: "A neural pilot trained on demonstrations guides an off-center booster back to the pad and lands it on four legs.",
        topics: ["aerospace","autonomous-systems","reinforcement-learning","python","pytorch"],
        example: "At each step the pilot reads 23 values and adjusts throttle, two gimbal angles and yaw torque. In the flight monitor, watch which leg touches first to see how much tilt remains at touchdown.",
        problem: "An off-center booster needs to correct sideways drift and slow its descent without tipping over or bouncing on contact.",
        solution: "A neural pilot learns from demonstration flights to steer back to the pad, brake and settle on four legs.",
        features: ["Simulate six degrees of freedom", "Model contact at each landing leg", "Inspect landings in a 3D flight monitor"],
        stack: ["Python", "MuJoCo", "PyTorch", "Stable-Baselines3", "Pygame"],
        architecture: "A six-degree-of-freedom simulation models contact at each landing leg. Demonstrations and dataset aggregation train the neural pilot.",
        results: "In recorded simulator tests, the pilot landed 59 of 60 distant starts and all 30 inbound starts.",
        link: "https://github.com/arpbiswas04-coder/Rocket-Land-3D-Reinforcement-Learning",
        media: [
          "/Land1.1.mp4", "/Land2.mp4", "/rocket-land-descent.png",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Rocket-Land-3D-Reinforcement-Learning/HEAD/media/descent-v3-landed.png",
        ],
      },
      {
        title: "RocketLab — Training an AI to Land a Rocket",
        category: "Reinforcement Learning",
        desc: "A PPO agent learns to land in LunarLander-v3. A dashboard replays flights alongside telemetry, rewards, and landing outcomes.",
        topics: ["lunar-lander","gymnasium","ppo","reward-shaping","data-visualization"],
        example: "Pick two runs with different reward settings. Replay their final approaches and compare the telemetry to see when each agent starts braking and how that affects touchdown speed.",
        problem: "An episode reward alone makes it hard to tell why a landing failed or how a change to training affected the flight.",
        solution: "RocketLab pairs each recorded flight with its telemetry and reward history so a viewer can trace a landing back to the agent’s decisions.",
        features: ["Train a PPO agent in LunarLander-v3", "Replay recorded episodes with telemetry", "Compare reward shaping experiments"],
        stack: ["Python", "Gymnasium", "PyTorch", "PPO"],
        demo: "https://rocket-lab-sigma.vercel.app",
        architecture: "A PPO agent trains in Gymnasium’s LunarLander-v3. Recorded episodes feed a static playback dashboard.",
        results: "Compare reward shaping experiments through flight replays, telemetry and episode outcomes.",
        link: "https://github.com/arpbiswas04-coder/Training-an-AI-to-land-a-rocket-reinforcement-learning-",
        media: [
          "https://raw.githubusercontent.com/arpbiswas04-coder/Training-an-AI-to-land-a-rocket-reinforcement-learning-/HEAD/frontend/data/flights-0hffwtz6/episode-01.jpg",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Training-an-AI-to-land-a-rocket-reinforcement-learning-/HEAD/frontend/data/flights-0hffwtz6/episode-02.jpg",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Training-an-AI-to-land-a-rocket-reinforcement-learning-/HEAD/frontend/data/flights-0hffwtz6/episode-03.jpg",
          "https://raw.githubusercontent.com/arpbiswas04-coder/Training-an-AI-to-land-a-rocket-reinforcement-learning-/HEAD/frontend/data/flights-0hffwtz6/episode-04.jpg",
        ],
      },
      {
        title: "Image Classification",
        category: "Computer Vision",
        desc: "An image classification project exploring happy and sad image recognition with machine learning.",
        example: "Try an original photo and a tighter crop. Compare the happy or sad label and its confidence across both uploads to see how framing affects the prediction. The score describes the classifier’s output, not the person’s mood.",
        problem: "A trained image classifier is difficult to test for someone who cannot run a machine learning notebook.",
        solution: "Mood Machine gives the classifier a web interface that displays its Happy or Sad label and confidence for each upload.",
        features: ["Upload an image in the browser", "Run inference through a hosted API", "Compare the predicted label with its confidence score"],
        stack: ["React", "FastAPI", "TensorFlow", "Python"],
        architecture: "React sends an uploaded image to a FastAPI endpoint that runs a TensorFlow classifier.",
        results: "The interface displays the predicted class and the model’s confidence.",
        demo: "https://image-classification-happy-sad.vercel.app",
        link: "https://github.com/arpbiswas04-coder/ImageClassification-Happy-Sad-",
        media: gallery("Image Classificaation "),
      },
      {
        title: "Flappy Bird DQN",
        category: "Reinforcement Learning",
        desc: "A reinforcement learning project training a Deep Q-Network agent to play Flappy Bird and learn from its interactions with the game.",
        example: "At each gap the network estimates the future reward for flapping or waiting. Experience replay lets it revisit earlier decisions, including those made several frames before a collision.",
        problem: "A game score alone cannot show how an agent learned when to flap and when to fall between pipes.",
        solution: "The project connects a Deep Q-Network to a game viewer so visitors can see the decisions behind a run.",
        features: ["Train with experience replay", "Watch the trained agent play", "Track performance through a live dashboard"],
        stack: ["Python", "PyTorch", "FastAPI", "React", "WebSockets"],
        architecture: "A PyTorch Deep Q-Network trains with experience replay and a target network. The dashboard receives game updates over WebSockets.",
        results: "Watch the trained agent navigate pipes and track its performance across games.",
        demo: "https://flappy-bird-dqn-vo2r.onrender.com",
        link: "https://github.com/arpbiswas04-coder/FlappyBird-DQN",
        media: gallery("Flappy Bird "),
      },
      {
        title: 'GitHub Developer Card Generator',
        category: 'AI Agents & Automation',
        desc: 'An AI-powered developer card generator that orchestrates intelligent agents to analyze GitHub profiles and render high-fidelity, interactive developer cards with curated aesthetic themes.',
        topics: ["github-api","gemini-api","mcp","fastapi","python","docker"],
        example: "Enter a public GitHub username and review the generated summary. Switch themes with the same profile to see which layout keeps the most important details readable on a small card.",
        problem: "A developer’s work is spread across a profile and multiple repositories, making it hard to summarize in a shareable format.",
        solution: "The generator gathers GitHub data and turns selected profile highlights into a themed developer card.",
        features: ["Analyze a public GitHub profile", "Generate a compact developer summary", "Preview different visual themes"],
        stack: ["Google ADK", "FastMCP", "FastAPI", "Gemini", "React"],
        architecture: "Google ADK agents use FastMCP tools to analyze GitHub profile data. FastAPI connects the agents to the card editor.",
        results: "Generate a developer card from a GitHub profile and explore different visual themes.",
        link: 'https://github.com/arpbiswas04-coder/Github-card-generator',
        media: ['/GITHUB_CARD1.jpeg'],
      },
      {
        title: 'ArenaX Chess',
        category: 'AI-Powered Web App',
        desc: 'A premium, AI-powered single-page chess platform with immersive game modes, a real-time AI tutor, and multiple engine difficulty levels.',
        topics: ["chess","ai-tutor","chess-engine","browser-game","javascript","llm"],
        example: "Ask the tutor how to respond to a check. It receives the board position in Forsyth–Edwards Notation (FEN) and the legal moves from Chess.js, so it can discuss escapes available in that exact position.",
        problem: "A chess player practicing alone can see the result of a move but may need help understanding the position.",
        solution: "ArenaX pairs an interactive chessboard with a tutor that uses the current board position to discuss possible moves.",
        features: ["Validate legal moves in the browser", "Play at different difficulty levels", "Ask an AI tutor about the current position"],
        stack: ["JavaScript", "Chess.js", "Tailwind CSS", "Gemini"],
        demo: "https://arena-x-chess.vercel.app",
        architecture: "Chess.js maintains the board and validates moves. A Gemini tutor provides feedback during play.",
        results: "Play against different difficulty levels and review positions with the tutor.",
        link: 'https://github.com/arpbiswas04-coder/ArenaX-Chess',
        media: ['/ARENA1.jpeg', '/ARENA2.jpeg', '/ARENA3.jpeg', '/ARENA4.jpeg', '/ARENA5.jpeg', '/ARENA6.jpeg'],
      },
      {
        title: 'Enterprise AI Interviewer',
        category: 'Vibecodethon — Team Vector',
        desc: "An adaptive, multi-turn AI technical interview agent that conducts realistic, personalized interviews grounded in a candidate's actual learning journey — not a scripted quiz.",
        topics: ["mock-interview","adaptive-learning","ai-interviewer","gemini-api","fastapi","python"],
        example: "If you describe a project from the cohort, the interviewer can pick up on a tool you mentioned and ask why you chose it. Your earlier answer supplies context for the next question.",
        problem: "A fixed interview script misses what a learner actually built and cannot probe the reasoning behind an unexpected answer.",
        solution: "The interviewer uses the candidate’s learning history to choose an opening question and adapts the conversation as they respond.",
        features: ["Ground questions in a 31-day AI cohort", "Carry context across interview turns", "Generate follow-ups from earlier answers"],
        stack: ["Python", "FastAPI", "Gemini"],
        architecture: "A FastAPI backend gives Gemini the learner’s cohort context and previous answers to guide follow-up questions.",
        results: "The interview adapts to the candidate’s work across a 31-day enterprise AI cohort.",
        link: 'https://github.com/arpbiswas04-coder/Vibecodethon',
        media: ['/INTERVIEW1.jpeg', '/INTERVIEW2.jpeg', '/INTERVIEW3.jpeg', '/INTERVIEW4.jpeg', '/INTERVIEW5.jpeg', '/INTERVIEW6.jpeg'],
      },
    ] },
  ];

  const experience: TimelineItem[] = [
    { type: 'year', role: 'First Year', company: '2025', period: 'SGPA: 9.58' },
    { type: 'event', title: 'HackArena HIT', desc: 'Built a multiple disease predictor for heart and kidney disease risk.' },
    { type: 'event', title: 'UIDAI Hackathon 2026', desc: 'Built an Aadhaar fraud and anomaly detection system using Isolation Forest.' },
    { type: 'year', role: 'Second Year', company: 'Current', period: '2026 — Present' },
    { type: 'event', title: 'Bharatiya Antariksh Hackathon 2026 (ISRO) — Pre-Finalist', desc: 'Building Meghdrishti — GAN-based cloud removal for satellite imagery, with Team Trinova.' },
    { type: 'event', title: 'Vibecodethon (AB Talks) — Finalist', desc: 'Built an adaptive AI technical interview agent, with Team Vector.' },
    { type: 'event', title: 'Tejas India Hackathon — Finalist', desc: 'Built Setu — a Bihar tourism marketplace connecting tourists with local vendors, with Team 4 Loops.' },
    { type: 'event', title: "Build with Bharat 2.0 — Semi-Finalist", desc: 'Built Karigar — a platform connecting traditional artisans with customers, reaching the semi-finals.' },
    { type: 'event', title: "CodeVoyage 2026 — Finalist", desc: 'Built MatchVision — a football video analytics platform tracking players and the ball to reveal team performance insights, with Team 4 LOOPS.' },
    { type: 'event', title: "WhyCode4U × IIT Guwahati Hackathon 2026 — Finalist", desc: 'Qualified for the finals of the WhyCode4U × IIT Guwahati Hackathon 2026.' },
    { type: 'event', title: "Hackyard Build 2026 — Finalist", desc: 'Reached the final round of Hackyard Build 2026.' },
    { type: 'event', title: "Hack4Haldia 2026 (MLH) — Winner", desc: 'Built FUNBOARD — a real-time collaborative whiteboard for brainstorming and sketching, with Team 4 LOOPS.' },
    { type: 'event', title: "MLH Hacktoberfest 2026 — Winner", desc: 'Built Type.e — an interactive typing platform with races, practice sessions, and performance tracking, with Team 4 LOOPS.' },
    { type: 'event', title: "NASA Space Apps Challenge 2026, Haldia — Winner", desc: 'Built Aero Atlas — a Mars exploration simulator with 3D terrain and oxygen-aware route planning, with Team 4 Loops.' },
    { type: 'event', title: 'BUG BUSTERS: CODE KOLKATA 2026 — Winner', desc: 'Built Maitri with Team 4 Loops — an Android safety app that sends SOS alerts to nearby responders and trusted contacts.' },
    { type: 'event', title: 'Space Robotics & Microwave Technology Summit & Business Pitch Competition — Winner', desc: 'Built Aero Atlas 2.0 with Team 4 Loops — a browser simulator for planning routes and exploring Mars and the Moon in first person.' },
    { type: 'event', title: 'LARPATHON', desc: 'Built AWKWARD — a 3D browser game where players race to finish six tasks at an Indian family gathering before their social battery runs out.' },

  ];

  const skillCategories = [
    {
      category: 'LANGUAGES',
      skills: ['C', 'C++', 'Python'],
    },
    {
      category: 'ML & DATA SCIENCE',
      skills: ['PyTorch', 'TensorFlow', 'Scikit-learn', 'Pandas', 'NumPy', 'SciPy', 'Matplotlib', 'OpenCV'],
    },
    {
      category: 'BACKEND & APIS',
      skills: ['FastAPI'],
    },
    {
      category: 'CLOUD & DEPLOYMENT',
      skills: ['Google Cloud', 'Render', 'Firebase', 'Vercel'],
    },
    {
      category: 'DATABASE',
      skills: ['MySQL'],
    },
    {
      category: 'TOOLS',
      skills: ['Git', 'GitHub'],
    },
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className={`fixed inset-0 z-40 backdrop-blur-sm cursor-pointer ${selected ? 'bg-black/20' : 'bg-black/70'}`}
            />

            {/* Drawer Container */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full sm:max-w-xl md:max-w-2xl bg-[#333333] border-l border-white/10 text-white shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between p-4 sm:p-6 bg-[#333333] border-b border-white/10">
                <div className="flex items-center gap-3">
                  {activeTab !== 'MENU' && (
                    <button
                      onClick={() => {
                        setSelected(null);
                        setActiveTab('MENU');
                      }}
                      aria-label="Back to navigation"
                      className="p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-[#CCFF00] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  <div>
                    <h3 className="font-display text-xl tracking-wider text-white uppercase flex items-center gap-2">
                      {activeTab === 'MENU' ? 'NAVIGATION' : activeTab === 'EXPERIENCE' ? 'JOURNEY' : activeTab}
                    </h3>
                    <p className="font-mono text-xs text-[#CCFF00]">ARPAN // DIGITAL PORTFOLIO</p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  aria-label="Close panel"
                  className="shrink-0 w-10 h-10 rounded-full border border-white/20 hover:border-[#CCFF00] bg-white/5 hover:bg-[#CCFF00] text-white hover:text-black flex items-center justify-center transition-all duration-300 active:scale-95 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div ref={drawerBody} className="drawer-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 md:p-8 space-y-8">
                {/* MENU TAB */}
                {activeTab === 'MENU' && (
                  <div className="space-y-4">
                    <p className="font-mono text-xs text-white/50 tracking-widest uppercase mb-6">
                      // SELECT DESTINATION
                    </p>
                    <div className="grid grid-cols-1 gap-3">
                      {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              if (item.id === 'TEAM') {
                                location.hash = '4-loops';
                                onClose();
                              } else setActiveTab(item.id as TabType);
                            }}
                            className="group relative flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-[#CCFF00] hover:text-black transition-all duration-300 text-left overflow-hidden cursor-pointer"
                          >
                            <div className="flex items-center gap-4 relative z-10">
                              <div className="w-10 h-10 rounded-lg border border-white/20 group-hover:border-black/30 flex items-center justify-center bg-black/20 group-hover:bg-black text-[#CCFF00] group-hover:text-[#CCFF00]">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className={`font-display text-2xl tracking-wider uppercase ${item.id === 'TEAM' ? 'text-acid-lime group-hover:text-black' : ''}`}>
                                  {item.label}
                                </h4>
                                <p className="font-sans text-xs text-white/60 group-hover:text-black/80 font-medium">
                                  {item.desc}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-lg group-hover:translate-x-1 transition-transform relative z-10">
                              →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ABOUT TAB */}
                {activeTab === 'ABOUT' && (
                  <div className="space-y-6 font-sans">
                    <div className="p-6 rounded-2xl border border-white/10 bg-white/5 space-y-4">
                      <h4 className="font-display text-2xl text-[#CCFF00] uppercase tracking-wide">
                        BIO & VISION
                      </h4>
                      <p className="text-white/80 leading-relaxed text-sm md:text-base">
                        I'm Arpan — a second-year Computer Science student, developer, and engineering team lead. I enjoy building at the intersection of software, AI, and creative technology, turning complex ideas into practical and engaging digital experiences.
                      </p>
                      <p className="text-white/70 leading-relaxed text-sm">
                        My team, 4 Loops, has won <strong className="text-acid-lime">five hackathons</strong>. As team lead, I want to give new ideas room to grow into projects while continuing to improve the ones we already have. My goal is to make technology more accessible by listening to the people who use it, simplifying confusing steps, and designing for different needs and abilities.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4 font-mono text-xs">
                      <div className="p-4 rounded-xl border border-white/10 bg-white/5 group hover:bg-[#CCFF00] transition-all duration-300">
                        <span className="text-white/40 group-hover:text-black block transition-colors">ROLE</span>
                        <span className="text-white group-hover:text-black font-semibold text-sm transition-colors">Team Lead & Developer</span>
                      </div>
                      <div className="p-4 rounded-xl border border-white/10 bg-white/5 group hover:bg-[#CCFF00] transition-all duration-300">
                        <span className="text-white/40 group-hover:text-black block transition-colors">FOCUS</span>
                        <span className="text-[#CCFF00] group-hover:text-black font-semibold text-sm transition-colors">AI Systems & ML Workflows</span>
                      </div>
                      <div className="p-4 rounded-xl border border-white/10 bg-white/5 group hover:bg-[#CCFF00] transition-all duration-300">
                        <span className="text-white/40 group-hover:text-black block transition-colors">EDUCATION</span>
                        <span className="text-white group-hover:text-black font-semibold text-sm transition-colors">B.Tech CSE, AI/ML Specialization</span>
                      </div>
                      <div className="p-4 rounded-xl border border-white/10 bg-white/5 group hover:bg-[#CCFF00] transition-all duration-300">
                        <span className="text-white/40 group-hover:text-black block transition-colors">LOCATION</span>
                        <span className="text-white group-hover:text-black font-semibold text-sm transition-colors">Haldia, West Bengal</span>
                      </div>
                    </div>

                    {/* GitHub & LinkedIn Link Boxes */}
                    <div className="space-y-3 pt-2">
                      <a
                        href="https://github.com/arpbiswas04-coder"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-[#CCFF00] hover:text-black transition-all duration-300 text-left overflow-hidden"
                      >
                        <div className="flex items-center gap-4 relative z-10">
                          <div className="w-10 h-10 rounded-lg border border-white/20 group-hover:border-black/30 flex items-center justify-center bg-black/20 group-hover:bg-black text-[#CCFF00] group-hover:text-[#CCFF00]">
                            <Github className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-display text-2xl tracking-wider uppercase">
                              GITHUB
                            </h4>
                            <p className="font-sans text-xs text-white/60 group-hover:text-black/80 font-medium">
                              arpbiswas04-coder
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-lg group-hover:translate-x-1 transition-transform relative z-10">
                          →
                        </span>
                      </a>

                      <a
                        href="https://www.linkedin.com/in/arpan-biswas-1576a7387/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-[#CCFF00] hover:text-black transition-all duration-300 text-left overflow-hidden"
                      >
                        <div className="flex items-center gap-4 relative z-10">
                          <div className="w-10 h-10 rounded-lg border border-white/20 group-hover:border-black/30 flex items-center justify-center bg-black/20 group-hover:bg-black text-[#CCFF00] group-hover:text-[#CCFF00]">
                            <Linkedin className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-display text-2xl tracking-wider uppercase">
                              LINKEDIN
                            </h4>
                            <p className="font-sans text-xs text-white/60 group-hover:text-black/80 font-medium">
                              Connect with me
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-lg group-hover:translate-x-1 transition-transform relative z-10">
                          →
                        </span>
                      </a>
                    </div>
                  </div>
                )}

                {/* PROJECTS TAB */}
                {activeTab === 'PROJECTS' && (
                  <div className="space-y-6">
                    <p className="font-mono text-xs text-white/50 tracking-widest uppercase">
                      // SELECTED WORKS & ARCHITECTURE
                    </p>
                    {projectSections.map((section) => (
                      <section key={section.title} className="space-y-4" aria-label={`${section.title} projects`}>
                        <h4 className="font-display text-2xl text-[#CCFF00] uppercase tracking-wide">{section.title}</h4>
                        <div className="grid grid-cols-1 gap-4">
                      {section.projects.map((proj, idx) => (
                        <div
                          key={idx}
                          data-selected={selected?.link === proj.link}
                          className="project-card group relative block p-4 sm:p-5 rounded-xl border border-white/10 bg-white/5 hover:bg-acid-lime data-[selected=true]:bg-acid-lime transition-all duration-300 text-left overflow-hidden space-y-3"
                        >
                          {/* Media Gallery Preview Grid (if media.length > 0) */}
                          {proj.media && proj.media.length > 0 && (
                            <div
                              className={`relative z-10 grid gap-2 mb-3 ${proj.portrait ? "grid-cols-4" : "grid-cols-2 min-[440px]:grid-cols-4"}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {proj.media.slice(0, 4).map((mPath, mIdx) => {
                                const isFourthAndHasMore = mIdx === 3 && proj.media.length > 4;
                                const extraCount = proj.media.length - 4;
                                const isVid = mPath.toLowerCase().endsWith('.mp4');

                                return (
                                  <button
                                    type="button"
                                    aria-label={`View ${proj.title} ${isVid ? "video" : "image"} ${mIdx + 1}`}
                                    key={mIdx}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openLightbox(proj.media, mIdx);
                                    }}
                                    className={`relative ${proj.portrait ? "aspect-[738/1599]" : "aspect-video"} rounded-lg overflow-hidden border border-white/10 bg-black/40 cursor-pointer group/thumb hover:border-black transition-colors`}
                                  >
                                    {isVid ? (
                                      <VideoThumbnail src={mPath} />
                                    ) : (
                                      <img
                                        src={proj.portrait || mPath.startsWith('https://') ? mPath : thumbnail(mPath)}
                                        alt={`${proj.title} thumbnail ${mIdx + 1}`}
                                        loading="lazy" decoding="async"
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
                                      />
                                    )}

                                    {isFourthAndHasMore && (
                                      <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] flex items-center justify-center font-mono text-sm font-bold text-[#CCFF00] group-hover/thumb:bg-black/60 transition-colors">
                                        +{extraCount}
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-[#CCFF00] group-hover:text-black/70 group-data-[selected=true]:text-black/70 font-semibold uppercase tracking-wider">
                              {proj.category}
                            </span>
                            <button
                              aria-label={`Show ${proj.title} details`}
                              aria-expanded={selected?.link === proj.link}
                              className="shrink-0 p-2 cursor-pointer after:absolute after:inset-0"
                              onClick={() => setSelected(proj)}
                            >
                              <ExternalLink className="w-4 h-4 text-white/60 group-hover:text-black group-data-[selected=true]:text-black" />
                            </button>
                          </div>

                          <h5 className="font-display text-xl tracking-wide uppercase text-white group-hover:text-black group-data-[selected=true]:text-black">
                            {proj.title}
                          </h5>

                          <p className="font-sans text-xs text-white/70 group-hover:text-black/80 group-data-[selected=true]:text-black/80 leading-relaxed transition-colors">
                            {proj.desc}
                          </p>

                          <div className="flex flex-wrap gap-2 pt-2">
                            {(proj.topics ?? proj.stack).map(t => (
                              <span
                                key={t}
                                className="font-mono text-[10px] px-2.5 py-1 rounded bg-white/10 group-hover:bg-black/10 group-data-[selected=true]:bg-black/10 text-white/80 group-hover:text-black group-data-[selected=true]:text-black font-medium transition-colors"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}

                {/* CERTIFICATES TAB */}
                {activeTab === 'CERTIFICATES' && (
                  <div className="space-y-6">
                    <p className="font-mono text-xs text-white/50 tracking-widest uppercase">// ACHIEVEMENTS & LEARNING CREDENTIALS</p>
                    <div className="grid grid-cols-1 gap-4">
                      {certificates.map((certificate, index) => (
                        <button key={certificate.src} type="button"
                          onClick={() => openLightbox(certificates.map((item) => item.src), index)}
                          aria-label={`View ${certificate.title}`}
                          className="certificate-card group p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-[#CCFF00] hover:text-black transition-all duration-300 text-left space-y-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#CCFF00]">
                          <img src={thumbnail(certificate.src)} alt={certificate.title} loading="lazy" decoding="async"
                            className="w-full h-auto object-contain rounded-lg bg-black/20" />
                          <h4 className="font-sans text-sm font-semibold text-white group-hover:text-black transition-colors">{certificate.title}</h4>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* EXPERIENCE TAB */}
                {activeTab === 'EXPERIENCE' && (
                  <div className="space-y-6">
                    <p className="font-mono text-xs text-white/50 tracking-widest uppercase">
                      // ACADEMICS, PROJECTS & HACKATHON TIMELINE
                    </p>
                    <div className="relative border-l border-white/20 pl-6 space-y-8 ml-2">
                      {experience.map((item, idx) => (
                        <div key={idx} className="relative group">
                          {item.type === 'year' ? (
                            <>
                              <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-[#333333] border-2 border-[#CCFF00] group-hover:bg-[#CCFF00] transition-colors" />
                              <span className="font-mono text-xs text-[#CCFF00]">{item.period}</span>
                              <h4 className="font-display text-xl uppercase text-white mt-1">
                                {item.role}
                              </h4>
                              <p className="font-mono text-xs text-white/50 uppercase">
                                {item.company}
                              </p>
                            </>
                          ) : (
                            <>
                              <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-[#333333] border-2 border-white group-hover:bg-white transition-colors" />
                              <h5 className={`font-sans text-sm font-semibold ${item.title === 'GitHub Dev Card Generator' || item.title === 'ArenaX Chess' ? 'text-white' : 'text-[#CCFF00]'}`}>
                                {item.title}
                              </h5>
                              <p className="font-sans text-xs text-white/70 leading-relaxed mt-1">
                                {item.desc}
                              </p>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RESUME TAB */}
                {activeTab === 'RESUME' && (
                  <div className="space-y-6 font-sans">
                    <div className="p-6 rounded-2xl border border-white/10 bg-white/5 space-y-4">
                      <div className="flex flex-wrap gap-3 items-center justify-between">
                        <h4 className="font-display text-2xl text-white uppercase">CURRICULUM VITAE</h4>
                        <a
                          href="/Arpan-Biswas-CV.pdf"
                          download="Arpan-Biswas-CV.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs px-4 py-2 rounded-lg bg-[#CCFF00] text-black font-bold flex items-center gap-2 hover:bg-white transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>DOWNLOAD CV</span>
                        </a>
                      </div>
                      <p className="text-xs text-white/70 leading-relaxed">
                        Computer Science undergrad specializing in AI and ML, with hands-on experience deploying Python projects using FastAPI, Docker, and Google Cloud Run, and building AI agent systems with Google ADK, Gemini, and MCP.
                      </p>
                    </div>

                    <div className="space-y-6">
                      {skillCategories.map((catGroup, idx) => (
                        <div key={idx} className="space-y-3">
                          <h5 className="font-mono text-xs text-[#CCFF00] uppercase tracking-widest">
                            // {catGroup.category}
                          </h5>
                          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                            {catGroup.skills.map((skill, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-3 rounded-lg border border-white/10 bg-white/5 hover:bg-[#CCFF00] hover:text-black transition-all duration-300 group flex items-center gap-2"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] group-hover:bg-black transition-colors" />
                                <span className="text-white/90 group-hover:text-black font-medium transition-colors">
                                  {skill}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* LET'S BUILD / CONTACT TAB */}
                {activeTab === "LET'S BUILD" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <h4 className="font-display text-3xl text-[#CCFF00] uppercase">START A PROJECT</h4>
                      <p className="font-sans text-xs text-white/70">
                        Have a vision for a world-class application or creative system? Drop a line and let's craft something extraordinary.
                      </p>
                    </div>

                    {formSubmitted ? (
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="p-8 rounded-2xl border border-[#CCFF00] bg-[#CCFF00]/10 text-center space-y-4"
                      >
                        <CheckCircle2 className="w-12 h-12 text-[#CCFF00] mx-auto" />
                        <h4 className="font-display text-2xl text-white uppercase">MESSAGE TRANSMITTED</h4>
                        <p className="font-sans text-xs text-white/80">
                          Thank you! Your message has been routed to Arpan's direct inbox. You will receive a response within 24 hours.
                        </p>
                      </motion.div>
                    ) : (
                      <form onSubmit={handleFormSubmit} className="space-y-6 pt-2">
                        {/* Name Input */}
                        <div className="space-y-1">
                          <label className="font-mono text-xs text-white/60 uppercase block">YOUR NAME *</label>
                          <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Alex Vance"
                            className="w-full bg-transparent border-b border-white/30 focus:border-[#CCFF00] outline-none transition-colors py-3 text-white placeholder-white/30 font-sans text-sm"
                          />
                        </div>

                        {/* Email Input */}
                        <div className="space-y-1">
                          <label className="font-mono text-xs text-white/60 uppercase block">EMAIL ADDRESS *</label>
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            placeholder="alex@company.com"
                            className="w-full bg-transparent border-b border-white/30 focus:border-[#CCFF00] outline-none transition-colors py-3 text-white placeholder-white/30 font-sans text-sm"
                          />
                        </div>

                        {/* Project Type Input */}
                        <div className="space-y-1">
                          <label className="font-mono text-xs text-white/60 uppercase block">PROJECT TYPE</label>
                          <input
                            type="text"
                            value={formData.projectType}
                            onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                            placeholder="e.g. Web App, AI Integration, Full System Lead..."
                            className="w-full bg-transparent border-b border-white/30 focus:border-[#CCFF00] outline-none transition-colors py-3 text-white placeholder-white/30 font-sans text-sm"
                          />
                        </div>

                        {/* Message Textarea */}
                        <div className="space-y-1">
                          <label className="font-mono text-xs text-white/60 uppercase block">PROJECT DETAILS *</label>
                          <textarea
                            required
                            rows={4}
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Tell me about your goals, timelines, and technical requirements..."
                            className="w-full bg-transparent border-b border-white/30 focus:border-[#CCFF00] outline-none transition-colors py-3 text-white placeholder-white/30 font-sans text-sm resize-none"
                          />
                        </div>

                        {/* Submit Button */}
                        <button
                          type="submit"
                          disabled={isSending}
                          className="w-full bg-[#CCFF00] text-black font-bold uppercase tracking-wider py-4 rounded-xl hover:bg-white transition-all shadow-[0_0_20px_rgba(204,255,0,0.3)] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Send className="w-4 h-4" />
                          <span>{isSending ? 'SENDING...' : 'SEND MESSAGE'}</span>
                        </button>

                        {sendError && (
                          <p className="font-mono text-xs text-red-400 text-center mt-2">
                            {sendError}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {isOpen && activeTab === 'PROJECTS' && selected && (
        <ProjectDetails key={selected.link}
          project={selected}
          onClose={() => setSelected(null)}
          onExpand={openLightbox}
          viewingImage={lightboxState.isOpen}
          thumbnail={thumbnail}
        />
      )}
      {/* Fullscreen Lightbox Modal */}
      <MediaLightbox
        isOpen={lightboxState.isOpen}
        media={lightboxState.media}
        currentIndex={lightboxState.currentIndex}
        onClose={closeLightbox}
        onNavigate={(idx) => setLightboxState((prev) => ({ ...prev, currentIndex: idx }))}
      />
    </>
  );
};
