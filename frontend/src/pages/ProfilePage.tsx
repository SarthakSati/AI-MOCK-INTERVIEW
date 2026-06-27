import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

// List of predefined country codes with flags
const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+1', flag: '🇺🇸', name: 'United States/Canada' },
  { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
  { code: '+81', flag: '🇯🇵', name: 'Japan' },
  { code: '+65', flag: '🇸🇬', name: 'Singapore' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' }
];

// Predefined list of top Indian colleges
const COLLEGES = [
  // Dehradun / Uttarakhand
  "Graphic Era Deemed to be University, Dehradun",
  "Graphic Era Hill University, Dehradun",
  "Graphic Era Hill University, Bhimtal",
  "Graphic Era Hill University, Haldwani",
  "University of Petroleum and Energy Studies (UPES), Dehradun",
  "DIT University, Dehradun",
  "Uttaranchal University, Dehradun",
  "IMS Unison University, Dehradun",
  "Doon University, Dehradun",
  "Dev Bhoomi Uttarakhand University, Dehradun",
  "Tula's Institute, Dehradun",
  "Shivalik College of Engineering, Dehradun",
  "ICFAI University, Dehradun",
  "Indian Institute of Technology, Roorkee (IIT Roorkee)",
  "National Institute of Technology, Uttarakhand (NIT Uttarakhand)",
  "G. B. Pant University of Agriculture and Technology, Pantnagar",
  "Quantum University, Roorkee",
  "Roorkee Institute of Technology (RIT), Roorkee",
  "Hemvati Nandan Bahuguna Garhwal University (HNBGU), Srinagar",
  "Forest Research Institute (FRI), Dehradun",

  // IITs
  "Indian Institute of Technology, Bombay (IIT Bombay)",
  "Indian Institute of Technology, Delhi (IIT Delhi)",
  "Indian Institute of Technology, Madras (IIT Madras)",
  "Indian Institute of Technology, Kharagpur (IIT Kharagpur)",
  "Indian Institute of Technology, Kanpur (IIT Kanpur)",
  "Indian Institute of Technology, Guwahati (IIT Guwahati)",
  "Indian Institute of Technology, Hyderabad (IIT Hyderabad)",
  "Indian Institute of Technology, BHU (IIT BHU)",
  "Indian Institute of Technology, Gandhinagar (IIT Gandhinagar)",
  "Indian Institute of Technology, Ropar (IIT Ropar)",
  "Indian Institute of Technology, Patna (IIT Patna)",
  "Indian Institute of Technology, Bhubaneswar (IIT Bhubaneswar)",
  "Indian Institute of Technology, Indore (IIT Indore)",
  "Indian Institute of Technology, Jodhpur (IIT Jodhpur)",
  "Indian Institute of Technology, Mandi (IIT Mandi)",

  // NITs & BITS
  "Birla Institute of Technology and Science, Pilani (BITS Pilani)",
  "Birla Institute of Technology and Science, Goa (BITS Goa)",
  "Birla Institute of Technology and Science, Hyderabad (BITS Hyderabad)",
  "National Institute of Technology, Trichy (NIT Trichy)",
  "National Institute of Technology, Surathkal (NIT Surathkal)",
  "National Institute of Technology, Rourkela (NIT Rourkela)",
  "National Institute of Technology, Warangal (NIT Warangal)",
  "National Institute of Technology, Calicut (NIT Calicut)",
  "National Institute of Technology, Nagpur (VNIT Nagpur)",
  "National Institute of Technology, Kurukshetra (NIT Kurukshetra)",
  "National Institute of Technology, Silchar (NIT Silchar)",
  "National Institute of Technology, Durgapur (NIT Durgapur)",
  "National Institute of Technology, Jalandhar (NIT Jalandhar)",
  "National Institute of Technology, Allahabad (MNNIT Allahabad)",
  "National Institute of Technology, Jaipur (MNIT Jaipur)",
  "National Institute of Technology, Bhopal (MANIT Bhopal)",

  // IIITs & Premium GFTIs/State Colleges
  "Delhi Technological University (DTU)",
  "Netaji Subhas University of Technology (NSUT)",
  "Indira Gandhi Delhi Technical University for Women (IGDTUW)",
  "Punjab Engineering College (PEC), Chandigarh",
  "International Institute of Information Technology, Hyderabad (IIIT Hyderabad)",
  "International Institute of Information Technology, Bangalore (IIIT Bangalore)",
  "Indraprastha Institute of Information Technology, Delhi (IIIT Delhi)",
  "Indian Institute of Information Technology, Allahabad (IIIT Allahabad)",
  "Indian Institute of Information Technology, Gwalior (IIITM Gwalior)",
  "Indian Institute of Information Technology, Lucknow (IIIT Lucknow)",
  "Indian Institute of Information Technology, Pune (IIIT Pune)",
  "College of Engineering, Pune (COEP)",
  "Veermata Jijabai Technological Institute (VJTI), Mumbai",
  "Sardar Patel Institute of Technology (SPIT), Mumbai",
  "Institute of Chemical Technology (ICT), Mumbai",
  "Jadavpur University, Kolkata",
  "Harcourt Butler Technical University (HBTU), Kanpur",
  "Madan Mohan Malaviya University of Technology (MMMUT), Gorakhpur",

  // Top Private & Deemed Universities
  "Vellore Institute of Technology (VIT), Vellore",
  "Vellore Institute of Technology (VIT), Chennai",
  "Vellore Institute of Technology (VIT), Bhopal",
  "SRM Institute of Science and Technology, Chennai",
  "Manipal Institute of Technology (MIT), Manipal",
  "Manipal Institute of Technology (MIT), Bengaluru",
  "Thapar Institute of Engineering and Technology, Patiala",
  "PSG College of Technology, Coimbatore",
  "Amity University, Noida",
  "Amity University, Gurgaon",
  "Lovely Professional University (LPU), Punjab",
  "Kalinga Institute of Industrial Technology (KIIT), Bhubaneswar",
  "RV College of Engineering (RVCE), Bengaluru",
  "PES University, Bengaluru",
  "B.M.S. College of Engineering (BMSCE), Bengaluru",
  "Ramaiah Institute of Technology (MSRIT), Bengaluru",
  "Amrita Vishwa Vidyapeetham, Coimbatore",
  "Chandigarh University, Punjab",
  "Chitkara University, Punjab",
  "Birla Institute of Technology, Mesra (BIT Mesra)",
  "Nirma University, Ahmedabad",
  "Other"
];

// Predefined list of common academic branches
const BRANCHES = [
  "Computer Science & Engineering (CSE)",
  "Information Technology (IT)",
  "Electronics & Communication Engineering (ECE)",
  "Electrical & Electronics Engineering (EEE)",
  "Mechanical Engineering (ME)",
  "Civil Engineering (CE)",
  "Chemical Engineering",
  "Aerospace Engineering",
  "Biotechnology",
  "Metallurgy & Materials Engineering",
  "Instrumentation & Control Engineering",
  "Other"
];

// Predefined list of academic courses/degrees
const COURSES = [
  "B.Tech (Bachelor of Technology)",
  "B.E. (Bachelor of Engineering)",
  "M.Tech (Master of Technology)",
  "M.E. (Master of Engineering)",
  "BCA (Bachelor of Computer Applications)",
  "MCA (Master of Computer Applications)",
  "B.Sc (Bachelor of Science)",
  "M.Sc (Master of Science)",
  "B.B.A. (Bachelor of Business Administration)",
  "M.B.A. (Master of Business Administration)",
  "Other"
];

// Predefined list of job target roles
const TARGET_ROLES = [
  "Software Engineer",
  "Web Developer",
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "DevOps Engineer",
  "Mobile App Developer (iOS/Android)",
  "Data Analyst",
  "Data Scientist",
  "Machine Learning Engineer",
  "Cloud Architect",
  "Product Manager",
  "QA Engineer / SDET",
  "Cybersecurity Analyst",
  "UI/UX Designer",
  "Other"
];

// Predefined skills grouped by category
const PREDEFINED_SKILLS = {
  'Languages': ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go', 'Ruby', 'Rust', 'SQL'],
  'Frontend': ['React', 'HTML/CSS', 'Next.js', 'Vue.js', 'Angular', 'Tailwind CSS', 'Redux'],
  'Backend & APIs': ['Node.js', 'Express.js', 'Django', 'FastAPI', 'Spring Boot', 'GraphQL', 'REST APIs'],
  'Databases & Cloud': ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'AWS', 'Google Cloud', 'Docker', 'Kubernetes'],
  'Core CS & Tools': ['DSA', 'System Design', 'Git & GitHub', 'Linux/Unix', 'CI/CD']
};

const ALL_PREDEFINED = Object.values(PREDEFINED_SKILLS).flat();

const parsePhone = (rawPhone: string) => {
  if (!rawPhone) return { code: '+91', num: '' };
  // Find matching country code prefix
  for (const c of COUNTRY_CODES) {
    if (rawPhone.startsWith(c.code)) {
      const rest = rawPhone.slice(c.code.length).trim();
      return { code: c.code, num: rest };
    }
  }
  // Fallback if starts with + but not in list
  if (rawPhone.startsWith('+')) {
    const spaceIdx = rawPhone.indexOf(' ');
    if (spaceIdx > 0) {
      return { code: rawPhone.slice(0, spaceIdx), num: rawPhone.slice(spaceIdx + 1).trim() };
    }
  }
  return { code: '+91', num: rawPhone.trim() };
};

const ProfilePage: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const [name, setName] = useState('');
  
  // Custom form states
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  
  const [course, setCourse] = useState('');
  const [customCourse, setCustomCourse] = useState('');
  
  const [collegeSelect, setCollegeSelect] = useState('');
  const [customCollege, setCustomCollege] = useState('');
  
  const [branchSelect, setBranchSelect] = useState('');
  const [customBranch, setCustomBranch] = useState('');
  
  const [year, setYear] = useState<number>(4);
  
  const [targetRoleSelect, setTargetRoleSelect] = useState('');
  const [customTargetRole, setCustomTargetRole] = useState('');
  
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkillsList, setCustomSkillsList] = useState<string[]>([]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user) setName(user.name);
    if (profile) {
      // Parse Phone
      const parsedPhone = parsePhone(profile.phone || '');
      setCountryCode(parsedPhone.code);
      setPhoneNumber(parsedPhone.num);

      // Parse Course
      if (profile.course) {
        if (COURSES.includes(profile.course)) {
          setCourse(profile.course);
          setCustomCourse('');
        } else {
          setCourse('Other');
          setCustomCourse(profile.course);
        }
      } else {
        setCourse('');
        setCustomCourse('');
      }

      // Parse College
      if (profile.college) {
        const matchingCollege = COLLEGES.find(c => c.toLowerCase() === profile.college?.toLowerCase());
        if (matchingCollege && matchingCollege !== 'Other') {
          setCollegeSelect(matchingCollege);
          setCustomCollege('');
        } else {
          setCollegeSelect('Other');
          setCustomCollege(profile.college);
        }
      } else {
        setCollegeSelect('');
        setCustomCollege('');
      }

      // Parse Branch
      if (profile.branch) {
        const matchingBranch = BRANCHES.find(b => b.toLowerCase() === profile.branch?.toLowerCase());
        if (matchingBranch && matchingBranch !== 'Other') {
          setBranchSelect(matchingBranch);
          setCustomBranch('');
        } else {
          setBranchSelect('Other');
          setCustomBranch(profile.branch);
        }
      } else {
        setBranchSelect('');
        setCustomBranch('');
      }

      // Parse Target Role
      if (profile.targetRole) {
        const matchingRole = TARGET_ROLES.find(r => r.toLowerCase() === profile.targetRole?.toLowerCase());
        if (matchingRole && matchingRole !== 'Other') {
          setTargetRoleSelect(matchingRole);
          setCustomTargetRole('');
        } else {
          setTargetRoleSelect('Other');
          setCustomTargetRole(profile.targetRole);
        }
      } else {
        setTargetRoleSelect('');
        setCustomTargetRole('');
      }

      // Parse Skills
      const loadedSkills = profile.skills || [];
      setSkills(loadedSkills);
      
      const customOnes = loadedSkills.filter(s => !ALL_PREDEFINED.includes(s));
      setCustomSkillsList(customOnes);

      setYear(profile.year || 4);
    }
  }, [user, profile]);

  const handleToggleSkill = (skill: string) => {
    if (skills.includes(skill)) {
      setSkills(skills.filter(s => s !== skill));
    } else {
      setSkills([...skills, skill]);
    }
  };

  const handleAddCustomSkill = () => {
    const clean = customSkillInput.trim();
    if (clean) {
      if (!customSkillsList.includes(clean)) {
        setCustomSkillsList([...customSkillsList, clean]);
      }
      if (!skills.includes(clean)) {
        setSkills([...skills, clean]);
      }
      setCustomSkillInput('');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setErr('');

    // Combine form variables
    const finalPhone = phoneNumber.trim() ? `${countryCode} ${phoneNumber.trim()}` : '';
    const finalCollege = collegeSelect === 'Other' ? customCollege.trim() : collegeSelect;
    const finalBranch = branchSelect === 'Other' ? customBranch.trim() : branchSelect;
    const finalCourse = course === 'Other' ? customCourse.trim() : course;
    const finalTargetRole = targetRoleSelect === 'Other' ? customTargetRole.trim() : targetRoleSelect;

    const success = await updateProfile({
      name,
      phone: finalPhone,
      college: finalCollege,
      branch: finalBranch,
      course: finalCourse,
      year: Number(year),
      targetRole: finalTargetRole,
      skills
    });

    setLoading(false);
    if (success) {
      setMessage('Profile updated successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setMessage(''), 3000);
    } else {
      setErr('Failed to update profile details. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">👤 Edit Profile</h1>
        <p className="text-sm text-slate-400 mt-1">Configure your academic parameters, contact information, and tech skills.</p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 font-medium text-center">
          ✅ {message}
        </div>
      )}

      {err && (
        <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-medium text-center">
          ⚠️ {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT PROFILE CARD */}
        <div className="lg:col-span-1 p-6 glass-panel rounded-3xl flex flex-col items-center text-center justify-between h-fit">
          <div className="flex flex-col items-center">
            <div className="h-20 w-20 rounded-full bg-grad-primary flex items-center justify-center font-bold text-white text-2xl uppercase mb-4 shadow-lg shadow-indigo-500/10">
              {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <h2 className="text-xl font-bold">{name}</h2>
            <p className="text-xs text-slate-400 capitalize mt-1">{user?.role}</p>
          </div>

          <div className="w-full mt-8 pt-6 border-t border-slate-800">
            <div className="flex justify-between items-center text-xs mb-2">
              <span className="text-slate-400">Profile Completion:</span>
              <span className="font-semibold text-emerald-400">{profile?.profileCompletion || 0}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-grad-success"
                style={{ width: `${profile?.profileCompletion || 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* RIGHT EDIT FORM */}
        <div className="lg:col-span-2 p-8 glass-panel rounded-3xl">
          <form onSubmit={handleSave} className="space-y-6">
            
            {/* GENERAL CONTACT INFO */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-indigo-400 tracking-wider uppercase border-b border-slate-800 pb-2">Contact Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Contact Phone</label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm w-28 shrink-0 scrollbar-thin"
                    >
                      {COUNTRY_CODES.map(c => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9\s-]/g, ''))}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                      placeholder="9876543210"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ACADEMICS */}
            <div className="space-y-4 pt-2">
              <h2 className="text-sm font-bold text-indigo-400 tracking-wider uppercase border-b border-slate-800 pb-2">Academic Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Course / Degree</label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                    required
                  >
                    <option value="" disabled>Select Course</option>
                    {COURSES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {course === 'Other' && (
                    <input
                      type="text"
                      value={customCourse}
                      onChange={(e) => setCustomCourse(e.target.value)}
                      className="w-full px-4 py-2.5 mt-2 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                      placeholder="Enter custom course name"
                      required
                    />
                  )}
                </div>
                
                <div>
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Branch / Major</label>
                  <select
                    value={branchSelect}
                    onChange={(e) => setBranchSelect(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                    required
                  >
                    <option value="" disabled>Select Branch</option>
                    {BRANCHES.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  {branchSelect === 'Other' && (
                    <input
                      type="text"
                      value={customBranch}
                      onChange={(e) => setCustomBranch(e.target.value)}
                      className="w-full px-4 py-2.5 mt-2 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                      placeholder="Enter custom branch"
                      required
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">College Name</label>
                  <select
                    value={collegeSelect}
                    onChange={(e) => setCollegeSelect(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                    required
                  >
                    <option value="" disabled>Select College</option>
                    {COLLEGES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {collegeSelect === 'Other' && (
                    <input
                      type="text"
                      value={customCollege}
                      onChange={(e) => setCustomCollege(e.target.value)}
                      className="w-full px-4 py-2.5 mt-2 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                      placeholder="Enter custom college name"
                      required
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Year of Study</label>
                  <select
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </div>
              </div>
            </div>

            {/* PLACEMENT / FUTURE PREFERENCE */}
            <div className="space-y-4 pt-2">
              <h2 className="text-sm font-bold text-indigo-400 tracking-wider uppercase border-b border-slate-800 pb-2">Target Preferences</h2>
              <div>
                <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Target Job Role</label>
                <select
                  value={targetRoleSelect}
                  onChange={(e) => setTargetRoleSelect(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                  required
                >
                  <option value="" disabled>Select Target Job Role</option>
                  {TARGET_ROLES.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {targetRoleSelect === 'Other' && (
                  <input
                    type="text"
                    value={customTargetRole}
                    onChange={(e) => setCustomTargetRole(e.target.value)}
                    className="w-full px-4 py-2.5 mt-2 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
                    placeholder="Enter custom target role"
                    required
                  />
                )}
              </div>
            </div>

            {/* TECH SKILLS CONTAINER */}
            <div className="space-y-4 pt-2">
              <h2 className="text-sm font-bold text-indigo-400 tracking-wider uppercase border-b border-slate-800 pb-2">Tech Skills</h2>
              
              <div className="space-y-4">
                {Object.entries(PREDEFINED_SKILLS).map(([category, skillList]) => (
                  <div key={category} className="p-4 bg-slate-900/20 border border-slate-800/80 rounded-2xl">
                    <h3 className="text-xs font-bold text-indigo-400 mb-2.5 tracking-wider uppercase">{category}</h3>
                    <div className="flex flex-wrap gap-2">
                      {skillList.map(skill => (
                        <label
                          key={skill}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all duration-200 select-none border ${
                            skills.includes(skill)
                              ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-300 shadow-sm shadow-indigo-500/5'
                              : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900/20'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={skills.includes(skill)}
                            onChange={() => handleToggleSkill(skill)}
                            className="hidden"
                          />
                          <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-all duration-200 ${
                            skills.includes(skill)
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                              : 'border-slate-700 bg-slate-900'
                          }`}>
                            {skills.includes(skill) && (
                              <svg className="w-2.5 h-2.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </span>
                          {skill}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Custom Skills Section */}
                <div className="p-4 bg-slate-900/20 border border-slate-800/80 rounded-2xl">
                  <h3 className="text-xs font-bold text-indigo-400 mb-2.5 tracking-wider uppercase">Custom Skills</h3>
                  
                  {customSkillsList.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3.5">
                      {customSkillsList.map(skill => (
                        <label
                          key={skill}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all duration-200 select-none border ${
                            skills.includes(skill)
                              ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-300'
                              : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900/20'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={skills.includes(skill)}
                            onChange={() => handleToggleSkill(skill)}
                            className="hidden"
                          />
                          <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-all duration-200 ${
                            skills.includes(skill)
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                              : 'border-slate-700 bg-slate-900'
                          }`}>
                            {skills.includes(skill) && (
                              <svg className="w-2.5 h-2.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </span>
                          {skill}
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customSkillInput}
                      onChange={(e) => setCustomSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomSkill();
                        }
                      }}
                      className="flex-1 px-4 py-2 rounded-xl bg-slate-900/40 border border-slate-800 focus:outline-none focus:border-indigo-500/80 text-sm"
                      placeholder="Add a custom skill (e.g. Flutter, PyTorch)..."
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSkill}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold rounded-xl text-white transition-all shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* SAVE BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 hover:scale-[1.01] transition-all text-sm flex items-center justify-center mt-4"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
              ) : 'Save Profile Details'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
