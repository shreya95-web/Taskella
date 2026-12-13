import React, { useState, useEffect } from 'react';
import './App.css';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const API_URL = `${BASE_URL}/api/tasks`;
const JOURNAL_API_URL = `${BASE_URL}/api/journals`;
const BUCKET_API_URL = `${BASE_URL}/api/bucket`;
const VISION_API_URL = `${BASE_URL}/api/vision`;
const RESOLVE_IMAGE_URL = `${BASE_URL}/api/resolve-image`;

function getGuestUserId() {
  let id = localStorage.getItem('taskella_guest_id');
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('taskella_guest_id', id);
  }
  return id;
}

const apiFetch = (url, options = {}) => {
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      'x-user-id': getGuestUserId()
    }
  });
};

const CATEGORIES = [
  { name: 'Personal', emoji: '🌸', tagClass: 'tagPersonal' },
  { name: 'Study', emoji: '📚', tagClass: 'tagStudy' },
  { name: 'Self-Care', emoji: '🎀', tagClass: 'tagSelfCare' },
  { name: 'Shopping', emoji: '🛍️', tagClass: 'tagShopping' }
];

const BUCKET_CATEGORIES = [
  { name: 'Places to visit', emoji: '✈️', tagClass: 'tagShopping' },
  { name: 'Things to learn', emoji: '📚', tagClass: 'tagStudy' },
  { name: 'Personal milestones', emoji: '🏆', tagClass: 'tagPersonal' },
  { name: 'Experiences to try', emoji: '✨', tagClass: 'tagSelfCare' }
];

const FRAME_RATIOS = [
  { key: 'landscape', label: '🖼️ 4:3', cssClass: 'ratioLandscape' },
  { key: 'square', label: '⬜ 1:1', cssClass: 'ratioSquare' },
  { key: 'portrait', label: '📱 3:4', cssClass: 'ratioPortrait' },
  { key: 'full', label: '✨ Full', cssClass: 'ratioFull' }
];

const QUOTE_SWATCHES = ['#fce7f3', '#fef3c7', '#e0f2fe', '#ffe4e6', '#f3e8ff'];

const MOODS = [
  { name: 'Happy', emoji: '🌸' },
  { name: 'Productive', emoji: '✨' },
  { name: 'Calm', emoji: '🌷' },
  { name: 'Tired', emoji: '🌧️' },
  { name: 'Cozy', emoji: '🧸' }
];

const WEEK_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const CAL_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINI_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const CONFETTI_COLORS = ['#f472b6', '#fb7185', '#facc15', '#38bdf8', '#c084fc', '#ff9ec7'];

function toDateStr(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateStr(dateStr) {
  const [y, m, d] = (dateStr || toDateStr(new Date())).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

function formatDateLabel(dateStr) {
  if (!dateStr) return 'Today';
  return parseDateStr(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function formatFullJournalDate(dateStr) {
  return parseDateStr(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function compressImageToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 750;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function getMonthCells(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i);
    cells.push({ dateStr: toDateStr(d), dayNum: d.getDate(), currentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cur = new Date(year, month, d);
    cells.push({ dateStr: toDateStr(cur), dayNum: d, currentMonth: true });
  }
  while (cells.length < 35) {
    const nextDay = cells.length - (firstDay + daysInMonth) + 1;
    const d = new Date(year, month + 1, nextDay);
    cells.push({ dateStr: toDateStr(d), dayNum: d.getDate(), currentMonth: false });
  }
  return cells;
}

function getWeekDays(anchorDateStr) {
  const base = parseDateStr(anchorDateStr);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay());
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push({
      dateStr: toDateStr(d),
      dayName: CAL_HEADERS[i],
      dayNum: d.getDate()
    });
  }
  return days;
}

function getTaskGroup(dueDate, completed) {
  const today = getDateOffset(0);
  const tomorrow = getDateOffset(1);
  const nextWeek = getDateOffset(7);
  const date = dueDate || today;

  if (date < today) {
    if (completed) {
      return { group: 'pastDone', label: formatDateLabel(date), overdue: false };
    }
    return { group: 'overdue', label: formatDateLabel(date), overdue: true };
  }
  if (date === today) {
    return { group: 'today', label: 'Today', overdue: false };
  }
  if (date === tomorrow) {
    return { group: 'tomorrow', label: 'Tomorrow', overdue: false };
  }
  if (date > tomorrow && date <= nextWeek) {
    return { group: 'thisWeek', label: formatDateLabel(date), overdue: false };
  }
  return { group: 'upcoming', label: formatDateLabel(date), overdue: false };
}

function computeStreaks(tasks) {
  const doneTasks = tasks.filter((t) => t.completed);
  const activeDates = new Set(doneTasks.map((t) => t.dueDate || getDateOffset(0)));

  let currentStreak = 0;
  let offset = 0;
  while (activeDates.has(getDateOffset(offset))) {
    currentStreak++;
    offset--;
  }
  if (currentStreak === 0 && activeDates.has(getDateOffset(-1))) {
    offset = -1;
    while (activeDates.has(getDateOffset(offset))) {
      currentStreak++;
      offset--;
    }
  }
  if (currentStreak === 0 && doneTasks.length > 0) {
    currentStreak = 1;
  }

  const sortedDates = Array.from(activeDates).sort();
  let bestStreak = currentStreak;
  let run = 0;
  let prevTime = null;

  sortedDates.forEach((dStr) => {
    const curTime = parseDateStr(dStr).getTime();
    if (prevTime !== null && Math.round((curTime - prevTime) / 86400000) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevTime = curTime;
  });

  const now = new Date();
  const mondayOffset = now.getDay() === 0 ? -6 : 1 - now.getDay();
  const weekHabit = WEEK_DAYS.map((label, idx) => {
    const dStr = getDateOffset(mondayOffset + idx);
    return { label, active: activeDates.has(dStr) };
  });

  return { currentStreak, bestStreak, weekHabit };
}

function buildAnalytics(tasks, range) {
  const doneTasks = tasks.filter((t) => t.completed);
  const countsByDay = [0, 0, 0, 0, 0, 0, 0];

  tasks.forEach((task) => {
    const base = parseDateStr(task.dueDate);
    const jsDay = base.getDay();
    const monIndex = jsDay === 0 ? 6 : jsDay - 1;
    countsByDay[monIndex] += task.completed ? 2 : 1;
  });

  const maxVal = Math.max(...countsByDay, 1);
  const points = countsByDay.map((val, idx) => {
    const x = 20 + idx * 93;
    const y = 112 - Math.round((val / maxVal) * 78);
    return { x, y };
  });

  let curvePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    curvePath += ` Q ${midX} ${points[i].y}, ${midX} ${(points[i].y + points[i + 1].y) / 2}`;
    curvePath += ` T ${points[i + 1].x} ${points[i + 1].y}`;
  }
  const areaPath = `${curvePath} L ${points[points.length - 1].x} 130 L ${points[0].x} 130 Z`;

  let bestIdx = 0;
  countsByDay.forEach((c, i) => {
    if (c > countsByDay[bestIdx]) bestIdx = i;
  });

  const baseRate = tasks.length === 0 ? 0 : Math.round((doneTasks.length / tasks.length) * 100);
  const rangeScore =
    range === 'Day'
      ? baseRate
      : range === 'Month'
      ? Math.min(100, baseRate + 6)
      : baseRate;

  let topCategory = CATEGORIES[0];
  let topCatCount = -1;
  CATEGORIES.forEach((cat) => {
    const count = tasks.filter((t) => t.category === cat.name).length;
    if (count > topCatCount) {
      topCatCount = count;
      topCategory = cat;
    }
  });

  return {
    curvePath,
    areaPath,
    points,
    bestDay: WEEK_DAYS[bestIdx],
    rangeScore,
    topCategory,
    topCatCount
  };
}

function RibbonBow({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none">
      <path
        d="M28 34 L16 52 L24 49 L29 55 L31 36 Z"
        fill="#ffc4dd"
        stroke="#d87093"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M36 34 L48 52 L40 49 L35 55 L33 36 Z"
        fill="#ffc4dd"
        stroke="#d87093"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M30 30 C16 14, 6 22, 10 34 C13 42, 24 38, 30 32 Z"
        fill="#ffd6e7"
        stroke="#d87093"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M34 30 C48 14, 58 22, 54 34 C51 42, 40 38, 34 32 Z"
        fill="#ffd6e7"
        stroke="#d87093"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect
        x="27"
        y="25"
        width="10"
        height="11"
        rx="4"
        fill="#ffadd2"
        stroke="#d87093"
        strokeWidth="2.2"
      />
    </svg>
  );
}

function CornerSparkles({ className }) {
  return (
    <svg className={className} width="46" height="46" viewBox="0 0 46 46" fill="none">
      <path
        d="M22 4 C22 14, 24 16, 34 16 C24 16, 22 18, 22 28 C22 18, 20 16, 10 16 C20 16, 22 14, 22 4 Z"
        fill="#ffd8e8"
        stroke="#e58ab0"
        strokeWidth="1.4"
      />
      <path
        d="M37 26 C37 31, 38 32, 43 32 C38 32, 37 33, 37 38 C37 33, 36 32, 31 32 C36 32, 37 31, 37 26 Z"
        fill="#ffe8a3"
        stroke="#e0b84c"
        strokeWidth="1.2"
      />
      <circle cx="11" cy="34" r="2.2" fill="#f9a8d4" />
    </svg>
  );
}

function PaperclipSticker({ className }) {
  return (
    <svg className={className} viewBox="0 0 40 70" fill="none">
      <path
        d="M26 14 L18 46 C16 53, 25 56, 28 48 L35 20 C38 10, 23 6, 20 17 L12 48 C9 59, 25 64, 29 52 L34 33"
        stroke="#d87093"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TulipDoodle() {
  return (
    <svg width="46" height="58" viewBox="0 0 46 58" fill="none">
      <path
        d="M23 26 C15 26, 13 17, 15 10 L19 15 L23 9 L27 15 L31 10 C33 17, 31 26, 23 26 Z"
        fill="#ffd6e7"
        stroke="#e58ab0"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M23 26 L23 52" stroke="#e58ab0" strokeWidth="1.7" strokeLinecap="round" />
      <path
        d="M23 41 C16 39, 12 34, 13 30 C18 31, 22 35, 23 41 Z"
        fill="#ffe4f0"
        stroke="#e58ab0"
        strokeWidth="1.5"
      />
      <path
        d="M23 45 C30 43, 34 38, 33 34 C28 35, 24 39, 23 45 Z"
        fill="#ffe4f0"
        stroke="#e58ab0"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [dueDate, setDueDate] = useState(getDateOffset(0));
  const [time, setTime] = useState('');
  const [tab, setTab] = useState('today');
  const [insightRange, setInsightRange] = useState('Week');
  const [loading, setLoading] = useState(true);

  const [calMode, setCalMode] = useState('Month');
  const [calCursor, setCalCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(getDateOffset(0));

  const [activeTask, setActiveTask] = useState(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [miniToast, setMiniToast] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);
  const [confetti, setConfetti] = useState([]);
  const [streakPop, setStreakPop] = useState(false);

  // Daily Journal States
  const [journals, setJournals] = useState([]);
  const [journalDate, setJournalDate] = useState(getDateOffset(0));
  const [journalMonthCursor, setJournalMonthCursor] = useState(new Date());
  const [journalMood, setJournalMood] = useState('Productive');
  const [journalContent, setJournalContent] = useState('');
  const [journalSavedAt, setJournalSavedAt] = useState('');
  const [savingJournal, setSavingJournal] = useState(false);

  // Dreams Tab States (Bucket List + Vision Board)
  const [dreamMode, setDreamMode] = useState('bucket');
  const [bucketItems, setBucketItems] = useState([]);
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketCategory, setBucketCategory] = useState('Places to visit');
  const [bucketTargetNote, setBucketTargetNote] = useState('');
  const [bucketFilter, setBucketFilter] = useState('All');

  const [visionCards, setVisionCards] = useState([]);
  const [visionType, setVisionType] = useState('photo');
  const [visionImageUrl, setVisionImageUrl] = useState('');
  const [visionCaption, setVisionCaption] = useState('');
  const [visionQuoteText, setVisionQuoteText] = useState('');
  const [visionSwatch, setVisionSwatch] = useState('#fce7f3');

  // Vision Board Crop & Framing States
  const [visionAspect, setVisionAspect] = useState('landscape');
  const [visionCropX, setVisionCropX] = useState(50);
  const [visionCropY, setVisionCropY] = useState(50);
  const [visionZoom, setVisionZoom] = useState(1);

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropEditingCardId, setCropEditingCardId] = useState(null);
  const [cropPreviewSrc, setCropPreviewSrc] = useState('');
  const [tempAspect, setTempAspect] = useState('landscape');
  const [tempCropX, setTempCropX] = useState(50);
  const [tempCropY, setTempCropY] = useState(50);
  const [tempZoom, setTempZoom] = useState(1);
  const [dragOrigin, setDragOrigin] = useState(null);

  useEffect(() => {
    apiFetch(API_URL)
      .then((res) => res.json())
      .then((data) => {
        setTasks(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.log('Fetch failed:', err);
        setLoading(false);
      });

    apiFetch(JOURNAL_API_URL)
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setJournals(list);
        const todayEntry = list.find((j) => j.date === getDateOffset(0));
        if (todayEntry) {
          setJournalMood(todayEntry.mood || 'Productive');
          setJournalContent(todayEntry.content || '');
          setJournalSavedAt(todayEntry.savedAt || '');
        }
      })
      .catch((err) => console.log('Journal fetch failed:', err));

    apiFetch(BUCKET_API_URL)
      .then((res) => res.json())
      .then((data) => setBucketItems(Array.isArray(data) ? data : []))
      .catch((err) => console.log('Bucket fetch failed:', err));

    apiFetch(VISION_API_URL)
      .then((res) => res.json())
      .then((data) => setVisionCards(Array.isArray(data) ? data : []))
      .catch((err) => console.log('Vision fetch failed:', err));
  }, []);

  const showToastMsg = (msg) => {
    setMiniToast(msg);
    setTimeout(() => setMiniToast(''), 2200);
  };

  // --- JOURNAL HANDLERS ---
  const selectJournalDay = (dateStr) => {
    setJournalDate(dateStr);
    const existing = journals.find((j) => j.date === dateStr);
    if (existing) {
      setJournalMood(existing.mood || 'Productive');
      setJournalContent(existing.content || '');
      setJournalSavedAt(existing.savedAt || '');
    } else {
      setJournalMood('Productive');
      setJournalContent('');
      setJournalSavedAt('');
    }
  };

  const handleImportCompletedTasks = () => {
    const doneForDay = tasks.filter(
      (t) => t.completed && (t.dueDate || getDateOffset(0)) === journalDate
    );
    if (doneForDay.length === 0) {
      showToastMsg('🌸 No completed tasks found for this date yet!');
      return;
    }
    const summaryLine = `✨ Completed today: ${doneForDay
      .map((t) => t.title)
      .join(', ')}.`;
    setJournalContent((prev) =>
      prev.trim() ? `${prev.trim()}\n\n${summaryLine}` : summaryLine
    );
  };

  const saveJournalEntry = async () => {
    setSavingJournal(true);
    const nowTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });
    const stamp = `Last saved: ${nowTime} • Memory kept safe 💖`;

    try {
      const res = await apiFetch(JOURNAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: journalDate,
          mood: journalMood,
          content: journalContent,
          savedAt: stamp
        })
      });
      if (res.ok) {
        const saved = await res.json();
        setJournalSavedAt(stamp);
        setJournals((prev) => {
          const filtered = prev.filter((j) => j.date !== saved.date);
          return [saved, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
        });
        showToastMsg('📔 Journal entry saved! 💖');
      }
    } catch (err) {
      console.log('Save journal error:', err);
    } finally {
      setSavingJournal(false);
    }
  };

  // --- BUCKET LIST & VISION BOARD HANDLERS ---
  const addBucketItem = async (e) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    try {
      const res = await apiFetch(BUCKET_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bucketTitle.trim(),
          category: bucketCategory,
          targetNote: bucketTargetNote.trim()
        })
      });
      if (res.ok) {
        const saved = await res.json();
        setBucketItems([saved, ...bucketItems]);
        setBucketTitle('');
        setBucketTargetNote('');
        showToastMsg('🌈 Added to your Bucket List! ✨');
      }
    } catch (err) {
      console.log('Add bucket error:', err);
    }
  };

  const toggleBucketItem = async (item) => {
    try {
      const res = await apiFetch(`${BUCKET_API_URL}/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !item.completed })
      });
      if (res.ok) {
        const updated = await res.json();
        setBucketItems(bucketItems.map((b) => (b._id === updated._id ? updated : b)));
        if (updated.completed) {
          launchConfetti();
          showToastMsg('🏆 Dream achieved! So proud of you! 💖');
        }
      }
    } catch (err) {
      console.log('Toggle bucket error:', err);
    }
  };

  const removeBucketItem = async (id) => {
    try {
      const res = await apiFetch(`${BUCKET_API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setBucketItems(bucketItems.filter((b) => b._id !== id));
      }
    } catch (err) {
      console.log('Delete bucket error:', err);
    }
  };

  const promoteDreamToToday = async (item) => {
    try {
      const res = await apiFetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `✨ Dream Step: ${item.title}`,
          category: 'Personal',
          dueDate: getDateOffset(0),
          time: '',
          notes: item.targetNote || `From Bucket List (${item.category})`,
          subtasks: []
        })
      });
      if (res.ok) {
        const saved = await res.json();
        setTasks([saved, ...tasks]);
        showToastMsg('📅 Sent to Today’s Schedule! ✨');
      }
    } catch (err) {
      console.log('Promote dream error:', err);
    }
  };

  const handleVisionFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file);
    setVisionImageUrl(compressed);
    setVisionCropX(50);
    setVisionCropY(50);
    setVisionZoom(1);
    openDraftCropper(compressed);
  };

  const openDraftCropper = async (rawSrc) => {
    let resolvedSrc = rawSrc.trim();
    if (!resolvedSrc) return;

    if (!resolvedSrc.startsWith('data:image/')) {
      try {
        const resolveRes = await apiFetch(RESOLVE_IMAGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: resolvedSrc })
        });
        if (resolveRes.ok) {
          const data = await resolveRes.json();
          if (data.imageUrl) {
            resolvedSrc = data.imageUrl;
            setVisionImageUrl(resolvedSrc);
          }
        }
      } catch (err) {
        console.log('Resolve preview error:', err);
      }
    }

    setCropEditingCardId(null);
    setCropPreviewSrc(resolvedSrc);
    setTempAspect(visionAspect);
    setTempCropX(visionCropX);
    setTempCropY(visionCropY);
    setTempZoom(visionZoom);
    setCropModalOpen(true);
  };

  const openExistingCardCropper = (card) => {
    setCropEditingCardId(card._id);
    setCropPreviewSrc(card.imageUrl);
    setTempAspect(card.aspectRatio || 'landscape');
    setTempCropX(card.cropX ?? 50);
    setTempCropY(card.cropY ?? 50);
    setTempZoom(card.zoom || 1);
    setCropModalOpen(true);
  };

  const handleCropPointerDown = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setDragOrigin({
      startX: clientX,
      startY: clientY,
      baseX: tempCropX,
      baseY: tempCropY
    });
  };

  const handleCropPointerMove = (e) => {
    if (!dragOrigin) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const deltaX = ((clientX - dragOrigin.startX) / 240) * 100;
    const deltaY = ((clientY - dragOrigin.startY) / 240) * 100;
    setTempCropX(Math.min(100, Math.max(0, Math.round(dragOrigin.baseX - deltaX))));
    setTempCropY(Math.min(100, Math.max(0, Math.round(dragOrigin.baseY - deltaY))));
  };

  const handleCropPointerUp = () => {
    setDragOrigin(null);
  };

  const applyCropSettings = async () => {
    if (cropEditingCardId) {
      try {
        const res = await apiFetch(`${VISION_API_URL}/${cropEditingCardId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aspectRatio: tempAspect,
            cropX: tempCropX,
            cropY: tempCropY,
            zoom: tempZoom
          })
        });
        if (res.ok) {
          const updated = await res.json();
          setVisionCards(
            visionCards.map((c) => (c._id === updated._id ? updated : c))
          );
          showToastMsg('✂️ Photo crop updated! ✨');
        }
      } catch (err) {
        console.log('Update crop error:', err);
      }
    } else {
      setVisionAspect(tempAspect);
      setVisionCropX(tempCropX);
      setVisionCropY(tempCropY);
      setVisionZoom(tempZoom);
      showToastMsg('✂️ Crop applied! Click + Pin to Board ✨');
    }
    setCropModalOpen(false);
  };

  const addVisionCard = async (e) => {
    e.preventDefault();
    if (visionType === 'photo' && !visionImageUrl.trim()) return;
    if (visionType === 'quote' && !visionQuoteText.trim()) return;

    let finalImageUrl = visionImageUrl.trim();

    if (visionType === 'photo' && !finalImageUrl.startsWith('data:image/')) {
      try {
        const resolveRes = await apiFetch(RESOLVE_IMAGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: finalImageUrl })
        });
        if (resolveRes.ok) {
          const resolved = await resolveRes.json();
          if (resolved.imageUrl) {
            finalImageUrl = resolved.imageUrl;
          }
        }
      } catch (err) {
        console.log('Resolve image error:', err);
      }
    }

    try {
      const res = await apiFetch(VISION_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardType: visionType,
          imageUrl: visionType === 'photo' ? finalImageUrl : '',
          caption: visionCaption.trim(),
          quoteText: visionType === 'quote' ? visionQuoteText.trim() : '',
          accentColor: visionSwatch,
          aspectRatio: visionAspect,
          cropX: visionCropX,
          cropY: visionCropY,
          zoom: visionZoom
        })
      });
      if (res.ok) {
        const saved = await res.json();
        setVisionCards([saved, ...visionCards]);
        setVisionImageUrl('');
        setVisionCaption('');
        setVisionQuoteText('');
        setVisionCropX(50);
        setVisionCropY(50);
        setVisionZoom(1);
        showToastMsg('🖼️ Pinned to your Vision Board! ✨');
      }
    } catch (err) {
      console.log('Add vision error:', err);
    }
  };

  const removeVisionCard = async (id) => {
    try {
      const res = await apiFetch(`${VISION_API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setVisionCards(visionCards.filter((v) => v._id !== id));
      }
    } catch (err) {
      console.log('Delete vision error:', err);
    }
  };

  // --- TASK HANDLERS ---
  const launchConfetti = () => {
    const pieces = Array.from({ length: 48 }, (_, idx) => ({
      id: Date.now() + idx,
      left: Math.round(Math.random() * 98),
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      width: 7 + (idx % 5),
      height: 12 + (idx % 7),
      duration: (1.9 + Math.random() * 1.3).toFixed(2),
      delay: (Math.random() * 0.45).toFixed(2)
    }));
    setConfetti(pieces);
    setTimeout(() => setConfetti([]), 3600);
  };

  const triggerReward = (nextTasks) => {
    const todayStr = getDateOffset(0);
    const todayTasks = nextTasks.filter((t) => (t.dueDate || todayStr) === todayStr);
    const allTodayDone =
      todayTasks.length > 0 && todayTasks.every((t) => t.completed);

    setStreakPop(true);
    setTimeout(() => setStreakPop(false), 700);

    if (allTodayDone) {
      setMiniToast('');
      launchConfetti();
      setShowCelebration(true);
    } else {
      const remainingToday = todayTasks.filter((t) => !t.completed).length;
      showToastMsg(
        remainingToday > 0
          ? `🎀 Task done! ${remainingToday} more for Today ✨`
          : '🎀 Task completed! ✨'
      );
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const res = await apiFetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          dueDate,
          time: time.trim(),
          notes: '',
          subtasks: []
        })
      });
      if (res.ok) {
        const saved = await res.json();
        setTasks([saved, ...tasks]);
        setTitle('');
        setTime('');
      }
    } catch (err) {
      console.log('Add error:', err);
    }
  };

  const toggleDone = async (e, task) => {
    e.stopPropagation();
    const markingComplete = !task.completed;
    try {
      const res = await apiFetch(`${API_URL}/${task._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: markingComplete })
      });
      if (res.ok) {
        const updated = await res.json();
        const nextTasks = tasks.map((t) => (t._id === updated._id ? updated : t));
        setTasks(nextTasks);
        if (markingComplete) {
          triggerReward(nextTasks);
        }
      }
    } catch (err) {
      console.log('Update error:', err);
    }
  };

  const removeTask = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await apiFetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setTasks(tasks.filter((t) => t._id !== id));
        if (activeTask && activeTask._id === id) {
          setActiveTask(null);
        }
      }
    } catch (err) {
      console.log('Delete error:', err);
    }
  };

  const openNoteEditor = (task) => {
    setActiveTask(task);
    setNoteTitle(task.title);
    setNoteText(task.notes || '');
    setSubtasks(task.subtasks || []);
    setNewSubtask('');
  };

  const addSubtaskItem = () => {
    if (!newSubtask.trim()) return;
    setSubtasks([...subtasks, { text: newSubtask.trim(), done: false }]);
    setNewSubtask('');
  };

  const toggleSubtaskItem = (idx) => {
    setSubtasks(
      subtasks.map((item, i) => (i === idx ? { ...item, done: !item.done } : item))
    );
  };

  const deleteSubtaskItem = (idx) => {
    setSubtasks(subtasks.filter((_, i) => i !== idx));
  };

  const saveNoteChanges = async () => {
    if (!activeTask) return;
    setSavingNote(true);
    try {
      const res = await apiFetch(`${API_URL}/${activeTask._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: noteTitle.trim() || activeTask.title,
          notes: noteText,
          subtasks
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks(tasks.map((t) => (t._id === updated._id ? updated : t)));
        setActiveTask(null);
      }
    } catch (err) {
      console.log('Save note error:', err);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSelectCalendarDate = (dateStr) => {
    setSelectedDate(dateStr);
    setDueDate(dateStr);
  };

  const shiftCalendar = (dir) => {
    const next = new Date(calCursor);
    if (calMode === 'Month') {
      next.setMonth(next.getMonth() + dir);
    } else if (calMode === 'Week') {
      next.setDate(next.getDate() + dir * 7);
      const nextStr = toDateStr(next);
      setSelectedDate(nextStr);
      setDueDate(nextStr);
    } else {
      next.setDate(next.getDate() + dir);
      const nextStr = toDateStr(next);
      setSelectedDate(nextStr);
      setDueDate(nextStr);
    }
    setCalCursor(next);
  };

  const jumpToToday = () => {
    const now = new Date();
    const todayStr = toDateStr(now);
    setCalCursor(now);
    setSelectedDate(todayStr);
    setDueDate(todayStr);
  };

  const today = getDateOffset(0);
  const tomorrow = getDateOffset(1);
  const doneCount = tasks.filter((t) => t.completed).length;
  const remaining = tasks.length - doneCount;
  const percent = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);
  const stats = buildAnalytics(tasks, insightRange);
  const streakData = computeStreaks(tasks);

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (percent / 100) * ringCircumference;

  const renderCard = (task) => {
    const cat = CATEGORIES.find((c) => c.name === task.category) || CATEGORIES[0];
    const info = getTaskGroup(task.dueDate, task.completed);
    const itemCount = (task.subtasks || []).length;
    const hasNotes = Boolean(task.notes && task.notes.trim());

    return (
      <div
        key={task._id}
        onClick={() => openNoteEditor(task)}
        className={`taskItem taskCardClickable ${info.overdue ? 'taskItemOverdue' : ''}`}
      >
        <div className="taskLeft">
          <button
            className={`checkBtn ${task.completed ? 'checkBtnDone' : ''}`}
            onClick={(e) => toggleDone(e, task)}
          >
            {task.completed ? '✓' : ''}
          </button>
          <div>
            <p className={`taskTitle ${task.completed ? 'taskTitleDone' : ''}`}>
              {cat.emoji} {task.title}
            </p>
            <div className="taskMeta">
              <span className={`miniBadge ${cat.tagClass}`}>
                {cat.emoji} {task.category}
              </span>
              <span className="timeBadge">
                {info.label}
                {task.time ? `, ${task.time}` : ''}
              </span>
              {(hasNotes || itemCount > 0) && (
                <span className="notePreviewBadge">
                  📝 {itemCount > 0 ? `${itemCount} items` : 'Note'}
                </span>
              )}
            </div>
          </div>
        </div>

        <button className="deleteBtn" onClick={(e) => removeTask(e, task._id)}>
          Delete 🗑️
        </button>
      </div>
    );
  };

  const timelineGroups = [
    { key: 'overdue', heading: '⚠️ Overdue', overdue: true },
    { key: 'today', heading: '📅 Today', overdue: false },
    { key: 'tomorrow', heading: '🌷 Tomorrow', overdue: false },
    { key: 'thisWeek', heading: '🎀 This week', overdue: false },
    { key: 'upcoming', heading: '✨ Upcoming', overdue: false },
    { key: 'pastDone', heading: '💖 Completed Earlier', overdue: false }
  ];

  const monthHeading = calCursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
  const monthCells = getMonthCells(calCursor);
  const weekDays = getWeekDays(selectedDate);
  const selectedDayTasks = tasks.filter((t) => (t.dueDate || today) === selectedDate);

  const journalMonthTitle = journalMonthCursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
  const journalMonthCells = getMonthCells(journalMonthCursor);
  const journalEntryDates = new Set(
    journals.filter((j) => j.content && j.content.trim()).map((j) => j.date)
  );
  const doneForJournalDate = tasks.filter(
    (t) => t.completed && (t.dueDate || today) === journalDate
  ).length;

  const bucketDoneCount = bucketItems.filter((b) => b.completed).length;
  const bucketPercent =
    bucketItems.length === 0
      ? 0
      : Math.round((bucketDoneCount / bucketItems.length) * 100);
  const filteredBucketItems =
    bucketFilter === 'All'
      ? bucketItems
      : bucketItems.filter((b) => b.category === bucketFilter);

  const totalChars =
    noteText.length + subtasks.reduce((sum, item) => sum + item.text.length, 0);

  const activeCropRatioObj =
    FRAME_RATIOS.find((r) => r.key === tempAspect) || FRAME_RATIOS[0];

  return (
    <div className="pageWrapper">
      {confetti.length > 0 && (
        <div className="confettiLayer">
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className="confettiRibbon"
              style={{
                left: `${piece.left}%`,
                width: `${piece.width}px`,
                height: `${piece.height}px`,
                backgroundColor: piece.color,
                animationDuration: `${piece.duration}s`,
                animationDelay: `${piece.delay}s`
              }}
            />
          ))}
        </div>
      )}

      {showCelebration && (
        <div
          className="celebrateOverlay"
          onClick={() => setShowCelebration(false)}
        >
          <div
            className="celebrateModal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="celebrateBadgeRing">🎀</div>
            <h2 className="celebrateTitle">All Today&apos;s Tasks Done!</h2>
            <p className="celebrateSub">
              You crushed every goal on your list today. Keep that sparkle going! ✨
            </p>

            <div className="celebrateStreakBox">
              <p className="celebrateStreakCount">
                🔥 {streakData.currentStreak} Day Streak Locked In!
              </p>
              <div className="habitWeekRow">
                {streakData.weekHabit.map((day) => (
                  <div
                    key={day.label}
                    className={`habitDayBubble ${day.active ? 'habitDayActive' : ''}`}
                  >
                    <span>{day.label}</span>
                    <span>{day.active ? '💖' : '○'}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="celebrateBtn"
              onClick={() => setShowCelebration(false)}
            >
              Yay, Keep Going! 💕
            </button>
          </div>
        </div>
      )}

      {miniToast && <div className="miniToast">{miniToast}</div>}

      <div className="topRightDoodles">
        <svg width="34" height="24" viewBox="0 0 34 24" fill="none">
          <path
            d="M17 12 C9 3, 2 9, 6 15 C9 19, 15 15, 17 12 Z M17 12 C25 3, 32 9, 28 15 C25 19, 19 15, 17 12 Z M15 13 L11 22 M19 13 L23 22"
            stroke="#e88bb1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span style={{ color: '#f48fb1', fontSize: '1rem' }}>♡</span>
      </div>

      {/* Margin Stationery Stickers (Sparkles, Hearts & Tulips) */}
      <div className="marginDoodlesLeft">
        <CornerSparkles />
        <div>
          <div style={{ color: '#f48fb1', fontSize: '1.1rem', marginLeft: 14 }}>♡</div>
          <TulipDoodle />
        </div>
      </div>

      <div className="marginDoodlesRight">
        <div>
          <div style={{ color: '#f48fb1', fontSize: '1.1rem', marginBottom: 4 }}>♡</div>
          <TulipDoodle />
        </div>
        <CornerSparkles />
      </div>

      <header className="navbar">
        <div className="brand">
          <h1 className="brandTitle">✨ Taskella</h1>
          <span className="brandPill">My Little Planner</span>
        </div>

        {/* Navbar Order: Schedule -> Journal -> Dreams -> Calendar -> Analytics */}
        <div className="navTabs">
          <button
            className={`navTab ${tab === 'today' ? 'navTabActive' : ''}`}
            onClick={() => setTab('today')}
          >
            📋 Schedule
          </button>
          <button
            className={`navTab ${tab === 'journal' ? 'navTabActive' : ''}`}
            onClick={() => setTab('journal')}
          >
            📔 Journal
          </button>
          <button
            className={`navTab ${tab === 'dreams' ? 'navTabActive' : ''}`}
            onClick={() => setTab('dreams')}
          >
            ✨ Dreams
          </button>
          <button
            className={`navTab ${tab === 'calendar' ? 'navTabActive' : ''}`}
            onClick={() => setTab('calendar')}
          >
            📅 Calendar
          </button>
          <button
            className={`navTab ${tab === 'analytics' ? 'navTabActive' : ''}`}
            onClick={() => setTab('analytics')}
          >
            🎀 Analytics
          </button>
        </div>

        <div className="navRightGroup">
          <div className={`streakPill ${streakPop ? 'streakPillPop' : ''}`}>
            🔥 {streakData.currentStreak}d streak
          </div>

          <div className="tasksLeftWrapper">
            <div className="tasksLeftBadge">
              🌸 {remaining} {remaining === 1 ? 'task' : 'tasks'} left
            </div>
            <RibbonBow className="badgeBow" />
          </div>
        </div>
      </header>

      {tab === 'dreams' ? (
        <main className="dashboard">
          {/* Left Panel: Add to Bucket List OR Pin to Vision Board */}
          <section className="addCard">
            <RibbonBow className="cardCornerBow" />
            <CornerSparkles className="bottomLeftSparkles" />

            {dreamMode === 'bucket' ? (
              <>
                <h2 className="cardHeading">🌈 Add Bucket Dream</h2>
                <form onSubmit={addBucketItem}>
                  <textarea
                    className="textarea"
                    placeholder="Write a dream you want to make real..."
                    value={bucketTitle}
                    onChange={(e) => setBucketTitle(e.target.value)}
                  />

                  <input
                    type="text"
                    className="timeInput"
                    placeholder="✨ Target year or note"
                    value={bucketTargetNote}
                    onChange={(e) => setBucketTargetNote(e.target.value)}
                  />

                  <p className="labelTitle">Dream Category</p>
                  <div className="tagGroup">
                    {BUCKET_CATEGORIES.map((cat) => (
                      <button
                        type="button"
                        key={cat.name}
                        onClick={() => setBucketCategory(cat.name)}
                        className={`tagPill ${cat.tagClass} ${
                          bucketCategory === cat.name ? 'tagSelected' : ''
                        }`}
                      >
                        {cat.emoji} {cat.name}
                      </button>
                    ))}
                  </div>

                  <button type="submit" className="addBtn">
                    + Add to Bucket List ✨
                  </button>
                </form>
                <p className="encouragement">
                  A wish written down is already halfway real 🌷
                </p>
              </>
            ) : (
              <>
                <h2 className="cardHeading">🖼️ Pin to Vision Board</h2>
                <form onSubmit={addVisionCard}>
                  <div className="quickDateRow" style={{ marginBottom: 12 }}>
                    <button
                      type="button"
                      className={`quickDateBtn ${
                        visionType === 'photo' ? 'quickDateBtnActive' : ''
                      }`}
                      onClick={() => setVisionType('photo')}
                    >
                      📸 Photo Card
                    </button>
                    <button
                      type="button"
                      className={`quickDateBtn ${
                        visionType === 'quote' ? 'quickDateBtnActive' : ''
                      }`}
                      onClick={() => setVisionType('quote')}
                    >
                      💌 Quote Note
                    </button>
                  </div>

                  {visionType === 'photo' ? (
                    <>
                      <label className="fileUploadLabel">
                        📁 Upload Picture from Device
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleVisionFileChange}
                        />
                      </label>

                      <input
                        type="text"
                        className="timeInput"
                        placeholder="🔗 Paste image URL or Pinterest link..."
                        value={visionImageUrl}
                        onChange={(e) => setVisionImageUrl(e.target.value)}
                      />

                      <p className="labelTitle">Frame Shape / Aspect Ratio</p>
                      <div className="quickDateRow" style={{ marginTop: 0 }}>
                        {FRAME_RATIOS.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            className={`quickDateBtn ${
                              visionAspect === r.key ? 'quickDateBtnActive' : ''
                            }`}
                            onClick={() => setVisionAspect(r.key)}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>

                      {visionImageUrl.trim() && (
                        <button
                          type="button"
                          className="openCropperBtn"
                          onClick={() => openDraftCropper(visionImageUrl)}
                        >
                          ✂️ Crop &amp; Adjust Framing
                        </button>
                      )}

                      <input
                        type="text"
                        className="timeInput"
                        placeholder="🎀 Polaroid caption (e.g., Dream big✨)"
                        value={visionCaption}
                        onChange={(e) => setVisionCaption(e.target.value)}
                      />
                    </>
                  ) : (
                    <>
                      <textarea
                        className="textarea"
                        placeholder="Write an inspiring quote or affirmation..."
                        value={visionQuoteText}
                        onChange={(e) => setVisionQuoteText(e.target.value)}
                      />

                      <input
                        type="text"
                        className="timeInput"
                        placeholder="✍️ Author or tag (optional)"
                        value={visionCaption}
                        onChange={(e) => setVisionCaption(e.target.value)}
                      />

                      <p className="labelTitle">Sticky Note Pastel Color</p>
                      <div className="swatchRow">
                        {QUOTE_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setVisionSwatch(hex)}
                            className={`swatchBtn ${
                              visionSwatch === hex ? 'swatchBtnActive' : ''
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  <button type="submit" className="addBtn" style={{ marginTop: 18 }}>
                    + Pin to Board 🎀✨
                  </button>
                </form>
                <p className="encouragement">
                  Pin the magic you’re calling in 🎀✨
                </p>
              </>
            )}
          </section>

          {/* Right Panel: Bucket List OR Vision Board */}
          <section className="listCard">
            <div className="listHeader">
              <h2 className="listTitle">
                {dreamMode === 'bucket'
                  ? '🌈 My Bucket List'
                  : '🖼️ My Vision Board'}
              </h2>

              <div className="dreamsTopSwitch">
                <button
                  type="button"
                  className={`rangeBtn ${
                    dreamMode === 'bucket' ? 'rangeBtnActive' : ''
                  }`}
                  onClick={() => setDreamMode('bucket')}
                >
                  🌈 Bucket List
                </button>
                <button
                  type="button"
                  className={`rangeBtn ${
                    dreamMode === 'vision' ? 'rangeBtnActive' : ''
                  }`}
                  onClick={() => setDreamMode('vision')}
                >
                  🖼️ Vision Board
                </button>
              </div>
            </div>

            {dreamMode === 'bucket' ? (
              <>
                <div className="selectedDayPanel" style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 6
                    }}
                  >
                    <span className="progressText" style={{ marginBottom: 0 }}>
                      🏆 {bucketDoneCount} of {bucketItems.length} dreams achieved (
                      {bucketPercent}%)
                    </span>
                  </div>
                  <div className="progressTrack">
                    <div
                      className="progressFill"
                      style={{ width: `${bucketPercent}%` }}
                    />
                    <span
                      className="progressHeart"
                      style={{ left: `${bucketPercent}%` }}
                    >
                      ♡
                    </span>
                  </div>
                </div>

                <div className="dreamFilterRow">
                  <button
                    type="button"
                    onClick={() => setBucketFilter('All')}
                    className={`tagPill tagPersonal ${
                      bucketFilter === 'All' ? 'tagSelected' : ''
                    }`}
                  >
                    🌸 All ({bucketItems.length})
                  </button>
                  {BUCKET_CATEGORIES.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setBucketFilter(cat.name)}
                      className={`tagPill ${cat.tagClass} ${
                        bucketFilter === cat.name ? 'tagSelected' : ''
                      }`}
                    >
                      {cat.emoji} {cat.name}
                    </button>
                  ))}
                </div>

                {filteredBucketItems.length === 0 ? (
                  <p className="emptyState">
                    No bucket list dreams here yet! Add your first wish on the left ✨
                  </p>
                ) : (
                  <div className="taskList">
                    {filteredBucketItems.map((item) => {
                      const cat =
                        BUCKET_CATEGORIES.find((c) => c.name === item.category) ||
                        BUCKET_CATEGORIES[0];
                      return (
                        <div key={item._id} className="taskItem">
                          <div className="taskLeft">
                            <button
                              type="button"
                              className={`checkBtn ${
                                item.completed ? 'checkBtnDone' : ''
                              }`}
                              onClick={() => toggleBucketItem(item)}
                            >
                              {item.completed ? '✓' : ''}
                            </button>
                            <div>
                              <p
                                className={`taskTitle ${
                                  item.completed ? 'taskTitleDone' : ''
                                }`}
                              >
                                {cat.emoji} {item.title}
                              </p>
                              <div className="taskMeta">
                                <span className={`miniBadge ${cat.tagClass}`}>
                                  {cat.emoji} {item.category}
                                </span>
                                {item.targetNote && (
                                  <span className="timeBadge">
                                    ✨ {item.targetNote}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {!item.completed && (
                              <button
                                type="button"
                                className="bucketPromoteBtn"
                                onClick={() => promoteDreamToToday(item)}
                              >
                                + Send to Today
                              </button>
                            )}
                            <button
                              type="button"
                              className="deleteBtn"
                              onClick={() => removeBucketItem(item._id)}
                            >
                              Delete 🗑️
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="visionBoardCanvas">
                {visionCards.length === 0 ? (
                  <p className="emptyState">
                    Your vision board is a fresh canvas! Upload a dream photo or pin an
                    inspirational quote on the left 🖼️✨
                  </p>
                ) : (
                  <div className="visionGrid">
                    {visionCards.map((card) => {
                      if (card.cardType === 'quote') {
                        return (
                          <div
                            key={card._id}
                            className="quotePinCard"
                            style={{ backgroundColor: card.accentColor || '#fce7f3' }}
                          >
                            <div className="washiTape" />
                            <button
                              type="button"
                              className="visionDeleteBtn"
                              onClick={() => removeVisionCard(card._id)}
                            >
                              ✕
                            </button>
                            <p className="quotePinText">
                              &ldquo;{card.quoteText}&rdquo;
                            </p>
                            {card.caption && (
                              <p className="quotePinAuthor">— {card.caption}</p>
                            )}
                          </div>
                        );
                      }

                      const ratioObj =
                        FRAME_RATIOS.find((r) => r.key === card.aspectRatio) ||
                        FRAME_RATIOS[0];
                      const posX = card.cropX ?? 50;
                      const posY = card.cropY ?? 50;
                      const zoomVal = card.zoom || 1;

                      return (
                        <div key={card._id} className="polaroidCard">
                          <div className="washiTape" />
                          <button
                            type="button"
                            title="Crop & Adjust Photo"
                            className="visionEditCropBtn"
                            onClick={() => openExistingCardCropper(card)}
                          >
                            ✂️
                          </button>
                          <button
                            type="button"
                            className="visionDeleteBtn"
                            onClick={() => removeVisionCard(card._id)}
                          >
                            ✕
                          </button>
                          <div className={`polaroidImgWrap ${ratioObj.cssClass}`}>
                            <img
                              src={card.imageUrl}
                              alt={card.caption || 'Vision dream'}
                              className="polaroidImg"
                              style={{
                                objectPosition: `${posX}% ${posY}%`,
                                transform:
                                  card.aspectRatio === 'full'
                                    ? 'none'
                                    : `scale(${zoomVal})`,
                                transformOrigin: `${posX}% ${posY}%`
                              }}
                            />
                          </div>
                          <p className="polaroidCaption">
                            {card.caption || 'My Dream Vision ✨'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      ) : tab === 'journal' ? (
        <main className="dashboard">
          {/* Left Column: Revisit Journal Entries Mini-Calendar & Recent Reflections */}
          <section className="addCard">
            <CornerSparkles className="bottomLeftSparkles" />
            <h2 className="cardHeading">🗓️ Revisit Journal Entries</h2>

            <div className="journalMiniCalCard">
              <div className="journalMiniNav">
                <button
                  type="button"
                  className="calNavBtn"
                  onClick={() => {
                    const prev = new Date(journalMonthCursor);
                    prev.setMonth(prev.getMonth() - 1);
                    setJournalMonthCursor(prev);
                  }}
                >
                  ‹
                </button>
                <span>{journalMonthTitle}</span>
                <button
                  type="button"
                  className="calNavBtn"
                  onClick={() => {
                    const next = new Date(journalMonthCursor);
                    next.setMonth(next.getMonth() + 1);
                    setJournalMonthCursor(next);
                  }}
                >
                  ›
                </button>
              </div>

              <div className="journalMiniGrid">
                {MINI_HEADERS.map((h) => (
                  <div key={h} className="journalMiniHead">
                    {h}
                  </div>
                ))}
                {journalMonthCells.map((cell) => {
                  const hasEntry = journalEntryDates.has(cell.dateStr);
                  const isSelected = cell.dateStr === journalDate;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => selectJournalDay(cell.dateStr)}
                      className={`journalDayBtn ${
                        !cell.currentMonth ? 'journalDayMuted' : ''
                      } ${hasEntry ? 'journalDayHasEntry' : ''} ${
                        isSelected ? 'journalDaySelected' : ''
                      }`}
                    >
                      {hasEntry && !isSelected && (
                        <svg
                          className="journalHeartBg"
                          viewBox="0 0 36 36"
                          fill="none"
                        >
                          <path
                            d="M18 31.5 C18 31.5 4.5 22.8 4.5 13.2 C4.5 8.5 8.1 5.2 12.4 5.2 C15.1 5.2 17.1 6.7 18 8.6 C18.9 6.7 20.9 5.2 23.6 5.2 C27.9 5.2 31.5 8.5 31.5 13.2 C31.5 22.8 18 31.5 18 31.5 Z"
                            fill="#ffd6e7"
                            stroke="#f472b6"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span className="journalDayNum">{cell.dayNum}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <h3 className="recentReflectionsTitle">📜 Recent Reflections</h3>
            <div className="recentReflectionList">
              {journals.filter((j) => j.content && j.content.trim()).length === 0 ? (
                <p className="streakNote">
                  No saved pages yet.
                </p>
              ) : (
                journals
                  .filter((j) => j.content && j.content.trim())
                  .slice(0, 4)
                  .map((entry) => {
                    const mObj =
                      MOODS.find((m) => m.name === entry.mood) || MOODS[1];
                    return (
                      <div
                        key={entry.date}
                        className="recentReflectionItem"
                        onClick={() => selectJournalDay(entry.date)}
                      >
                        <div className="recentReflectionDate">
                          {formatDateLabel(entry.date)}
                        </div>
                        <div className="recentReflectionPreview">
                          {mObj.emoji} {entry.mood} • {entry.content}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            <p className="encouragement">
              Ink your feelings, lighten your mind 💕
            </p>
          </section>

          {/* Right Column: Open Writable Grid-Paper Diary Page */}
          <section className="journalSheetCard">
            <PaperclipSticker className="paperclipSticker" />
            <CornerSparkles className="journalSheetSparkles" />

            <div className="journalHeaderRow">
              <div className="journalIconBox">📔</div>
              <div>
                <h2 className="journalMainTitle">My Daily Journal 🎀</h2>
                <p className="journalDateSub">{formatFullJournalDate(journalDate)}</p>
              </div>
            </div>

            <div className="moodBarBox">
              <span className="moodPromptLabel">How was today? 💕</span>
              {MOODS.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setJournalMood(m.name)}
                  className={`moodPillBtn ${
                    journalMood === m.name ? 'moodPillSelected' : ''
                  }`}
                >
                  {m.emoji} {m.name}
                </button>
              ))}
            </div>

            <div className="importTasksWrapper">
              <button
                type="button"
                className="importTasksBtn"
                onClick={handleImportCompletedTasks}
              >
                ✨ Import Today&apos;s Completed Tasks ({doneForJournalDate} done!)
              </button>
              <RibbonBow className="importBtnBow" />
            </div>

            <textarea
              className="journalBlankPage"
              placeholder="Dear Diary, write whatever is on your mind today — little wins, thoughts, feelings, or plans for tomorrow... 🌸✨"
              value={journalContent}
              onChange={(e) => setJournalContent(e.target.value)}
            />

            <div className="journalFooterRow">
              <span className="journalSaveInfo">
                {journalSavedAt || 'Write freely and save your page anytime 💖'}
              </span>
              <button
                type="button"
                className="saveJournalBtn"
                onClick={saveJournalEntry}
                disabled={savingJournal}
              >
                {savingJournal ? 'Saving... ✨' : 'Save Daily Entry 🎀✨'}
              </button>
            </div>
          </section>
        </main>
      ) : (
        <main className="dashboard">
          <section className="addCard">
            <RibbonBow className="cardCornerBow" />
            <CornerSparkles className="bottomLeftSparkles" />

            <h2 className="cardHeading">🎀 Add New Task</h2>
            <form onSubmit={addTask}>
              <div className="textareaWrapper">
                <textarea
                  className="textarea"
                  placeholder="What needs to be done? (e.g., Shopping list 🛍️)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <svg
                  className="textareaSparkles"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M14 2 C14 8, 15 9, 21 9 C15 9, 14 10, 14 16 C14 10, 13 9, 7 9 C13 9, 14 8, 14 2 Z"
                    fill="#f48fb1"
                  />
                  <circle cx="6" cy="17" r="1.5" fill="#f9a8d4" />
                </svg>
              </div>

              <div className="quickDateRow">
                <button
                  type="button"
                  className={`quickDateBtn ${dueDate === today ? 'quickDateBtnActive' : ''}`}
                  onClick={() => {
                    setDueDate(today);
                    setSelectedDate(today);
                  }}
                >
                  📅 Today
                </button>
                <button
                  type="button"
                  className={`quickDateBtn ${dueDate === tomorrow ? 'quickDateBtnActive' : ''}`}
                  onClick={() => {
                    setDueDate(tomorrow);
                    setSelectedDate(tomorrow);
                  }}
                >
                  🌷 Tomorrow
                </button>
              </div>

              <div className="dateTimeRow">
                <input
                  type="date"
                  className="timeInput"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    setSelectedDate(e.target.value);
                  }}
                />
                <input
                  type="text"
                  className="timeInput"
                  placeholder="⏰ 2:00 PM"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>

              <p className="labelTitle">Category tags</p>
              <div className="tagGroup">
                {CATEGORIES.map((cat) => (
                  <button
                    type="button"
                    key={cat.name}
                    onClick={() => setCategory(cat.name)}
                    className={`tagPill ${cat.tagClass} ${
                      category === cat.name ? 'tagSelected' : ''
                    }`}
                  >
                    {cat.emoji} {cat.name}
                  </button>
                ))}
              </div>

              <button type="submit" className="addBtn">
                + Add Task ✨
              </button>
            </form>
            <p className="encouragement">Little steps make big dreams bloom 🌸✨</p>
          </section>

          <section className="listCard">
            {tab !== 'analytics' && (
              <div className="listHeader">
                <h2 className="listTitle">
                  {tab === 'calendar' ? '💕 My Calendar' : '💕 My To-Do List'}
                </h2>

                <div className="progressBox">
                  <span className="progressText">
                    🌸 {doneCount} of {tasks.length} completed ({percent}%)
                  </span>
                  <div className="progressTrack">
                    <div className="progressFill" style={{ width: `${percent}%` }} />
                    <span className="progressHeart" style={{ left: `${percent}%` }}>
                      ♡
                    </span>
                  </div>
                </div>
              </div>
            )}

            {tab === 'calendar' ? (
              <div className="calWrap">
                <div className="calToolbar">
                  <div className="calNavGroup">
                    <button className="calNavBtn" onClick={() => shiftCalendar(-1)}>
                      ‹
                    </button>
                    <h3 className="calMonthTitle">{monthHeading}</h3>
                    <button className="calNavBtn" onClick={() => shiftCalendar(1)}>
                      ›
                    </button>
                    <button className="calNavBtn" onClick={jumpToToday}>
                      Today
                    </button>
                  </div>

                  <div className="rangeSwitch">
                    {['Day', 'Week', 'Month'].map((mode) => (
                      <button
                        key={mode}
                        className={`rangeBtn ${calMode === mode ? 'rangeBtnActive' : ''}`}
                        onClick={() => setCalMode(mode)}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {calMode === 'Month' && (
                  <div className="calGridBox">
                    <div className="calWeekHeader">
                      {CAL_HEADERS.map((d) => (
                        <div key={d} className="calWeekDay">
                          {d}
                        </div>
                      ))}
                    </div>
                    <div className="calDaysGrid">
                      {monthCells.map((cell) => {
                        const dayTasks = tasks.filter(
                          (t) => (t.dueDate || today) === cell.dateStr
                        );
                        const isSelected = cell.dateStr === selectedDate;
                        const isToday = cell.dateStr === today;

                        return (
                          <div
                            key={cell.dateStr}
                            onClick={() => handleSelectCalendarDate(cell.dateStr)}
                            className={`calCell ${
                              !cell.currentMonth ? 'calCellMuted' : ''
                            } ${isSelected ? 'calCellSelected' : ''}`}
                          >
                            <span
                              className={`calDateNum ${isToday ? 'calDateToday' : ''}`}
                            >
                              {cell.dayNum}
                            </span>
                            {dayTasks.slice(0, 2).map((task) => {
                              const cat =
                                CATEGORIES.find((c) => c.name === task.category) ||
                                CATEGORIES[0];
                              return (
                                <div
                                  key={task._id}
                                  className={`calPill ${cat.tagClass}`}
                                >
                                  {cat.emoji} {task.title}
                                </div>
                              );
                            })}
                            {dayTasks.length > 2 && (
                              <span className="calMoreText">
                                +{dayTasks.length - 2} more
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {calMode === 'Week' && (
                  <div className="weekColsGrid">
                    {weekDays.map((day) => {
                      const dayTasks = tasks.filter(
                        (t) => (t.dueDate || today) === day.dateStr
                      );
                      const isSelected = day.dateStr === selectedDate;
                      return (
                        <div
                          key={day.dateStr}
                          onClick={() => handleSelectCalendarDate(day.dateStr)}
                          className={`weekColCard ${
                            isSelected ? 'weekColSelected' : ''
                          }`}
                        >
                          <div className="weekColHead">
                            {day.dayName} {day.dayNum}
                          </div>
                          {dayTasks.length === 0 ? (
                            <span
                              className="calMoreText"
                              style={{ textAlign: 'center', marginTop: 12 }}
                            >
                              Free day 🌸
                            </span>
                          ) : (
                            dayTasks.map((task) => {
                              const cat =
                                CATEGORIES.find((c) => c.name === task.category) ||
                                CATEGORIES[0];
                              return (
                                <div
                                  key={task._id}
                                  className={`calPill ${cat.tagClass}`}
                                >
                                  {cat.emoji} {task.title}
                                </div>
                              );
                            })
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="selectedDayPanel">
                  <div className="selectedDayHeader">
                    <h4 className="selectedDayTitle">
                      🗓️ Tasks for {formatDateLabel(selectedDate)} ({selectedDayTasks.length})
                    </h4>
                  </div>
                  {selectedDayTasks.length === 0 ? (
                    <p className="streakNote">
                      No tasks scheduled for this date yet. Add one on the left! ✨
                    </p>
                  ) : (
                    <div className="taskList">
                      {selectedDayTasks.map((task) => renderCard(task))}
                    </div>
                  )}
                </div>
              </div>
            ) : tab === 'analytics' ? (
              <div className="insightsWrap">
                <div className="insightsHeader">
                  <div>
                    <h2 className="insightsHeading">🎀 Productivity Insights</h2>
                    <p className="insightsSub">
                      Your {insightRange.toLowerCase()}ly performance breakdown and streak rewards
                    </p>
                  </div>

                  <div className="rangeSwitch">
                    {['Day', 'Week', 'Month'].map((item) => (
                      <button
                        key={item}
                        className={`rangeBtn ${insightRange === item ? 'rangeBtnActive' : ''}`}
                        onClick={() => setInsightRange(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="waveCard">
                  <div className="waveTop">
                    <div>
                      <div className="scoreLabel">{insightRange}ly Productivity Score</div>
                      <div className="scoreRow">
                        <span className="scoreBig">{stats.rangeScore}%</span>
                        <span className="scoreDelta">↑ {doneCount} done</span>
                      </div>
                    </div>
                    <span className="miniBadge tagPersonal">🌸 Active</span>
                  </div>

                  <svg className="waveSvg" viewBox="0 0 600 135" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="pinkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f472b6" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#fce7f3" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d={stats.areaPath} fill="url(#pinkFill)" />
                    <path
                      d={stats.curvePath}
                      fill="none"
                      stroke="#ec4899"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {stats.points.map((pt, i) => (
                      <circle
                        key={i}
                        cx={pt.x}
                        cy={pt.y}
                        r="4"
                        fill="#ffffff"
                        stroke="#ec4899"
                        strokeWidth="2.2"
                      />
                    ))}
                  </svg>

                  <div className="dayLabels">
                    {WEEK_DAYS.map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                </div>

                <div className="midGrid">
                  <div className="streakCard">
                    <div>
                      <span className="miniBadge tagSelfCare">🔥 Productivity Streak</span>
                      <div className="cardKicker">Current Streak</div>
                      <p className="streakBig">
                        {streakData.currentStreak}{' '}
                        {streakData.currentStreak === 1 ? 'Day' : 'Days'}
                      </p>
                    </div>

                    <div className="habitWeekRow">
                      {streakData.weekHabit.map((day) => (
                        <div
                          key={day.label}
                          className={`habitDayBubble ${day.active ? 'habitDayActive' : ''}`}
                        >
                          <span>{day.label}</span>
                          <span>{day.active ? '💖' : '○'}</span>
                        </div>
                      ))}
                    </div>

                    <div className="streakMiniStats">
                      <div className="streakMiniBox">
                        <div className="streakMiniNum">🏅 {streakData.bestStreak}d</div>
                        <div className="streakMiniLabel">Best Streak</div>
                      </div>
                      <div className="streakMiniBox">
                        <div className="streakMiniNum">✨ {doneCount}</div>
                        <div className="streakMiniLabel">Total Done</div>
                      </div>
                    </div>
                  </div>

                  <div className="ringCard">
                    <div>
                      <div className="cardKicker">Task Completion</div>
                      <p className="ringTitle">{percent}% Complete</p>
                      <div className="ringLegend">
                        <span>
                          <i className="legendDot" style={{ background: '#ec4899' }} />
                          Completed: {doneCount}
                        </span>
                        <span>
                          <i className="legendDot" style={{ background: '#fbcfe8' }} />
                          Pending: {remaining}
                        </span>
                      </div>
                    </div>

                    <svg width="88" height="88" viewBox="0 0 88 88">
                      <circle
                        cx="44"
                        cy="44"
                        r={ringRadius}
                        fill="none"
                        stroke="#fce7f3"
                        strokeWidth="9"
                      />
                      <circle
                        cx="44"
                        cy="44"
                        r={ringRadius}
                        fill="none"
                        stroke="#ec4899"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        transform="rotate(-90 44 44)"
                      />
                      <text
                        x="44"
                        y="49"
                        textAnchor="middle"
                        fill="#db2777"
                        fontSize="14"
                        fontWeight="700"
                      >
                        ✓
                      </text>
                    </svg>
                  </div>
                </div>

                <div className="catStatsCard">
                  <h3 className="catStatsTitle">🌸 Category-Wise Task Statistics</h3>
                  <div className="catBarList">
                    {CATEGORIES.map((cat) => {
                      const catTasks = tasks.filter((t) => t.category === cat.name);
                      const catDone = catTasks.filter((t) => t.completed).length;
                      const catPct =
                        catTasks.length === 0
                          ? 0
                          : Math.round((catDone / catTasks.length) * 100);
                      return (
                        <div key={cat.name}>
                          <div className="catBarHeader">
                            <span>
                              {cat.emoji} {cat.name}
                            </span>
                            <span>
                              {catDone}/{catTasks.length} ({catPct}%)
                            </span>
                          </div>
                          <div className="catBarTrack">
                            <div className="catBarFill" style={{ width: `${catPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="tipsGrid">
                  <div className="tipCard">
                    <div className="tipIcon">⚡</div>
                    <h4 className="tipHeading">Most Productive Day</h4>
                    <p className="tipDesc">
                      Your highest activity peaks on <strong>{stats.bestDay}</strong>. Schedule big goals then!
                    </p>
                  </div>

                  <div className="tipCard">
                    <div className="tipIcon">{stats.topCategory.emoji}</div>
                    <h4 className="tipHeading">Top Focus Area</h4>
                    <p className="tipDesc">
                      <strong>{stats.topCategory.name}</strong> leads with {stats.topCatCount} tasks in your planner.
                    </p>
                  </div>

                  <div className="tipCard">
                    <div className="tipIcon">🌷</div>
                    <h4 className="tipHeading">Daily Momentum</h4>
                    <p className="tipDesc">
                      {remaining === 0
                        ? 'All caught up! Enjoy your cozy break ✨'
                        : `${remaining} cute task${remaining === 1 ? '' : 's'} left to wrap up today.`}
                    </p>
                  </div>
                </div>
              </div>
            ) : loading ? (
              <p className="emptyState">Loading your planner... ✨</p>
            ) : tasks.length === 0 ? (
              <p className="emptyState">
                No tasks yet! Add something to do on the left 🌸
              </p>
            ) : (
              <div className="sectionsContainer">
                {timelineGroups.map((sec) => {
                  const items = tasks.filter(
                    (t) => getTaskGroup(t.dueDate, t.completed).group === sec.key
                  );
                  if (items.length === 0) return null;

                  return (
                    <div key={sec.key} className="scheduleSection">
                      <h3
                        className={`sectionHeader ${
                          sec.overdue ? 'sectionHeaderOverdue' : ''
                        }`}
                      >
                        {sec.heading}
                        <span className="sectionCount">{items.length}</span>
                      </h3>
                      <div className="taskList">
                        {items.map((task) => renderCard(task))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}

      {/* Interactive Image Crop & Framing Modal */}
      {cropModalOpen && (
        <div className="noteOverlay" onClick={() => setCropModalOpen(false)}>
          <div className="noteSheet" onClick={(e) => e.stopPropagation()}>
            <div className="noteTopBar">
              <button
                type="button"
                className="backBtn"
                onClick={() => setCropModalOpen(false)}
              >
                ✕ Cancel
              </button>
              <span className="saveStatus">✂️ Crop &amp; Frame Vision Photo</span>
            </div>

            <div className="noteBody">
              <div className="cropStageWrap">
                <div className="quickDateRow" style={{ width: '100%', maxWidth: 340 }}>
                  {FRAME_RATIOS.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      className={`quickDateBtn ${
                        tempAspect === r.key ? 'quickDateBtnActive' : ''
                      }`}
                      onClick={() => setTempAspect(r.key)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                <div
                  className={`cropViewport ${activeCropRatioObj.cssClass} ${
                    tempAspect === 'full' ? 'cropRatioFull' : ''
                  }`}
                  onMouseDown={handleCropPointerDown}
                  onMouseMove={handleCropPointerMove}
                  onMouseUp={handleCropPointerUp}
                  onMouseLeave={handleCropPointerUp}
                  onTouchStart={handleCropPointerDown}
                  onTouchMove={handleCropPointerMove}
                  onTouchEnd={handleCropPointerUp}
                >
                  <img
                    src={cropPreviewSrc}
                    alt="Crop preview"
                    className="cropViewportImg"
                    style={{
                      objectPosition: `${tempCropX}% ${tempCropY}%`,
                      transform:
                        tempAspect === 'full' ? 'none' : `scale(${tempZoom})`,
                      transformOrigin: `${tempCropX}% ${tempCropY}%`
                    }}
                  />
                </div>

                {tempAspect !== 'full' ? (
                  <div className="cropSliderBox">
                    <div className="cropSliderHeader">
                      <span>🔍 Drag photo to pan • Zoom</span>
                      <span>{Math.round(tempZoom * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="2.2"
                      step="0.05"
                      value={tempZoom}
                      onChange={(e) => setTempZoom(parseFloat(e.target.value))}
                      className="cropSliderInput"
                    />
                  </div>
                ) : (
                  <p className="streakNote">
                    Full mode shows the entire photo uncropped ✨
                  </p>
                )}
              </div>
            </div>

            <div className="noteBottomBar">
              <button
                type="button"
                className="deleteBtn"
                onClick={() => {
                  setTempCropX(50);
                  setTempCropY(50);
                  setTempZoom(1);
                }}
              >
                Reset Center
              </button>
              <button
                type="button"
                className="saveNoteBtn"
                onClick={applyCropSettings}
              >
                Apply Framing ✨
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTask && (
        <div className="noteOverlay" onClick={saveNoteChanges}>
          <div className="noteSheet" onClick={(e) => e.stopPropagation()}>
            <div className="noteTopBar">
              <button className="backBtn" onClick={saveNoteChanges}>
                ← Back &amp; Save
              </button>
              <span className="saveStatus">
                {savingNote ? 'Saving...' : `🎀 ${activeTask.category}`}
              </span>
            </div>

            <div className="noteBody">
              <input
                type="text"
                className="noteTitleInput"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
              />
              <div className="noteMetaLine">
                {formatDateLabel(activeTask.dueDate)}
                {activeTask.time ? `, ${activeTask.time}` : ''} &nbsp;|&nbsp; {totalChars} characters
              </div>

              <div className="checklistSection">
                {subtasks.map((item, idx) => (
                  <div key={idx} className="subtaskRow">
                    <div className="subtaskLeft">
                      <button
                        type="button"
                        className={`checkBtn ${item.done ? 'checkBtnDone' : ''}`}
                        onClick={() => toggleSubtaskItem(idx)}
                      >
                        {item.done ? '✓' : ''}
                      </button>
                      <span className={`subtaskText ${item.done ? 'subtaskTextDone' : ''}`}>
                        {item.text}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="subtaskRemoveBtn"
                      onClick={() => deleteSubtaskItem(idx)}
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <div className="addSubtaskRow">
                  <input
                    type="text"
                    className="subtaskInput"
                    placeholder="Add checklist item (e.g., Strawberries, Iced matcha...)"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubtaskItem();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="subtaskAddBtn"
                    onClick={addSubtaskItem}
                  >
                    + Add Item
                  </button>
                </div>
              </div>

              <textarea
                className="noteTextarea"
                placeholder="Write your detailed notes, study topics, or list here..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
            </div>

            <div className="noteBottomBar">
              <button
                type="button"
                className="deleteBtn"
                onClick={(e) => removeTask(e, activeTask._id)}
              >
                Delete Note 🗑️
              </button>
              <button
                type="button"
                className="saveNoteBtn"
                onClick={saveNoteChanges}
              >
                {savingNote ? 'Saving...' : 'Save Note ✨'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;