// Comprehensive DSA, CS Core, System Design, SQL, STAR & Placement Vault

export interface DsaPatternFull {
  name: string;
  clues: string;
  complexity: string;
  skeleton: string;
  problems: string[];
}

export const DSA_PATTERNS_FULL: DsaPatternFull[] = [
  { name: "Two Pointers", clues: "Sorted array, pairs/triplets summing to target, palindrome check, in-place dedupe.", complexity: "O(n) | O(1)", skeleton: "l=0, r=n-1; while(l<r){ check; move l or r }", problems: ["Two Sum II", "3Sum", "Container With Most Water", "Trapping Rain Water", "Valid Palindrome"] },
  { name: "Sliding Window (Fixed & Dynamic)", clues: "Contiguous subarray/substring, longest/shortest window satisfying condition, max sum of size k.", complexity: "O(n) | O(k)", skeleton: "expand r; while(invalid) shrink l; update ans", problems: ["Longest Substring Without Repeating Chars", "Minimum Window Substring", "Permutation in String", "Max Consecutive Ones III", "Fruit Into Baskets"] },
  { name: "Fast & Slow Pointers (Floyd)", clues: "Cycle detection in linked list/array, finding middle node, happy number.", complexity: "O(n) | O(1)", skeleton: "slow=slow.next; fast=fast.next.next; if(slow==fast) cycle", problems: ["Linked List Cycle II", "Middle of Linked List", "Find the Duplicate Number", "Palindrome Linked List"] },
  { name: "Binary Search (Index & Answer)", clues: "Sorted/rotated array, monotonic predicate ('minimize maximum' or 'maximize minimum').", complexity: "O(log n) | O(1)", skeleton: "while(l<=r){ mid=l+(r-l)/2; adjust l/r }", problems: ["Search in Rotated Sorted Array", "Koko Eating Bananas", "Capacity To Ship Packages", "Aggressive Cows", "Median of Two Sorted Arrays"] },
  { name: "Prefix Sum + HashMap", clues: "Subarray sum equals k, count subarrays divisible by k, 2D range sum queries.", complexity: "O(n) | O(n)", skeleton: "sum+=x; ans+=map[sum-k]; map[sum]++", problems: ["Subarray Sum Equals K", "Contiguous Array", "Subarray Sums Divisible by K", "Product of Array Except Self"] },
  { name: "Monotonic Stack", clues: "Next greater/smaller element, span, largest rectangle in histogram, daily temperatures.", complexity: "O(n) | O(n)", skeleton: "while(!st.empty() && top < cur) pop & compute; push cur", problems: ["Daily Temperatures", "Largest Rectangle in Histogram", "Next Greater Element II", "Asteroid Collision", "Online Stock Span"] },
  { name: "Merge Intervals", clues: "Overlapping time slots, meeting rooms, insert/merge ranges, min arrows to burst balloons.", complexity: "O(n log n) | O(n)", skeleton: "sort by start; if(cur.start <= last.end) merge else push", problems: ["Merge Intervals", "Insert Interval", "Non-overlapping Intervals", "Meeting Rooms II", "Min Arrows to Burst Balloons"] },
  { name: "Cyclic Sort", clues: "Numbers strictly in range [1..n] or [0..n], find missing/duplicate in O(1) space.", complexity: "O(n) | O(1)", skeleton: "while(a[i] != a[a[i]-1]) swap(a[i], a[a[i]-1])", problems: ["Missing Number", "Find All Duplicates in an Array", "First Missing Positive", "Find the Corrupt Pair"] },
  { name: "Linked List In-Place Reversal", clues: "Reverse whole list, sublist [l..r], k-group reversal, swap pairs.", complexity: "O(n) | O(1)", skeleton: "nxt=cur.next; cur.next=prev; prev=cur; cur=nxt", problems: ["Reverse Linked List", "Reverse Linked List II", "Reverse Nodes in k-Group", "Reorder List"] },
  { name: "Tree DFS (Pre/In/Post)", clues: "Depth, diameter, path sum, LCA, validate BST, serialize/deserialize.", complexity: "O(n) | O(h)", skeleton: "if(!node) return base; L=dfs(left); R=dfs(right); combine", problems: ["Diameter of Binary Tree", "Lowest Common Ancestor", "Binary Tree Max Path Sum", "Validate BST", "Construct Tree from Pre & Inorder"] },
  { name: "Tree BFS (Level Order)", clues: "Level-by-level processing, zig-zag, right side view, min depth.", complexity: "O(n) | O(w)", skeleton: "queue=[root]; while(q){ sz=q.size(); for i..sz push kids }", problems: ["Binary Tree Level Order", "Right Side View", "Zigzag Level Order", "Rotting Oranges"] },
  { name: "Heap / Top-K / Two Heaps", clues: "Top k frequent/largest, merge k sorted lists, running median, task scheduling.", complexity: "O(n log k) | O(k)", skeleton: "maintain min-heap of size k; pop when size > k", problems: ["Kth Largest Element", "Top K Frequent Elements", "Merge k Sorted Lists", "Find Median from Data Stream", "Task Scheduler"] },
  { name: "Backtracking (Subsets / Perms)", clues: "Generate ALL combinations, subsets, permutations, N-Queens, Sudoku, word search.", complexity: "O(2^n) / O(n!)", skeleton: "choose; dfs(next); unchoose (pop_back)", problems: ["Subsets II", "Combination Sum", "Permutations", "Word Search", "N-Queens"] },
  { name: "Graph BFS / DFS / Flood Fill", clues: "Connected components, islands, shortest path in unweighted grid, bipartite check.", complexity: "O(V + E)", skeleton: "visited[u]=1; push/recurse neighbors", problems: ["Number of Islands", "Clone Graph", "Word Ladder", "Is Graph Bipartite?", "Pacific Atlantic Water Flow"] },
  { name: "Topological Sort (Kahn's BFS)", clues: "Course prerequisites, build order, dependency graph, cycle detection in directed graph.", complexity: "O(V + E)", skeleton: "indegree[v]++; push 0-indegree; pop & decrement", problems: ["Course Schedule I & II", "Alien Dictionary", "Minimum Height Trees", "Parallel Courses"] },
  { name: "Dijkstra & Shortest Paths", clues: "Weighted graph (non-negative weights), network delay time, cheapest flights.", complexity: "O(E log V)", skeleton: "minHeap<(dist,u)>; relax if d+w < dist[v]", problems: ["Network Delay Time", "Path With Minimum Effort", "Cheapest Flights Within K Stops", "Swim in Rising Water"] },
  { name: "Union-Find (DSU)", clues: "Dynamic connectivity, redundant edge, merging accounts, Kruskal's MST.", complexity: "O(alpha(n))", skeleton: "find(x) with path compression; union by rank/size", problems: ["Redundant Connection", "Accounts Merge", "Number of Provinces", "Longest Consecutive Sequence"] },
  { name: "1D / 2D Dynamic Programming", clues: "Optimal count/min/max with overlapping subproblems: knapsack, LCS, LIS, coins, grid paths.", complexity: "O(n*m)", skeleton: "dp[i][j] = transition(smaller states) + base cases", problems: ["House Robber", "Coin Change", "Longest Increasing Subsequence", "Edit Distance", "Partition Equal Subset Sum", "0/1 Knapsack"] },
  { name: "Greedy & Sorting", clues: "Local optimum gives global optimum: jump game, gas station, activity selection, fractional knapsack.", complexity: "O(n log n)", skeleton: "sort by end/ratio/diff; greedily pick valid step", problems: ["Jump Game I & II", "Gas Station", "Partition Labels", "Candy", "Merge Triplets"] },
  { name: "Trie (Prefix Tree) & Bit Manipulation", clues: "Autocomplete, word dictionary, XOR tricks, single number, power of two.", complexity: "O(L) / O(1)", skeleton: "node->children[c-'a']; XOR cancels duplicates (a^a=0)", problems: ["Implement Trie", "Design Add & Search Words", "Single Number", "Counting Bits", "Maximum XOR of Two Numbers"] },
];

export const CS_CORE_QA_FULL: { topic: string; q: string; a: string }[] = [
  { topic: "OS", q: "Process vs Thread?", a: "Process has isolated memory/address space & heavy context switch. Threads share code/data/heap of parent process, have own stack/registers, and switch cheaply." },
  { topic: "OS", q: "4 Coffman conditions for Deadlock?", a: "1) Mutual Exclusion, 2) Hold & Wait, 3) No Preemption, 4) Circular Wait. Break any one to prevent deadlock." },
  { topic: "OS", q: "Paging vs Segmentation?", a: "Paging splits memory into fixed-size pages/frames (no external fragmentation). Segmentation splits into variable logical units (functions/arrays; can cause external frag)." },
  { topic: "OS", q: "Virtual Memory & Thrashing?", a: "Virtual memory lets programs exceed RAM using disk swap pages. Thrashing happens when the OS spends more time swapping pages than executing instructions." },
  { topic: "OS", q: "Mutex vs Semaphore?", a: "Mutex = binary locking with ownership (only locker unlocks). Semaphore = signaling integer counter allowing N concurrent threads (no strict ownership)." },
  { topic: "OS", q: "CPU Scheduling: Preemptive vs Non-Preemptive?", a: "Preemptive (RR, SRTF) can interrupt running process; Non-preemptive (FCFS, SJF) runs until completion or I/O block." },
  { topic: "OS", q: "Zombie vs Orphan process?", a: "Zombie: terminated child whose exit status hasn't been read by parent yet. Orphan: child whose parent died; adopted by init/systemd (PID 1)." },
  { topic: "OS", q: "What is TLB (Translation Lookaside Buffer)?", a: "Fast hardware cache storing recent virtual-to-physical page translations; cuts memory lookups from 2 to 1 on cache hit." },
  { topic: "DBMS", q: "ACID properties?", a: "Atomicity (all-or-nothing), Consistency (valid state invariants), Isolation (concurrent txns behave serially), Durability (committed data survives crashes via WAL)." },
  { topic: "DBMS", q: "Normalization (1NF, 2NF, 3NF, BCNF)?", a: "1NF: atomic values. 2NF: no partial dependency on composite PK. 3NF: no transitive dependency. BCNF: every determinant is a candidate key." },
  { topic: "DBMS", q: "Clustered vs Non-Clustered Index?", a: "Clustered (1 per table) physically sorts data rows by index key (InnoDB PK). Non-clustered stores separate sorted keys pointing to rows/PKs." },
  { topic: "DBMS", q: "Why B+Trees over Hash indexes for DBs?", a: "B+Trees support efficient range queries (>, <, BETWEEN) and ORDER BY with linked leaf nodes; Hash indexes only support exact (=) lookups." },
  { topic: "DBMS", q: "SQL Isolation Levels & Anomalies?", a: "Read Uncommitted (dirty reads), Read Committed (prevents dirty), Repeatable Read (prevents non-repeatable), Serializable (prevents phantoms too)." },
  { topic: "DBMS", q: "TRUNCATE vs DELETE vs DROP?", a: "DELETE (DML, row-by-row, WHERE, rollbackable). TRUNCATE (DDL, deallocates all pages fast, keeps schema). DROP (DDL, removes table & schema)." },
  { topic: "DBMS", q: "INNER vs LEFT vs FULL OUTER JOIN?", a: "INNER: matching rows only. LEFT: all left rows + matched right (NULL if missing). FULL: all rows from both sides." },
  { topic: "DBMS", q: "CAP Theorem?", a: "In a distributed store during a Network Partition (P), you must choose either Consistency (C — latest write) or Availability (A — always respond)." },
  { topic: "CN", q: "TCP vs UDP?", a: "TCP: connection-oriented (3-way handshake), reliable, ordered, congestion control (HTTP, SSH). UDP: connectionless, fast, best-effort (DNS, VoIP, gaming)." },
  { topic: "CN", q: "Explain TCP 3-way handshake?", a: "Client sends SYN -> Server replies SYN-ACK -> Client sends ACK. Connection established. Closing uses 4-way FIN/ACK." },
  { topic: "CN", q: "What happens when you type google.com?", a: "DNS lookup -> TCP handshake -> TLS handshake -> HTTP GET request -> Server/CDN responds -> Browser parses HTML/CSS/JS & renders DOM." },
  { topic: "CN", q: "HTTP vs HTTPS (TLS)?", a: "HTTPS wraps HTTP in TLS: uses asymmetric encryption (RSA/ECDHE + certs) to exchange a fast symmetric session key (AES-GCM) for all payload data." },
  { topic: "CN", q: "HTTP Status Codes you must know?", a: "200 OK, 201 Created, 301 Moved Permanently, 400 Bad Request, 401 Unauthorized (unauth), 403 Forbidden (no perm), 404 Not Found, 429 Rate Limited, 500/502/503 Server errors." },
  { topic: "CN", q: "REST vs GraphQL vs gRPC?", a: "REST: resource URLs + JSON over HTTP. GraphQL: single endpoint, client picks exact fields. gRPC: binary Protobuf over HTTP/2 (ultra-fast internal microservices)." },
  { topic: "CN", q: "Cookie vs Session vs JWT?", a: "Session stores state in server/Redis (lookup by cookie ID). JWT is stateless signed token (header.payload.sig) verified via secret/public key." },
  { topic: "OOP", q: "4 Pillars of OOP?", a: "Encapsulation (hide state), Abstraction (hide complexity via interfaces), Inheritance (reuse/extend), Polymorphism (one interface, multiple behaviors)." },
  { topic: "OOP", q: "Compile-time vs Runtime Polymorphism?", a: "Compile-time = method/operator overloading (static binding). Runtime = method overriding via virtual table/dynamic dispatch." },
  { topic: "OOP", q: "Abstract Class vs Interface?", a: "Abstract class can hold state/constructors & partial implementation (single inheritance). Interface defines a pure contract (multiple implementation allowed)." },
  { topic: "OOP", q: "SOLID Principles in 1 line each?", a: "S: Single Responsibility | O: Open/Closed | L: Liskov Substitution | I: Interface Segregation | D: Dependency Inversion." },
  { topic: "OOP", q: "Composition vs Inheritance?", a: "Favor composition ('has-a') over inheritance ('is-a') to reduce tight coupling and fragile base-class bugs." },
];

export const SQL_PATTERNS_FULL: { pattern: string; example: string; use: string }[] = [
  { pattern: "Top-N per Group (Window Fn)", example: "SELECT * FROM (SELECT *, DENSE_RANK() OVER (PARTITION BY dept ORDER BY sal DESC) r FROM emp) t WHERE r <= 3;", use: "Nth highest salary per department" },
  { pattern: "Running Total / Moving Avg", example: "SELECT dt, SUM(amt) OVER (ORDER BY dt ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) FROM sales;", use: "7-day rolling revenue" },
  { pattern: "Lead / Lag Comparison", example: "SELECT dt, rev - LAG(rev) OVER (ORDER BY dt) AS diff FROM daily;", use: "Day-over-day growth / streak gaps" },
  { pattern: "Find Duplicates", example: "SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;", use: "Data cleaning & uniqueness checks" },
  { pattern: "Anti-Join (Missing Records)", example: "SELECT c.id FROM customers c LEFT JOIN orders o ON c.id=o.cid WHERE o.id IS NULL;", use: "Users who never ordered" },
  { pattern: "Conditional Aggregation", example: "SELECT dept, SUM(CASE WHEN status='won' THEN 1 ELSE 0 END) AS wins FROM deals GROUP BY dept;", use: "Pivot counts in one scan" },
  { pattern: "Self-Join (Hierarchy)", example: "SELECT e.name, m.name AS mgr FROM emp e LEFT JOIN emp m ON e.mgr_id=m.id;", use: "Employees earning more than manager" },
  { pattern: "CTE Chaining", example: "WITH active AS (SELECT * FROM users WHERE active=1) SELECT COUNT(*) FROM active;", use: "Readable multi-step analytics queries" },
];

export const DSA_SYS_DESIGN_FULL: { title: string; scale: string; flow: string }[] = [
  { title: "URL Shortener (Bit.ly)", scale: "100M reads/day, 100:1 R/W", flow: "Base62(counter/Snowflake ID) -> 7 chars (~3.5T URLs). Cache hot keys in Redis. HTTP 301 (SEO) vs 302 (analytics)." },
  { title: "Rate Limiter", scale: "Sub-ms edge latency", flow: "Token Bucket / Sliding Window Log in Redis via Lua script for atomic check-and-decrement. Return 429 + Retry-After." },
  { title: "WhatsApp / Chat System", scale: "1B users, real-time", flow: "Persistent WebSockets via stateful Gateway. Route via Presence Service + Redis Pub/Sub. Store msgs in Cassandra/ScyllaDB (partitioned by chat_id + msg_ts)." },
  { title: "Instagram / News Feed", scale: "500M DAU, heavy read", flow: "Hybrid Fan-out: push posts to followers' Redis timelines for normal users; pull on read for celebrities (10M+ followers)." },
  { title: "Uber / Ride Matching", scale: "Live GPS every 4s", flow: "Geohash / H3 spatial index in memory/Redis for nearest drivers. Lock matched driver atomically in transaction to prevent double booking." },
  { title: "Notification System", scale: "Millions/min burst", flow: "API -> Kafka topic per channel (Push/Email/SMS) -> Worker pool with retry + DLQ + deduplication idempotency key." },
  { title: "Distributed Cache (Redis)", scale: "<1ms P99 reads", flow: "Cache-aside for reads, Write-through for consistency. Consistent hashing ring for shard scaling + LRU eviction + TTL jitter against stampede." },
  { title: "YouTube / Video Streaming", scale: "PB storage, global", flow: "Pre-signed S3 upload -> Async transcode workers (FFmpeg -> 480/720/1080p HLS chunks) -> Serve via global CDN." },
  { title: "Search Autocomplete (Typeahead)", scale: "<50ms keystroke", flow: "Trie pre-loaded with top-k queries per prefix node. Rebuilt hourly from aggregated search logs; served from edge memory." },
  { title: "Payment / Wallet Ledger", scale: "Zero data loss", flow: "Double-entry immutable ledger (debit + credit rows). Idempotency-Key header prevents duplicate charges. Async reconciliation via webhooks." },
];

export const DSA_STAR_FULL: { q: string; star: string }[] = [
  { q: "Tell me about a tough bug you solved under pressure.", star: "S: Prod API spiked to 500s during peak launch. T: Restore uptime within 30 mins. A: Checked logs/flamegraph, isolated N+1 query exhausting DB pool, deployed hotfix + added Redis caching. R: Latency dropped 92%, 0% errors post-fix." },
  { q: "Disagreement with a teammate or senior?", star: "S: Debate over SQL vs NoSQL for orders table. T: Choose maintainable schema before sprint lock. A: Built a quick benchmark + listed ACID/join needs calmly without ego. R: Team aligned on Postgres; avoided future consistency bugs." },
  { q: "A time you missed a deadline / failed?", star: "S: Underestimated OAuth edge cases on a sprint task. T: Ship securely without delaying release. A: Flagged risk 2 days early, split scope into MVP + follow-up PR, paired with QA. R: Shipped core flow on time; added automated token tests." },
  { q: "Tight deadline with ambiguous requirements?", star: "S: Product asked for 'analytics dashboard' in 4 days. T: Deliver high-value MVP. A: Asked 3 clarifying questions on top KPIs, mocked wireframes in 2h, built API + 4 core cards first. R: Shipped 1 day early; stakeholders loved clarity." },
  { q: "How did you improve performance or cost?", star: "S: Monthly cloud DB bill spiked 3x. T: Cut spend without hurting UX. A: Profiled slow queries, added composite indexes, pruned unused polling endpoints. R: Query time fell 84% and DB bill dropped 48%." },
  { q: "Time you mentored or helped someone?", star: "S: Junior dev struggled with Git rebases & PR size. T: Speed up team velocity. A: Ran a 20m pair session, wrote a 1-page team checklist. R: Their PR review cycle shortened from 3 days to 6 hours." },
  { q: "Why this company / why should we hire you?", star: "Highlight 1 specific product/engineering challenge they solve + 1 concrete project metric you shipped + willingness to own outcomes end-to-end." },
  { q: "Biggest technical trade-off you made?", star: "S: Needed real-time leaderboard for 50k users. T: Balance freshness vs DB load. A: Used Redis Sorted Sets refreshed every 30s instead of live SQL ORDER BY. R: 99th percentile dropped from 420ms to 9ms." },
];

export const ATS_CHECKLIST_FULL: string[] = [
  "Single-column clean PDF (no tables, text boxes, skill bars, or multi-column layouts).",
  "File name format: FirstName_LastName_Role_2026.pdf.",
  "Every bullet follows: Strong Action Verb + What You Built + Quantified Impact (%, ms, users, Rs/$).",
  "Keep to 1 page if < 3 years experience; crisp 10-10.5pt readable font (Inter/Calibri/Arial).",
  "Match exact keywords from the Job Description (e.g., TypeScript, PostgreSQL, REST, Redis, Docker).",
  "List 2-3 deployed live projects with clickable GitHub + Live Demo links.",
  "Put Tech Stack grouped by category: Languages | Frameworks | Databases | Cloud/Tools.",
  "Remove generic fluff ('hardworking team player', 'references available upon request').",
  "Include LeetCode / Codeforces rating or top contest rank ONLY if strong/verifiable.",
  "Use consistent date formatting (e.g., May 2025 - Aug 2025) and reverse-chronological order.",
  "Pass an instant text-copy test: Ctrl+A -> Ctrl+C into Notepad must stay clean & ordered.",
  "Zero spelling/grammar typos and zero dead/404 portfolio links.",
];

export const DSA_REFERRAL_FULL: { title: string; body: string }[] = [
  { title: "1. LinkedIn Cold Referral DM (Short)", body: "Hi [Name], I'm applying for [Role] (Job ID: [ID]) at [Company]. I built [1-line project with metric] using [stack]. Would you be open to referring me? Resume: [link]. Totally understand if busy—thanks!" },
  { title: "2. Alumni Referral Email", body: "Subject: [College] alum applying for [Role] — [ID]\n\nHi [Name], fellow [College] grad here! Loved your work on [team/product]. I've shipped [metric/project]. Attached my 1-page resume—would really appreciate a quick referral for [ID]." },
  { title: "3. Recruiter Cold Email", body: "Subject: [Role] | [YOE/Grad] | Built [Key Metric]\n\nHi [Name], saw [Company] is hiring for [Role]. Quick snapshot:\n- [Metric 1]\n- [Metric 2]\n- Live demo: [url]\nResume attached—happy to chat for 10 mins this week." },
  { title: "4. Follow-Up DM (After 5 Days)", body: "Hi [Name], quick bump on my note above for [Role] ([ID]) in case it got buried. No pressure at all—appreciate your time!" },
  { title: "5. Post-Interview Thank You Note", body: "Hi [Name], thanks for the thoughtful discussion on [specific topic] today. Loved hearing how your team tackles [problem]. Looking forward to next steps!" },
  { title: "6. Accepting / Negotiating Offer", body: "Thank you so much for the offer! I'm genuinely excited about the team and impact. Given my competing experience/benchmarks, is there flexibility to bring base/equity closer to [X]?" },
];
