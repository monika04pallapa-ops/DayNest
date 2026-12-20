import type { RoadmapTemplate } from "../types";

export const ROADMAP_TEMPLATES: RoadmapTemplate[] = [
{"key": "java", "title": "Java Programming", "category": "Java Programming", "description": "Structured study roadmap; verify exam coverage against the official syllabus.", "topics": [{"title": "Fundamentals", "description": "", "subtasks": ["JDK and JVM", "Variables and types", "Operators", "Control flow", "Methods", "Arrays and strings"]}, {"title": "Object-oriented programming", "description": "", "subtasks": ["Classes and objects", "Constructors", "Inheritance", "Interfaces", "Polymorphism", "Encapsulation"]}, {"title": "Core Java", "description": "", "subtasks": ["Exceptions", "Generics", "Collections", "Streams and lambdas", "File I/O", "Concurrency"]}, {"title": "Applied Java", "description": "", "subtasks": ["JDBC", "Unit testing", "Data structures and algorithms", "Build a project"]}]},
{"key": "gate-da", "title": "GATE DA", "category": "GATE DA", "description": "Structured study roadmap; verify exam coverage against the official syllabus.", "topics": [{"title": "General Aptitude", "description": "", "subtasks": ["Verbal aptitude", "Quantitative aptitude", "Analytical aptitude", "Spatial aptitude"]}, {"title": "Probability and Statistics", "description": "", "subtasks": ["Counting", "Conditional probability and Bayes theorem", "Random variables", "Distributions", "Expectation and variance", "Correlation", "Central limit theorem", "Confidence intervals", "Hypothesis tests"]}, {"title": "Linear Algebra", "description": "", "subtasks": ["Vector spaces", "Linear independence", "Matrices and rank", "Linear systems", "Eigenvalues and eigenvectors", "Projections", "LU and SVD"]}, {"title": "Calculus and Optimization", "description": "", "subtasks": ["Limits and continuity", "Differentiation", "Taylor series", "Maxima and minima", "Single variable optimization"]}, {"title": "Programming and DSA", "description": "", "subtasks": ["Python", "Stacks and queues", "Linked lists", "Trees", "Hash tables", "Searching and sorting", "Graphs", "Shortest paths"]}, {"title": "Databases and Warehousing", "description": "", "subtasks": ["ER model", "Relational algebra", "SQL", "Constraints and normalization", "File organization", "Indexing", "Data transformation", "Warehouse schemas"]}, {"title": "Machine Learning", "description": "", "subtasks": ["Regression", "Classification", "Naive Bayes", "KNN", "SVM", "Decision trees", "Bias variance", "Cross validation", "Neural networks", "Clustering", "PCA"]}, {"title": "Artificial Intelligence", "description": "", "subtasks": ["Informed and uninformed search", "Adversarial search", "Propositional and predicate logic", "Conditional independence", "Exact and approximate inference"]}]},
{"key": "gate-cse", "title": "GATE CSE", "category": "GATE CSE", "description": "Structured study roadmap; verify exam coverage against the official syllabus.", "topics": [{"title": "General Aptitude", "description": "", "subtasks": ["Verbal aptitude", "Quantitative aptitude", "Analytical aptitude", "Spatial aptitude"]}, {"title": "Engineering Mathematics", "description": "", "subtasks": ["Discrete mathematics", "Logic", "Sets and relations", "Combinatorics", "Graph theory", "Linear algebra", "Calculus", "Probability and statistics"]}, {"title": "Digital Logic", "description": "", "subtasks": ["Boolean algebra", "Combinational circuits", "Sequential circuits", "Number representations", "Arithmetic"]}, {"title": "Computer Organization", "description": "", "subtasks": ["Machine instructions", "Addressing modes", "ALU and control", "Pipelining", "Memory hierarchy", "I/O and interrupts"]}, {"title": "Programming and Data Structures", "description": "", "subtasks": ["C programming", "Recursion", "Arrays", "Stacks and queues", "Linked lists", "Trees", "Heaps", "Graphs"]}, {"title": "Algorithms", "description": "", "subtasks": ["Complexity", "Searching and sorting", "Hashing", "Greedy", "Dynamic programming", "Divide and conquer", "Graph traversal", "Minimum spanning trees", "Shortest paths"]}, {"title": "Theory of Computation", "description": "", "subtasks": ["Regular languages", "Finite automata", "Context-free grammars", "Pushdown automata", "Turing machines", "Undecidability"]}, {"title": "Compiler Design", "description": "", "subtasks": ["Lexical analysis", "Parsing", "Syntax directed translation", "Runtime environments", "Intermediate code", "Optimization", "Data flow analysis"]}, {"title": "Operating Systems", "description": "", "subtasks": ["Processes and threads", "Synchronization", "Deadlocks", "Scheduling", "Memory management", "Virtual memory", "File systems"]}, {"title": "Databases", "description": "", "subtasks": ["ER model", "Relational algebra", "SQL", "Normalization", "Indexing", "Transactions and concurrency"]}, {"title": "Computer Networks", "description": "", "subtasks": ["Layering", "Switching", "Data link and MAC", "IP addressing and routing", "TCP and UDP", "Congestion control", "DNS HTTP and email"]}]},
  // ==========================================
  // PYTHON
  // ==========================================
  {
    key: "python",
    title: "Python Programming",
    category: "Python",
    description: "Learn Python from the fundamentals to practical projects.",
    topics: [
      {
        title: "Python Fundamentals",
        description: "Understand basic Python syntax.",
        subtasks: [
          "Install Python and configure VS Code",
          "Write your first Python program",
          "Learn variables and data types",
          "Practice input and output",
          "Learn operators",
        ],
      },
      {
        title: "Control Flow",
        description: "Control how programs execute.",
        subtasks: [
          "Learn if, elif and else",
          "Practice for loops",
          "Practice while loops",
          "Learn break and continue",
          "Solve basic programming problems",
        ],
      },
      {
        title: "Data Structures",
        description: "Store and manipulate collections.",
        subtasks: [
          "Learn strings",
          "Learn lists",
          "Learn tuples",
          "Learn dictionaries",
          "Learn sets",
        ],
      },
      {
        title: "Functions and Modules",
        description: "Write reusable Python code.",
        subtasks: [
          "Define and call functions",
          "Learn parameters and return values",
          "Understand variable scope",
          "Import Python modules",
          "Learn pip and virtual environments",
        ],
      },
      {
        title: "Object-Oriented Programming",
        description: "Organize code using objects.",
        subtasks: [
          "Learn classes and objects",
          "Understand constructors",
          "Learn inheritance",
          "Learn encapsulation",
          "Practice polymorphism",
        ],
      },
      {
        title: "Files and Error Handling",
        description: "Work with files and exceptions.",
        subtasks: [
          "Read and write text files",
          "Work with JSON",
          "Work with CSV files",
          "Learn try and except",
          "Handle common exceptions",
        ],
      },
      {
        title: "Python Projects",
        description: "Apply your Python knowledge.",
        subtasks: [
          "Build a calculator",
          "Build a quiz application",
          "Build an expense tracker",
          "Build a command-line to-do application",
          "Publish a project on GitHub",
        ],
      },
    ],
  },

  // ==========================================
  // C PROGRAMMING
  // ==========================================
  {
    key: "c",
    title: "C Programming",
    category: "C",
    description: "Build strong programming and memory-management fundamentals.",
    topics: [
      {
        title: "C Fundamentals",
        description: "Understand the basics of C.",
        subtasks: [
          "Install a C compiler",
          "Write your first C program",
          "Learn variables and data types",
          "Practice printf and scanf",
          "Learn operators",
        ],
      },
      {
        title: "Control Statements",
        description: "Learn program control flow.",
        subtasks: [
          "Learn if and else",
          "Learn switch statements",
          "Practice for loops",
          "Practice while and do-while loops",
          "Solve pattern problems",
        ],
      },
      {
        title: "Arrays and Strings",
        description: "Work with collections of data.",
        subtasks: [
          "Learn one-dimensional arrays",
          "Learn multidimensional arrays",
          "Understand C strings",
          "Practice string functions",
          "Solve array problems",
        ],
      },
      {
        title: "Functions",
        description: "Create modular programs.",
        subtasks: [
          "Declare and define functions",
          "Learn function parameters",
          "Understand return values",
          "Learn recursion",
        ],
      },
      {
        title: "Pointers and Memory",
        description: "Understand memory management.",
        subtasks: [
          "Learn memory addresses",
          "Understand pointers",
          "Practice pointer arithmetic",
          "Learn malloc and calloc",
          "Learn realloc and free",
        ],
      },
      {
        title: "Structures and Files",
        description: "Organize and persist information.",
        subtasks: [
          "Learn structures",
          "Learn unions",
          "Understand typedef",
          "Read and write files",
          "Build a student record system",
        ],
      },
    ],
  },

  // ==========================================
  // HTML AND CSS
  // ==========================================
  {
    key: "html-css",
    title: "HTML and CSS",
    category: "Web Development",
    description: "Learn to build attractive and responsive websites.",
    topics: [
      {
        title: "HTML Fundamentals",
        description: "Build structured web pages.",
        subtasks: [
          "Understand HTML document structure",
          "Learn headings and paragraphs",
          "Add links and images",
          "Create lists and tables",
          "Learn semantic HTML",
        ],
      },
      {
        title: "HTML Forms",
        description: "Collect user information.",
        subtasks: [
          "Create input fields",
          "Learn labels and buttons",
          "Create select menus",
          "Learn form validation",
          "Understand accessible forms",
        ],
      },
      {
        title: "CSS Fundamentals",
        description: "Style web pages.",
        subtasks: [
          "Learn CSS selectors",
          "Work with colors and fonts",
          "Understand the box model",
          "Learn margins and padding",
          "Understand CSS specificity",
        ],
      },
      {
        title: "Layouts",
        description: "Arrange elements on a page.",
        subtasks: [
          "Learn display properties",
          "Understand positioning",
          "Practice Flexbox",
          "Practice CSS Grid",
        ],
      },
      {
        title: "Responsive Design",
        description: "Support mobile and desktop screens.",
        subtasks: [
          "Learn media queries",
          "Use relative units",
          "Create mobile-first layouts",
          "Build responsive navigation",
          "Test different screen sizes",
        ],
      },
      {
        title: "Web Design Projects",
        description: "Apply your design skills.",
        subtasks: [
          "Build a personal portfolio",
          "Build a landing page",
          "Build a responsive dashboard",
          "Check accessibility",
          "Publish a website",
        ],
      },
    ],
  },

  // ==========================================
  // JAVASCRIPT
  // ==========================================
  {
    key: "javascript",
    title: "JavaScript Programming",
    category: "JavaScript",
    description: "Learn interactive web development with JavaScript.",
    topics: [
      {
        title: "JavaScript Fundamentals",
        description: "Learn the core language.",
        subtasks: [
          "Learn let and const",
          "Understand data types",
          "Learn operators",
          "Practice conditional statements",
          "Practice loops",
        ],
      },
      {
        title: "Functions and Collections",
        description: "Write reusable JavaScript.",
        subtasks: [
          "Learn regular functions",
          "Learn arrow functions",
          "Practice arrays",
          "Practice objects",
          "Learn map, filter and reduce",
        ],
      },
      {
        title: "DOM Manipulation",
        description: "Make web pages interactive.",
        subtasks: [
          "Select HTML elements",
          "Modify element content",
          "Create and remove elements",
          "Handle browser events",
          "Build an interactive form",
        ],
      },
      {
        title: "Modern JavaScript",
        description: "Learn modern language features.",
        subtasks: [
          "Learn destructuring",
          "Learn spread and rest operators",
          "Use template literals",
          "Learn ES modules",
          "Understand optional chaining",
        ],
      },
      {
        title: "Asynchronous JavaScript",
        description: "Work with asynchronous operations.",
        subtasks: [
          "Understand callbacks",
          "Learn promises",
          "Learn async and await",
          "Use the Fetch API",
          "Handle network errors",
        ],
      },
      {
        title: "JavaScript Projects",
        description: "Build practical applications.",
        subtasks: [
          "Build a calculator",
          "Build a to-do application",
          "Build a quiz application",
          "Build an API-powered application",
          "Learn React fundamentals",
        ],
      },
    ],
  },

  // ==========================================
  // ARTIFICIAL INTELLIGENCE
  // ==========================================
  {
    key: "ai",
    title: "Artificial Intelligence",
    category: "AI",
    description: "Explore artificial intelligence concepts and applications.",
    topics: [
      {
        title: "AI Fundamentals",
        description: "Understand artificial intelligence.",
        subtasks: [
          "Learn what artificial intelligence is",
          "Understand types of AI",
          "Compare AI, ML and Deep Learning",
          "Explore real-world AI applications",
        ],
      },
      {
        title: "Mathematical Foundations",
        description: "Develop essential mathematical skills.",
        subtasks: [
          "Review linear algebra",
          "Learn probability",
          "Review statistics",
          "Understand basic optimization",
        ],
      },
      {
        title: "Search and Reasoning",
        description: "Explore classical AI methods.",
        subtasks: [
          "Understand state-space search",
          "Learn breadth-first search",
          "Learn depth-first search",
          "Understand heuristic search",
          "Learn basic knowledge representation",
        ],
      },
      {
        title: "Natural Language Processing",
        description: "Explore language-based AI.",
        subtasks: [
          "Understand tokenization",
          "Learn text preprocessing",
          "Explore embeddings",
          "Understand language models",
          "Explore transformer architecture",
        ],
      },
      {
        title: "Generative AI",
        description: "Learn modern generative AI concepts.",
        subtasks: [
          "Understand large language models",
          "Practice prompt design",
          "Learn structured outputs",
          "Understand retrieval-augmented generation",
          "Evaluate AI-generated responses",
        ],
      },
      {
        title: "Responsible AI and Projects",
        description: "Build and evaluate useful AI systems.",
        subtasks: [
          "Understand AI limitations",
          "Learn about bias and fairness",
          "Understand data privacy",
          "Build a simple AI application",
          "Evaluate and document your project",
        ],
      },
    ],
  },

  // ==========================================
  // MACHINE LEARNING
  // ==========================================
  {
    key: "ml",
    title: "Machine Learning",
    category: "Machine Learning",
    description:
      "Learn to prepare data, train models and evaluate predictions.",
    topics: [
      {
        title: "ML Foundations",
        description: "Understand machine learning concepts.",
        subtasks: [
          "Review Python fundamentals",
          "Learn NumPy",
          "Learn Pandas",
          "Learn Matplotlib",
          "Understand supervised and unsupervised learning",
        ],
      },
      {
        title: "Data Preprocessing",
        description: "Prepare reliable training data.",
        subtasks: [
          "Handle missing values",
          "Remove duplicate records",
          "Encode categorical features",
          "Learn feature scaling",
          "Split training and testing data",
        ],
      },
      {
        title: "Supervised Learning",
        description: "Train predictive models.",
        subtasks: [
          "Learn linear regression",
          "Learn logistic regression",
          "Learn decision trees",
          "Learn random forests",
          "Learn K-nearest neighbors",
        ],
      },
      {
        title: "Unsupervised Learning",
        description: "Discover patterns in data.",
        subtasks: [
          "Understand clustering",
          "Learn K-means",
          "Explore hierarchical clustering",
          "Learn dimensionality reduction",
          "Understand PCA",
        ],
      },
      {
        title: "Model Evaluation",
        description: "Measure model quality.",
        subtasks: [
          "Learn accuracy, precision and recall",
          "Understand confusion matrices",
          "Learn regression metrics",
          "Understand overfitting",
          "Practice cross-validation",
          "Learn hyperparameter tuning",
        ],
      },
      {
        title: "Machine Learning Projects",
        description: "Apply machine learning practically.",
        subtasks: [
          "Build a house-price prediction model",
          "Build a classification model",
          "Build a clustering project",
          "Evaluate model performance",
          "Document and publish your project",
        ],
      },
    ],
  },

  // ==========================================
  // DEEP LEARNING
  // ==========================================
  {
    key: "deep-learning",
    title: "Deep Learning",
    category: "Deep Learning",
    description: "Understand neural networks and modern deep learning.",
    topics: [
      {
        title: "Neural Network Foundations",
        description: "Understand artificial neural networks.",
        subtasks: [
          "Review machine learning fundamentals",
          "Understand artificial neurons",
          "Learn activation functions",
          "Understand network layers",
          "Learn forward propagation",
        ],
      },
      {
        title: "Training Neural Networks",
        description: "Learn how networks improve.",
        subtasks: [
          "Understand loss functions",
          "Learn gradient descent",
          "Understand backpropagation",
          "Learn optimization algorithms",
          "Understand regularization",
        ],
      },
      {
        title: "Deep Learning Frameworks",
        description: "Build models using practical tools.",
        subtasks: [
          "Choose PyTorch or TensorFlow",
          "Learn tensors",
          "Create a neural network",
          "Train a basic model",
          "Save and load models",
        ],
      },
      {
        title: "Computer Vision",
        description: "Work with image-based models.",
        subtasks: [
          "Understand image representations",
          "Learn convolutional neural networks",
          "Understand pooling layers",
          "Practice image augmentation",
          "Build an image classifier",
        ],
      },
      {
        title: "Sequence and Language Models",
        description: "Understand sequential information.",
        subtasks: [
          "Learn recurrent neural networks",
          "Understand LSTM networks",
          "Learn attention mechanisms",
          "Explore transformers",
        ],
      },
      {
        title: "Deep Learning Projects",
        description: "Apply neural networks.",
        subtasks: [
          "Build a handwritten-digit classifier",
          "Practice transfer learning",
          "Build a text classification model",
          "Evaluate model performance",
          "Document your experiments",
        ],
      },
    ],
  },

  // ==========================================
  // DATA STRUCTURES AND ALGORITHMS
  // ==========================================
  {
    key: "dsa",
    title: "Data Structures and Algorithms",
    category: "DSA",
    description: "Develop problem-solving and coding interview skills.",
    topics: [
      {
        title: "Complexity Analysis",
        description: "Understand algorithm efficiency.",
        subtasks: [
          "Learn time complexity",
          "Learn space complexity",
          "Understand Big O notation",
          "Analyze loops and nested loops",
        ],
      },
      {
        title: "Arrays and Strings",
        description: "Master fundamental collections.",
        subtasks: [
          "Practice array traversal",
          "Learn two-pointer techniques",
          "Learn sliding window",
          "Practice prefix sums",
          "Solve string problems",
        ],
      },
      {
        title: "Searching and Sorting",
        description: "Learn essential algorithms.",
        subtasks: [
          "Learn linear search",
          "Learn binary search",
          "Practice bubble and insertion sort",
          "Learn merge sort",
          "Learn quicksort",
        ],
      },
      {
        title: "Linked Lists",
        description: "Understand linked data structures.",
        subtasks: [
          "Learn singly linked lists",
          "Learn doubly linked lists",
          "Practice insertion and deletion",
          "Reverse a linked list",
          "Detect linked-list cycles",
        ],
      },
      {
        title: "Stacks, Queues and Hashing",
        description: "Learn common problem-solving structures.",
        subtasks: [
          "Implement a stack",
          "Implement a queue",
          "Learn hash maps",
          "Practice frequency counting",
          "Solve stack and queue problems",
        ],
      },
      {
        title: "Trees and Graphs",
        description: "Explore hierarchical and connected data.",
        subtasks: [
          "Learn binary trees",
          "Learn binary search trees",
          "Practice tree traversals",
          "Learn graph representations",
          "Practice BFS and DFS",
          "Learn shortest-path fundamentals",
        ],
      },
      {
        title: "Advanced Problem Solving",
        description: "Master advanced algorithmic techniques.",
        subtasks: [
          "Practice recursion",
          "Learn backtracking",
          "Learn greedy algorithms",
          "Understand dynamic programming",
          "Practice mixed coding problems",
        ],
      },
    ],
  },
];
