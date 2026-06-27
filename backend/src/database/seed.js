const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Question = require('../models/Question');
const CompanyTrack = require('../models/CompanyTrack');
const CandidateProfile = require('../models/CandidateProfile');

const defaultQuestions = [
  // -------------------------------------------------------------
  // Software Engineer - Technical
  // -------------------------------------------------------------
  {
    text: 'Explain the difference between a process and a thread. How do they share memory?',
    roleId: 'software-engineer',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Conceptual',
    expectedAnswerPoints: ['Memory isolation', 'Shared address space', 'Context switching cost'],
    rubric: 'Expect the candidate to mention virtual memory layouts and threads sharing the heap.'
  },
  {
    text: 'What is a memory leak? How do you detect and fix memory leaks in production servers?',
    roleId: 'software-engineer',
    roundKey: 'technical',
    difficulty: 'hard',
    type: 'Problem Solving',
    expectedAnswerPoints: ['Garbage collection bounds', 'Heap profile analyzer', 'Weak references'],
    rubric: 'Check if they describe profiling memory heaps and systematic GC log review.'
  },
  {
    text: 'Explain the concept of microservices architecture. What are the key challenges in distributed systems like service discovery, data consistency (CAP theorem), and latency?',
    roleId: 'software-engineer',
    roundKey: 'technical',
    difficulty: 'hard',
    type: 'Conceptual',
    expectedAnswerPoints: ['Service registry', 'Eventual consistency', 'CAP theorem', 'Network latency'],
    rubric: 'Expect discussion of distributed transactions, event-driven architectures, and database sharding.'
  },
  {
    text: 'How do indexes work in relational databases (B-Trees)? What are the trade-offs between indexes, and when should you avoid using them?',
    roleId: 'software-engineer',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Problem Solving',
    expectedAnswerPoints: ['B-Tree traversal', 'Read acceleration', 'Write overhead', 'Index size'],
    rubric: 'Confirm they explain indexing speed trade-offs during INSERT/UPDATE operations.'
  },
  // Software Engineer - HR
  {
    text: 'Tell me about yourself. What are your key strengths and why should we hire you?',
    roleId: 'software-engineer',
    roundKey: 'hr',
    difficulty: 'easy',
    type: 'Behavioral',
    expectedAnswerPoints: ['Background summary', 'Relevant skill alignment', 'Career target interest'],
    rubric: 'Evaluate structure, tone, and brief background story.'
  },
  {
    text: 'Describe a challenging project conflict you experienced. How did you resolve it?',
    roleId: 'software-engineer',
    roundKey: 'hr',
    difficulty: 'medium',
    type: 'Behavioral',
    expectedAnswerPoints: ['STAR structure method', 'Active listening', 'Collaborative result outcome'],
    rubric: 'Ensure they detail the context, action, and clear outcome resolution.'
  },
  {
    text: 'Why do you want to work at our company specifically? How do our company values align with your long-term professional growth?',
    roleId: 'software-engineer',
    roundKey: 'hr',
    difficulty: 'easy',
    type: 'Behavioral',
    expectedAnswerPoints: ['Company values alignment', 'Industry product appreciation', 'Career growth path'],
    rubric: 'Check if candidate researched the company culture or product catalog.'
  },
  // Software Engineer - Aptitude
  {
    text: 'A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train in meters?',
    roleId: 'software-engineer',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['150 meters', 'Speed in m/s = 60 * 5/18', 'Length = Speed * Time'],
    rubric: 'Ensure correct calculation: 60 * (5/18) = 16.67 m/s; 16.67 * 9 = 150 meters.'
  },
  {
    text: 'A and B together can complete a work in 8 days. If A alone can complete the work in 12 days, how many days will B alone take to complete the work?',
    roleId: 'software-engineer',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['24 days', '1/A + 1/B = 1/8', '1/B = 1/8 - 1/12 = 1/24'],
    rubric: 'Verify correct time-and-work formula and math steps leading to 24 days.'
  },
  {
    text: 'In how many ways can the letters of the word "LEADER" be arranged?',
    roleId: 'software-engineer',
    roundKey: 'aptitude',
    difficulty: 'easy',
    type: 'Quantitative',
    expectedAnswerPoints: ['360 ways', '6 letters total', 'E is repeated 2 times', '6! / 2!'],
    rubric: 'Verify correct permutation accounting for duplicate letters: 720 / 2 = 360.'
  },

  // -------------------------------------------------------------
  // Web Developer - Technical
  // -------------------------------------------------------------
  {
    text: 'Explain the concept of event delegation in JavaScript. How does it improve rendering performance?',
    roleId: 'web-developer',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Conceptual',
    expectedAnswerPoints: ['Event bubbling propagation', 'Single parent listener', 'Dynamic node rendering'],
    rubric: 'Ensure they explain event bubbling and single event handler binding.'
  },
  {
    text: 'What is the Critical Rendering Path (CRP)? Describe the exact steps the browser takes to turn HTML, CSS, and JS into pixels on screen, and how you optimize each step.',
    roleId: 'web-developer',
    roundKey: 'technical',
    difficulty: 'hard',
    type: 'Conceptual',
    expectedAnswerPoints: ['DOM tree generation', 'CSSOM tree construction', 'Render tree', 'Layout & Paint'],
    rubric: 'Expect insights on minification, CSS blocking, async/defer scripts, and layout thrashing.'
  },
  {
    text: 'Explain CORS (Cross-Origin Resource Sharing). Why is it enforced by browsers, and how does a server safely authorize cross-origin requests?',
    roleId: 'web-developer',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Conceptual',
    expectedAnswerPoints: ['Same-origin security policy', 'Preflight OPTIONS request', 'Access-Control-Allow-Origin header'],
    rubric: 'Verify clear articulation of origin restrictions, preflight requests, and server configuration.'
  },
  {
    text: 'What is CSS Grid and Flexbox? Explain the difference in layout models (1D vs 2D) and their respective ideal use-cases.',
    roleId: 'web-developer',
    roundKey: 'technical',
    difficulty: 'easy',
    type: 'Conceptual',
    expectedAnswerPoints: ['Flexbox 1D linear layout', 'Grid 2D grid structure', 'Alignment properties'],
    rubric: 'Simple distinction of one-dimensional versus two-dimensional layout controls.'
  },
  // Web Developer - HR
  {
    text: 'Tell me about yourself. What are your key strengths as a web developer and why should we hire you?',
    roleId: 'web-developer',
    roundKey: 'hr',
    difficulty: 'easy',
    type: 'Behavioral',
    expectedAnswerPoints: ['Background summary', 'Relevant skill alignment', 'Career target interest'],
    rubric: 'Evaluate structure, tone, and brief background story.'
  },
  {
    text: 'Describe a scenario where you had to work with a designer or product manager. How did you resolve differences in design implementation or product requirements?',
    roleId: 'web-developer',
    roundKey: 'hr',
    difficulty: 'medium',
    type: 'Behavioral',
    expectedAnswerPoints: ['Collaboration alignment', 'Active compromise listening', 'Productive frontend output'],
    rubric: 'Ensure they highlight communication strategies and customer empathy.'
  },
  {
    text: 'Where do you see yourself in five years? How does this web developer role fit into your career objectives?',
    roleId: 'web-developer',
    roundKey: 'hr',
    difficulty: 'easy',
    type: 'Behavioral',
    expectedAnswerPoints: ['Career trajectory growth', 'Full-stack engineering path', 'Mentorship and leadership'],
    rubric: 'Evaluate realistic technical growth and loyalty targets.'
  },
  // Web Developer - Aptitude
  {
    text: 'If a developer writes 15 lines of code per hour and a tester tests 10 lines of code per hour, how many hours will they take together to write and test 150 lines of code if they work sequentially on each line?',
    roleId: 'web-developer',
    roundKey: 'aptitude',
    difficulty: 'easy',
    type: 'Quantitative',
    expectedAnswerPoints: ['25 hours total', '150/15 = 10 hours for writing', '150/10 = 15 hours for testing'],
    rubric: 'Check logic steps adding coding time and testing time sequentially: 10 + 15 = 25 hours.'
  },
  {
    text: 'A website receives 1200 visitors per day. If traffic increases by 15% every month, what will be the daily traffic after 2 months (compounded monthly)?',
    roleId: 'web-developer',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['1587 visitors', '1200 * 1.15 = 1380', '1380 * 1.15 = 1587'],
    rubric: 'Ensure compound percentage calculation is accurate: 1200 * (1.15)^2 = 1587.'
  },
  {
    text: 'Out of 5 frontend developers and 4 backend developers, a project team of 3 is to be formed. What is the probability that the team consists of exactly 2 frontend developers and 1 backend developer?',
    roleId: 'web-developer',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['10/21 or approx 47.6%', 'Total ways to select 3 from 9 = 9C3 = 84', 'Ways to select 2 FE & 1 BE = 5C2 * 4C1 = 10 * 4 = 40', '40/84 = 10/21'],
    rubric: 'Verify combinations math: 9C3 = 84, 5C2 = 10, 4C1 = 4. Probability = 40/84 = 10/21.'
  },

  // -------------------------------------------------------------
  // Data Analyst - Technical
  // -------------------------------------------------------------
  {
    text: 'Explain the difference between INNER JOIN, LEFT JOIN, and outer joins in SQL database structures.',
    roleId: 'data-analyst',
    roundKey: 'technical',
    difficulty: 'easy',
    type: 'Conceptual',
    expectedAnswerPoints: ['Intersection rows', 'Null values padding', 'Outer data joins'],
    rubric: 'Simple explanation of table merging and row selection.'
  },
  {
    text: 'What is data normalization? Explain 1NF, 2NF, and 3NF, and describe a situation where denormalization is preferred for analytical performance.',
    roleId: 'data-analyst',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Conceptual',
    expectedAnswerPoints: ['Atomic values (1NF)', 'Full functional dependency (2NF)', 'No transitive dependency (3NF)', 'Read analytical performance'],
    rubric: 'Verify comprehension of database design norms versus denormalization for faster reporting queries.'
  },
  {
    text: 'What is A/B testing? Explain the concepts of null hypothesis, p-value, and statistical power, and how they guide business decisions.',
    roleId: 'data-analyst',
    roundKey: 'technical',
    difficulty: 'hard',
    type: 'Problem Solving',
    expectedAnswerPoints: ['Null hypothesis baseline', 'P-value threshold', 'Type I and Type II errors', 'Statistical power'],
    rubric: 'Check for rigorous mathematical explanation of statistical significance and significance testing.'
  },
  {
    text: 'Describe the difference between supervised and unsupervised learning, and name two standard algorithms for each type.',
    roleId: 'data-analyst',
    roundKey: 'technical',
    difficulty: 'medium',
    type: 'Conceptual',
    expectedAnswerPoints: ['Labeled training data', 'Unlabeled discovery patterns', 'Regression/Classification', 'Clustering/PCA'],
    rubric: 'Verify definitions and examples: e.g. Linear Regression, Random Forest vs K-Means, PCA.'
  },
  // Data Analyst - HR
  {
    text: 'Tell me about yourself. What are your key strengths as a data analyst and why should we hire you?',
    roleId: 'data-analyst',
    roundKey: 'hr',
    difficulty: 'easy',
    type: 'Behavioral',
    expectedAnswerPoints: ['Background summary', 'Relevant skill alignment', 'Career target interest'],
    rubric: 'Evaluate structure, tone, and brief background story.'
  },
  {
    text: 'Explain a time when you had to present complex technical data findings to non-technical stakeholders. How did you structure your presentation to ensure they understood?',
    roleId: 'data-analyst',
    roundKey: 'hr',
    difficulty: 'medium',
    type: 'Behavioral',
    expectedAnswerPoints: ['Simplifying statistics terminology', 'Interactive charts visuals', 'Focusing on business ROI outcomes'],
    rubric: 'Assess clarity, structural slide presentation ideas, and focus on actionable takeaways.'
  },
  {
    text: 'How do you handle pressure and tight deadlines, especially when data quality is questionable or pipelines fail close to a deadline?',
    roleId: 'data-analyst',
    roundKey: 'hr',
    difficulty: 'medium',
    type: 'Behavioral',
    expectedAnswerPoints: ['Prioritization matrix', 'Sanity checking metrics', 'Stakeholder transparent alerts'],
    rubric: 'Evaluate analytical problem-solving during crisis and integrity values.'
  },
  // Data Analyst - Aptitude
  {
    text: 'The average weight of 8 persons increases by 2.5 kg when a new person comes in place of one of them weighing 65 kg. What is the weight of the new person?',
    roleId: 'data-analyst',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['85 kg', 'Total weight increase = 8 * 2.5 = 20 kg', 'Weight of new person = 65 + 20'],
    rubric: 'Verify correct derivation: Total weight added = 20 kg, therefore weight = 65 + 20 = 85 kg.'
  },
  {
    text: 'A bag contains 2 red, 3 green and 2 blue balls. Two balls are drawn at random. What is the probability that none of the balls drawn is blue?',
    roleId: 'data-analyst',
    roundKey: 'aptitude',
    difficulty: 'medium',
    type: 'Quantitative',
    expectedAnswerPoints: ['10/21', 'Total balls = 7', 'Non-blue balls = 5', 'Ways to draw 2 non-blue = 5C2 = 10', 'Total ways to draw 2 = 7C2 = 21'],
    rubric: 'Verify probability formula and calculation results in 10/21 (approx 0.476).'
  },
  {
    text: 'What is the median of the following dataset: 12, 15, 22, 8, 19, 31, 14, 25?',
    roleId: 'data-analyst',
    roundKey: 'aptitude',
    difficulty: 'easy',
    type: 'Quantitative',
    expectedAnswerPoints: ['17', 'Sort the dataset: 8, 12, 14, 15, 19, 22, 25, 31', 'Find middle elements: 15 and 19', 'Average: (15+19)/2 = 17'],
    rubric: 'Verify sorting and mid-point calculation of even-sized dataset: (15+19)/2 = 17.'
  }
];

const defaultCompanies = [
  {
    name: 'Amazon',
    icon: '📦',
    description: 'Focuses heavily on Leadership Principles and scale DSA problems.',
    difficultyPattern: 'Hard',
    rounds: [
      { roundKey: 'technical', name: 'Technical Round', numQuestions: 3, description: 'Algorithms & scaling' },
      { roundKey: 'hr', name: 'Leadership & HR Round', numQuestions: 2, description: 'Amazon Leadership principles' }
    ],
    commonTopics: ['Scale Systems', 'DSA Graphs', 'Leadership']
  },
  {
    name: 'TCS',
    icon: '🏢',
    description: 'Focuses on structural technical coding and core academic fundamentals.',
    difficultyPattern: 'Medium',
    rounds: [
      { roundKey: 'technical', name: 'Tech Core Round', numQuestions: 3, description: 'Fundamentals & basic coding' },
      { roundKey: 'hr', name: 'General HR Round', numQuestions: 2, description: 'Clarity and communication' }
    ],
    commonTopics: ['OOP', 'SQL joins', 'SDLC models']
  }
];

const seedDataDirect = async () => {
  // Clear existing data
  await User.deleteMany();
  await Question.deleteMany();
  await CompanyTrack.deleteMany();
  await CandidateProfile.deleteMany();
  console.log('🧹 Cleaned database collections.');

  // Seed default users
  const adminUser = await User.create({
    name: 'System Root Admin',
    email: 'admin@example.com',
    password: 'SecureAdmin123!',
    role: 'admin',
    isVerified: true
  });
  console.log('👤 Seeded Admin: admin@example.com / SecureAdmin123!');

  const recruiterUser = await User.create({
    name: 'Expert Recruiter Hr',
    email: 'recruiter@example.com',
    password: 'SecureHr123!',
    role: 'recruiter',
    isVerified: true
  });
  console.log('👤 Seeded Recruiter: recruiter@example.com / SecureHr123!');

  const officerUser = await User.create({
    name: 'Campus Placement Officer',
    email: 'officer@example.com',
    password: 'SecureOfficer123!',
    role: 'placement-officer',
    isVerified: true
  });
  console.log('👤 Seeded Placement Officer: officer@example.com / SecureOfficer123!');

  const candidateUser = await User.create({
    name: 'Standard Candidate User',
    email: 'candidate@example.com',
    password: 'SecureCandidate123!',
    role: 'candidate',
    isVerified: true
  });
  await CandidateProfile.create({
    user: candidateUser._id,
    phone: '+1 234 567 890',
    college: 'SDE Tech Academy',
    branch: 'Computer Science',
    year: 4,
    skills: ['JavaScript', 'HTML', 'CSS'],
    profileCompletion: 80
  });
  console.log('👤 Seeded Candidate: candidate@example.com / SecureCandidate123!');

  // Seed questions
  await Question.insertMany(defaultQuestions);
  console.log(`❓ Seeded ${defaultQuestions.length} default interview questions.`);

  // Seed companies
  await CompanyTrack.insertMany(defaultCompanies);
  console.log(`🏢 Seeded ${defaultCompanies.length} default corporate company tracks.`);
};

const seedData = async () => {
  const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_interview_db';
  try {
    mongoose.set('autoIndex', false);
    await mongoose.connect(dbUri, { autoSelectFamily: false });
    console.log('📡 Connected to DB for seeding.');

    await seedDataDirect();

    console.log('✅ Seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  seedData();
} else {
  module.exports = {
    seedDataDirect,
    defaultQuestions,
    defaultCompanies
  };
}
