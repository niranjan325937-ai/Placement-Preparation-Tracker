/**
 * sample-data.js
 * --------------
 * Temporary sample data & full Starter Roadmap used during Phase 2
 * (before Firebase Authentication & Cloud Firestore are connected).
 *
 * Includes:
 * - Popular DSA patterns & curated problems
 * - Aptitude topics (Quantitative, Logical, Verbal)
 * - Core CS subjects (DBMS, Operating Systems, Computer Networks, OOP)
 * - Daily tasks & weekly study activity
 * - Common HR & Technical interview questions + Mock interview logs
 */

/** Helper: return YYYY-MM-DD shifted by `offsetDays` from today */
export function getRelativeDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const DEFAULT_USER = {
  name: "Aarav Sharma",
  email: "aarav.student@example.com",
  branch: "Computer Science (Final Year)",
  targetRole: "Software Development Engineer",
  dailyGoal: 4,
  streak: 6,
  isDemo: true
};

/**
 * Starter sample data loaded automatically on first visit so charts
 * and progress bars look realistic right away.
 */
export function createSampleData() {
  const today = getRelativeDate(0);
  const tomorrow = getRelativeDate(1);
  const yesterday = getRelativeDate(-1);
  const inTwoDays = getRelativeDate(2);

  return {
    dsaItems: [
      {
        id: "dsa-1",
        title: "Two Sum",
        pattern: "Arrays & Hashing",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/two-sum/",
        starred: false,
        notes: "Use a HashMap to store value -> index for O(n) lookup."
      },
      {
        id: "dsa-2",
        title: "Best Time to Buy and Sell Stock",
        pattern: "Sliding Window",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
        starred: false,
        notes: "Track minimum price seen so far and update max profit."
      },
      {
        id: "dsa-3",
        title: "Valid Palindrome",
        pattern: "Two Pointers",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/valid-palindrome/",
        starred: false,
        notes: "Move left and right pointers inward skipping non-alphanumeric chars."
      },
      {
        id: "dsa-4",
        title: "Longest Substring Without Repeating Characters",
        pattern: "Sliding Window",
        difficulty: "Medium",
        status: "In Progress",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
        starred: true,
        notes: "Expand right pointer; shrink left when duplicate found in Set."
      },
      {
        id: "dsa-5",
        title: "3Sum",
        pattern: "Two Pointers",
        difficulty: "Medium",
        status: "In Progress",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/3sum/",
        starred: true,
        notes: "Sort array first, fix one index, apply two pointers; skip duplicates."
      },
      {
        id: "dsa-6",
        title: "Search in Rotated Sorted Array",
        pattern: "Binary Search",
        difficulty: "Medium",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/search-in-rotated-sorted-array/",
        starred: true,
        notes: "At least one half (left or right) is always sorted."
      },
      {
        id: "dsa-7",
        title: "Valid Parentheses",
        pattern: "Stack & Queue",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/valid-parentheses/",
        starred: false,
        notes: "Push opening brackets; pop and match closing brackets."
      },
      {
        id: "dsa-8",
        title: "Reverse Linked List",
        pattern: "Linked List",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/reverse-linked-list/",
        starred: false,
        notes: "Practice both iterative (prev, curr, next) and recursive approaches."
      },
      {
        id: "dsa-9",
        title: "Maximum Depth of Binary Tree",
        pattern: "Trees & BST",
        difficulty: "Easy",
        status: "Done",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/maximum-depth-of-binary-tree/",
        starred: false,
        notes: "1 + max(leftDepth, rightDepth)."
      },
      {
        id: "dsa-10",
        title: "Number of Islands",
        pattern: "Graphs",
        difficulty: "Medium",
        status: "Not Started",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/number-of-islands/",
        starred: false,
        notes: "Run DFS/BFS on each unvisited land cell ('1')."
      },
      {
        id: "dsa-11",
        title: "Coin Change",
        pattern: "Dynamic Programming",
        difficulty: "Medium",
        status: "In Progress",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/coin-change/",
        starred: true,
        notes: "Bottom-up DP array dp[amount] = min coins needed."
      },
      {
        id: "dsa-12",
        title: "Merge Intervals",
        pattern: "Greedy",
        difficulty: "Medium",
        status: "Not Started",
        platform: "LeetCode",
        link: "https://leetcode.com/problems/merge-intervals/",
        starred: false,
        notes: "Sort by start time, merge when next.start <= current.end."
      }
    ],

    aptitudeItems: [
      {
        id: "apt-1",
        title: "Percentages & Ratio",
        category: "Quantitative",
        status: "Done",
        accuracy: 88,
        questionsSolved: 45,
        notes: "Solid on successive percentage changes."
      },
      {
        id: "apt-2",
        title: "Time, Speed & Distance",
        category: "Quantitative",
        status: "Done",
        accuracy: 82,
        questionsSolved: 35,
        notes: "Revise relative speed and boats & streams shortcuts."
      },
      {
        id: "apt-3",
        title: "Profit, Loss & Discount",
        category: "Quantitative",
        status: "In Progress",
        accuracy: 74,
        questionsSolved: 22,
        notes: "Practice marked price word problems."
      },
      {
        id: "apt-4",
        title: "Probability & Permutations",
        category: "Quantitative",
        status: "Not Started",
        accuracy: 0,
        questionsSolved: 0,
        notes: "Frequently asked in product-based OA rounds."
      },
      {
        id: "apt-5",
        title: "Blood Relations & Direction Sense",
        category: "Logical",
        status: "Done",
        accuracy: 92,
        questionsSolved: 30,
        notes: "Always draw family tree / compass diagram."
      },
      {
        id: "apt-6",
        title: "Seating Arrangement & Puzzles",
        category: "Logical",
        status: "In Progress",
        accuracy: 68,
        questionsSolved: 18,
        notes: "Work on solving circular arrangements under 4 minutes."
      },
      {
        id: "apt-7",
        title: "Syllogisms & Coding-Decoding",
        category: "Logical",
        status: "Done",
        accuracy: 86,
        questionsSolved: 28,
        notes: "Venn diagrams eliminate edge-case mistakes."
      },
      {
        id: "apt-8",
        title: "Reading Comprehension",
        category: "Verbal",
        status: "Done",
        accuracy: 80,
        questionsSolved: 25,
        notes: "Skim questions first, then read paragraphs for keywords."
      },
      {
        id: "apt-9",
        title: "Error Spotting & Sentence Correction",
        category: "Verbal",
        status: "In Progress",
        accuracy: 70,
        questionsSolved: 20,
        notes: "Review subject-verb agreement and tense consistency."
      }
    ],

    coreTopics: [
      {
        id: "core-1",
        subject: "DBMS",
        topic: "Normalization (1NF, 2NF, 3NF, BCNF)",
        status: "Done",
        confidence: "High",
        notes: "Remember functional dependencies and lossless join decomposition."
      },
      {
        id: "core-2",
        subject: "DBMS",
        topic: "ACID Properties & Transactions",
        status: "Done",
        confidence: "High",
        notes: "Atomicity, Consistency, Isolation, Durability + isolation levels."
      },
      {
        id: "core-3",
        subject: "DBMS",
        topic: "SQL Joins, Group By & Indexing",
        status: "In Progress",
        confidence: "Medium",
        notes: "Practice window functions and B+ Tree indexing tradeoffs."
      },
      {
        id: "core-4",
        subject: "OS",
        topic: "Process vs Thread & Context Switching",
        status: "Done",
        confidence: "High",
        notes: "Threads share address space; processes have separate memory."
      },
      {
        id: "core-5",
        subject: "OS",
        topic: "CPU Scheduling Algorithms",
        status: "Done",
        confidence: "Medium",
        notes: "FCFS, SJF, Round Robin, Priority — compare turnaround & wait time."
      },
      {
        id: "core-6",
        subject: "OS",
        topic: "Deadlocks & Banker's Algorithm",
        status: "In Progress",
        confidence: "Medium",
        notes: "4 Coffman conditions: mutual exclusion, hold & wait, no preemption, circular wait."
      },
      {
        id: "core-7",
        subject: "CN",
        topic: "OSI & TCP/IP Model Layers",
        status: "Done",
        confidence: "High",
        notes: "Know protocols & devices at each layer."
      },
      {
        id: "core-8",
        subject: "CN",
        topic: "TCP vs UDP & 3-Way Handshake",
        status: "In Progress",
        confidence: "Medium",
        notes: "SYN, SYN-ACK, ACK. Flow control vs congestion control."
      },
      {
        id: "core-9",
        subject: "CN",
        topic: "HTTP/HTTPS, DNS & TLS Basics",
        status: "Not Started",
        confidence: "Low",
        notes: "Trace what happens when you type a URL in the browser."
      },
      {
        id: "core-10",
        subject: "OOP",
        topic: "Four Pillars (Encapsulation, Abstraction, Inheritance, Polymorphism)",
        status: "Done",
        confidence: "High",
        notes: "Prepare real-world examples for each pillar."
      },
      {
        id: "core-11",
        subject: "OOP",
        topic: "Compile-time vs Runtime Polymorphism",
        status: "Done",
        confidence: "High",
        notes: "Method overloading vs overriding; virtual functions."
      },
      {
        id: "core-12",
        subject: "OOP",
        topic: "SOLID Principles & Design Patterns",
        status: "Not Started",
        confidence: "Low",
        notes: "Start with Singleton, Factory, and Observer patterns."
      }
    ],

    dailyTasks: [
      {
        id: "task-1",
        title: "Solve 2 Sliding Window problems on LeetCode",
        category: "DSA",
        priority: "High",
        dueDate: today,
        completed: true
      },
      {
        id: "task-2",
        title: "Revise DBMS Normalization & write 3 SQL Join queries",
        category: "Core CS",
        priority: "High",
        dueDate: today,
        completed: false
      },
      {
        id: "task-3",
        title: "Practice 20 Profit & Loss aptitude MCQs",
        category: "Aptitude",
        priority: "Medium",
        dueDate: today,
        completed: false
      },
      {
        id: "task-4",
        title: "Record 2-minute answer for 'Tell me about yourself'",
        category: "Interview",
        priority: "Medium",
        dueDate: today,
        completed: true
      },
      {
        id: "task-5",
        title: "Read OS Virtual Memory & Paging summary notes",
        category: "Core CS",
        priority: "Medium",
        dueDate: tomorrow,
        completed: false
      },
      {
        id: "task-6",
        title: "Complete 1 timed Quantitative mock test (30 mins)",
        category: "Aptitude",
        priority: "High",
        dueDate: inTwoDays,
        completed: false
      },
      {
        id: "task-7",
        title: "Review Binary Search edge cases",
        category: "DSA",
        priority: "Low",
        dueDate: yesterday,
        completed: true
      }
    ],

    interviewItems: [
      {
        id: "int-1",
        type: "HR",
        question: "Tell me about yourself.",
        company: "General",
        status: "Confident",
        tip: "Use Present → Past → Future: your current degree/skills, 1–2 relevant projects or achievements, and why this role excites you.",
        answer: "I'm a final-year CS student focused on full-stack development and DSA. Recently I built a student Placement Preparation Tracker to organize coding and core CS revision. I'm excited to contribute to a product engineering team."
      },
      {
        id: "int-2",
        type: "HR",
        question: "What are your greatest strengths and one weakness?",
        company: "General",
        status: "Practiced",
        tip: "Back your strength with a real example. For weakness, pick a genuine growth area and explain the concrete action you take to improve it.",
        answer: ""
      },
      {
        id: "int-3",
        type: "HR",
        question: "Why should we hire you over other candidates?",
        company: "General",
        status: "Not Started",
        tip: "Focus on your combination of fundamentals, project ownership, eagerness to learn, and alignment with the job description.",
        answer: ""
      },
      {
        id: "int-4",
        type: "Technical",
        question: "What happens when you type a URL in the browser and press Enter?",
        company: "Product Companies",
        status: "Practiced",
        tip: "Walk step-by-step: DNS lookup → TCP 3-way handshake → TLS handshake (HTTPS) → HTTP request → Server response → DOM/CSSOM rendering.",
        answer: "Cache check -> DNS resolution -> TCP connection -> HTTPS TLS handshake -> HTTP GET -> Render HTML/CSS/JS."
      },
      {
        id: "int-5",
        type: "Technical",
        question: "Explain the difference between INNER JOIN and LEFT JOIN in SQL.",
        company: "General",
        status: "Confident",
        tip: "INNER JOIN returns only matching rows from both tables. LEFT JOIN returns all rows from the left table and matched rows (or NULL) from the right.",
        answer: "INNER JOIN intersects matching keys; LEFT JOIN preserves all left-table rows with NULLs for unmatched right columns."
      },
      {
        id: "int-6",
        type: "Mock",
        question: "Mock Interview #1 — Campus Tech Round (DSA + DBMS)",
        company: "Peer Practice",
        status: "Confident",
        score: "8 / 10",
        date: yesterday,
        tip: "Focus on speaking through time complexity before jumping into code.",
        answer: "Solved 2 array problems cleanly. Need faster recall of SQL indexing internals."
      }
    ],

    // 7-day sample study hours for the dashboard bar chart
    weeklyActivity: [
      { day: "Mon", hours: 2.5 },
      { day: "Tue", hours: 3.2 },
      { day: "Wed", hours: 1.8 },
      { day: "Thu", hours: 4.0 },
      { day: "Fri", hours: 3.5 },
      { day: "Sat", hours: 4.6 },
      { day: "Sun", hours: 2.9 }
    ]
  };
}

/**
 * Full Starter Roadmap items — merged without duplicates when a student
 * clicks "Load Starter Roadmap". Covers DSA patterns, Aptitude, DBMS, OS,
 * CN, OOP, and common HR interview questions.
 */
export function getStarterRoadmap() {
  return {
    dsaItems: [
      { title: "Contains Duplicate", pattern: "Arrays & Hashing", difficulty: "Easy", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/contains-duplicate/", starred: false, notes: "HashSet detects duplicates in O(n)." },
      { title: "Container With Most Water", pattern: "Two Pointers", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/container-with-most-water/", starred: false, notes: "Move the shorter boundary inward." },
      { title: "Minimum Window Substring", pattern: "Sliding Window", difficulty: "Hard", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/minimum-window-substring/", starred: false, notes: "Frequency map with shrinkable window." },
      { title: "Koko Eating Bananas", pattern: "Binary Search", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/koko-eating-bananas/", starred: false, notes: "Binary search on answer space (speed)." },
      { title: "Daily Temperatures", pattern: "Stack & Queue", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/daily-temperatures/", starred: false, notes: "Monotonic decreasing stack." },
      { title: "Linked List Cycle", pattern: "Linked List", difficulty: "Easy", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/linked-list-cycle/", starred: false, notes: "Floyd's slow and fast pointers." },
      { title: "Validate Binary Search Tree", pattern: "Trees & BST", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/validate-binary-search-tree/", starred: false, notes: "Pass (min, max) bounds recursively." },
      { title: "Course Schedule", pattern: "Graphs", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/course-schedule/", starred: false, notes: "Topological sort / cycle detection." },
      { title: "Kth Largest Element in an Array", pattern: "Heaps", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/kth-largest-element-in-an-array/", starred: false, notes: "Maintain min-heap of size k." },
      { title: "Subsets", pattern: "Backtracking", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/subsets/", starred: false, notes: "Include/exclude recursion tree." },
      { title: "Climbing Stairs", pattern: "Dynamic Programming", difficulty: "Easy", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/climbing-stairs/", starred: false, notes: "Fibonacci DP pattern." },
      { title: "Longest Increasing Subsequence", pattern: "Dynamic Programming", difficulty: "Medium", status: "Not Started", platform: "LeetCode", link: "https://leetcode.com/problems/longest-increasing-subsequence/", starred: false, notes: "O(n^2) DP or O(n log n) patience sorting." }
    ],
    aptitudeItems: [
      { title: "Number System & Divisibility", category: "Quantitative", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "Remainders, HCF/LCM, unit digits." },
      { title: "Time & Work / Pipes & Cisterns", category: "Quantitative", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "LCM method saves time." },
      { title: "Simple & Compound Interest", category: "Quantitative", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "Practice effective rate shortcuts." },
      { title: "Number Series & Analogies", category: "Logical", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "Check differences, squares, alternating patterns." },
      { title: "Data Interpretation (Tables & Pie Charts)", category: "Logical", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "Practice mental approximations." },
      { title: "Para Jumbles & Fill in the Blanks", category: "Verbal", status: "Not Started", accuracy: 0, questionsSolved: 0, notes: "Spot pronoun links and transition words." }
    ],
    coreTopics: [
      { subject: "DBMS", topic: "Keys (Primary, Foreign, Candidate, Super)", status: "Not Started", confidence: "Low", notes: "Often asked as a warm-up interview question." },
      { subject: "DBMS", topic: "Concurrency Control & Locking", status: "Not Started", confidence: "Low", notes: "Two-phase locking (2PL) and dirty reads." },
      { subject: "OS", topic: "Virtual Memory, Paging & Thrashing", status: "Not Started", confidence: "Low", notes: "Page faults, TLB, LRU replacement." },
      { subject: "OS", topic: "Semaphores, Mutex & Producer-Consumer", status: "Not Started", confidence: "Low", notes: "Synchronization primitives and race conditions." },
      { subject: "CN", topic: "IP Addressing, Subnetting & NAT", status: "Not Started", confidence: "Low", notes: "IPv4 classes, CIDR notation basics." },
      { subject: "CN", topic: "REST APIs & HTTP Status Codes", status: "Not Started", confidence: "Low", notes: "Know 200, 201, 400, 401, 403, 404, 500." },
      { subject: "OOP", topic: "Abstract Class vs Interface", status: "Not Started", confidence: "Low", notes: "Compare constructors, inheritance & use cases." },
      { subject: "OOP", topic: "Composition vs Inheritance", status: "Not Started", confidence: "Low", notes: "Favor 'has-a' over deep 'is-a' hierarchies." }
    ],
    interviewItems: [
      { type: "HR", question: "Describe a challenging project you worked on and how you solved it.", company: "General", status: "Not Started", tip: "Use the STAR method: Situation, Task, Action, Result.", answer: "" },
      { type: "HR", question: "How do you handle tight deadlines or disagreements in a team?", company: "General", status: "Not Started", tip: "Highlight calm communication, prioritizing impact, and listening to teammates.", answer: "" },
      { type: "HR", question: "Where do you see yourself in the next 3 to 5 years?", company: "General", status: "Not Started", tip: "Show realistic technical growth, ownership, and mentoring aspirations.", answer: "" },
      { type: "HR", question: "Do you have any questions for us?", company: "General", status: "Not Started", tip: "Always prepare 2 thoughtful questions about team workflow, onboarding, or engineering culture.", answer: "" },
      { type: "Technical", question: "What is the difference between a Process and a Thread?", company: "General", status: "Not Started", tip: "Mention memory isolation, context switch overhead, and communication cost.", answer: "" },
      { type: "Technical", question: "Explain HashMap internal working and collision handling.", company: "Product Companies", status: "Not Started", tip: "Cover hashing, buckets, chaining / open addressing, load factor, and resizing.", answer: "" }
    ]
  };
}
