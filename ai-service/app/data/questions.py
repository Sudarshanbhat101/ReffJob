"""Static question bank for the adaptive mock interview.

Each question has: id, topic, difficulty (easy/medium/hard), text, expected_points
(keywords/phrases a good answer should touch — used for heuristic scoring).
"""

QUESTIONS: list[dict] = [
    # ---- DSA ----
    {"id": "dsa1", "topic": "DSA", "difficulty": "easy", "text": "What is the time complexity of binary search, and what precondition does it require on the input?", "expected_points": ["o(log n)", "sorted", "divide", "half"]},
    {"id": "dsa2", "topic": "DSA", "difficulty": "easy", "text": "Explain the difference between an array and a linked list, including one trade-off of each.", "expected_points": ["contiguous", "pointer", "insertion", "random access", "memory"]},
    {"id": "dsa3", "topic": "DSA", "difficulty": "medium", "text": "How would you detect a cycle in a linked list? Name the algorithm and its time/space complexity.", "expected_points": ["floyd", "slow", "fast", "cycle", "o(n)", "o(1)"]},
    {"id": "dsa4", "topic": "DSA", "difficulty": "medium", "text": "Explain how a hash map achieves average O(1) lookup, and what causes worst-case degradation.", "expected_points": ["hash function", "bucket", "collision", "load factor", "o(1)"]},
    {"id": "dsa5", "topic": "DSA", "difficulty": "hard", "text": "Given an array, how would you find the maximum sum of a contiguous subarray in O(n) time?", "expected_points": ["kadane", "o(n)", "running sum", "reset", "negative"]},
    {"id": "dsa6", "topic": "DSA", "difficulty": "medium", "text": "Compare BFS and DFS traversal of a graph — when would you prefer one over the other?", "expected_points": ["queue", "stack", "level", "shortest path", "recursion"]},
    # ---- DBMS ----
    {"id": "dbms1", "topic": "DBMS", "difficulty": "easy", "text": "What is normalization in databases, and why is it used?", "expected_points": ["redundancy", "anomaly", "normal form", "dependency"]},
    {"id": "dbms2", "topic": "DBMS", "difficulty": "easy", "text": "Explain the difference between a primary key and a foreign key.", "expected_points": ["unique", "reference", "another table", "constraint"]},
    {"id": "dbms3", "topic": "DBMS", "difficulty": "medium", "text": "What are ACID properties in a database transaction? Briefly explain each.", "expected_points": ["atomicity", "consistency", "isolation", "durability"]},
    {"id": "dbms4", "topic": "DBMS", "difficulty": "medium", "text": "What is the difference between an INNER JOIN and a LEFT JOIN?", "expected_points": ["matching rows", "unmatched", "null", "both tables"]},
    {"id": "dbms5", "topic": "DBMS", "difficulty": "hard", "text": "How does an index speed up queries, and what is the trade-off of adding many indexes to a table?", "expected_points": ["b-tree", "lookup", "write overhead", "storage", "faster read"]},
    # ---- OS ----
    {"id": "os1", "topic": "OS", "difficulty": "easy", "text": "What is the difference between a process and a thread?", "expected_points": ["memory space", "lightweight", "shared", "independent"]},
    {"id": "os2", "topic": "OS", "difficulty": "medium", "text": "Explain what a deadlock is and name one condition necessary for it to occur.", "expected_points": ["mutual exclusion", "hold and wait", "circular wait", "no preemption", "resource"]},
    {"id": "os3", "topic": "OS", "difficulty": "medium", "text": "What is virtual memory, and why do operating systems use it?", "expected_points": ["paging", "physical memory", "isolation", "swap", "address space"]},
    {"id": "os4", "topic": "OS", "difficulty": "hard", "text": "Compare preemptive and non-preemptive CPU scheduling, with an example algorithm for each.", "expected_points": ["round robin", "fcfs", "priority", "context switch", "interrupt"]},
    # ---- Computer Networks ----
    {"id": "cn1", "topic": "Networks", "difficulty": "easy", "text": "What is the difference between TCP and UDP?", "expected_points": ["reliable", "connection", "ordered", "faster", "no guarantee"]},
    {"id": "cn2", "topic": "Networks", "difficulty": "medium", "text": "Explain what happens during a TCP three-way handshake.", "expected_points": ["syn", "ack", "syn-ack", "connection establishment"]},
    {"id": "cn3", "topic": "Networks", "difficulty": "medium", "text": "What is the difference between HTTP and HTTPS?", "expected_points": ["encryption", "tls", "ssl", "secure", "certificate"]},
    # ---- OOP ----
    {"id": "oop1", "topic": "OOP", "difficulty": "easy", "text": "Explain the four pillars of object-oriented programming.", "expected_points": ["encapsulation", "inheritance", "polymorphism", "abstraction"]},
    {"id": "oop2", "topic": "OOP", "difficulty": "medium", "text": "What is the difference between method overloading and method overriding?", "expected_points": ["same name", "different parameters", "compile time", "runtime", "inheritance"]},
    {"id": "oop3", "topic": "OOP", "difficulty": "hard", "text": "Explain the concept of dependency injection and why it's useful in large codebases.", "expected_points": ["loose coupling", "testability", "inversion of control", "dependency"]},
    # ---- Web ----
    {"id": "web1", "topic": "Web", "difficulty": "easy", "text": "What is the difference between authentication and authorization?", "expected_points": ["who you are", "what you can do", "identity", "permission"]},
    {"id": "web2", "topic": "Web", "difficulty": "medium", "text": "Explain what REST means and name two constraints of a RESTful API.", "expected_points": ["stateless", "resource", "uniform interface", "client-server", "cacheable"]},
    {"id": "web3", "topic": "Web", "difficulty": "medium", "text": "What is CORS, and why do browsers enforce it?", "expected_points": ["cross-origin", "same-origin policy", "security", "header"]},
    # ---- Projects / behavioural ----
    {"id": "proj1", "topic": "Projects", "difficulty": "medium", "text": "Walk me through the most technically challenging project on your resume — what was the challenge and how did you solve it?", "expected_points": ["challenge", "solution", "result", "technology"]},
    {"id": "proj2", "topic": "Projects", "difficulty": "medium", "text": "Tell me about a bug or issue you had a hard time debugging. How did you eventually find the root cause?", "expected_points": ["debug", "root cause", "tool", "log", "test"]},
    # ---- HR ----
    {"id": "hr1", "topic": "HR", "difficulty": "easy", "text": "Tell me about yourself and why you're interested in this kind of role.", "expected_points": ["background", "interest", "skills", "goal"]},
    {"id": "hr2", "topic": "HR", "difficulty": "easy", "text": "Describe a time you worked in a team and faced a disagreement. How did you resolve it?", "expected_points": ["team", "conflict", "communication", "resolution", "compromise"]},
    {"id": "hr3", "topic": "HR", "difficulty": "medium", "text": "Where do you see yourself professionally in the next 2-3 years?", "expected_points": ["growth", "goal", "learn", "skill", "role"]},
]

TOPIC_ORDER = ["DSA", "DBMS", "OS", "Networks", "OOP", "Web", "Projects", "HR"]
DIFFICULTY_RANK = {"easy": 0, "medium": 1, "hard": 2}
