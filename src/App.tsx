import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChevronDown, ChevronUp, Users, BookOpen, TrendingUp, ClipboardList, Search, CheckCircle, AlertTriangle, Lightbulb, RefreshCw } from 'lucide-react';

// --- DATA CONFIGURATION ---
const programConfig = {
    'kindergarten': { name: 'Kindergarten', levels: 6, scheduleTypes: ['Type 5'], duration: 13, color: 'amber', icon: '🧸' },
    'young-learners': { name: 'Young Learners', levels: 16, scheduleTypes: ['Type 1', 'Type 2'], duration: 13, color: 'green', icon: '🌱' },
    'teenagers': { name: 'Teenagers', levels: 15, scheduleTypes: ['Type 1'], duration: 13, color: 'purple', icon: '🎓' },
    'adults': { name: 'Adults', levels: 5, scheduleTypes: ['Type 3'], duration: 13, color: 'red', icon: '💼' },
    'eap': { name: 'English for Academic Purposes', levels: 4, scheduleTypes: ['Type 4'], duration: 16, color: 'cyan', icon: '📚' }
};

const scheduleTypesConfig = {
    'Type 1': { name: 'Balanced Approach', requirements: { vietnamese: 1, expat: 1 } },
    'Type 2': { name: 'Expat Immersion', requirements: { vietnamese: 0, expat: 1 } },
    'Type 3': { name: 'Vietnamese-Led with Expat Speaker', requirements: { vietnamese: 1, expat: 1 } },
    'Type 4': { name: 'Academic Skills Focus', requirements: { vietnamese: 1, expat: 1 } },
    'Type 5': { name: 'Full Expat Immersion', requirements: { vietnamese: 0, expat: 2 } },
};

const SHIFTS = { 'A1': '7:00-10:30', 'A2': '10:30-12:30', 'B1': '12:30-15:10', 'B2': '15:00-17:10', 'C': '17:00-19:10', 'D': '19:00-21:30' };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_COMBINATIONS = ['Mon-Wed', 'Tue-Thu', 'Fri-Sat Evening', 'Sat-Sun Daytime'];

const addWeeks = (date, weeks) => {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + weeks * 7);
    return newDate;
};

// --- MOCK DATA GENERATION ---
const generateInitialTeachers = () => {
    const teachers = [];
    const namesVN = ['Nguyen Van A', 'Tran Thi B', 'Le Van C', 'Pham Thi D', 'Hoang Van E', 'Vu Thi F', 'Dang Van G', 'Bui Thi H', 'Do Van I', 'Ngo Thi K'];
    const namesEX = ['John Smith', 'Emily Jones', 'Michael Williams', 'Jessica Brown', 'David Miller', 'Sarah Davis', 'Chris Garcia', 'Laura Rodriguez', 'Daniel Martinez', 'Linda Hernandez'];
    const programs = Object.keys(programConfig);

    for (let i = 0; i < 10; i++) {
        teachers.push({ id: `VN${i}`, name: namesVN[i], nationality: 'Vietnamese', teachablePrograms: [programs[1], programs[2], programs[3], programs[4]], availability: {} });
        teachers.push({ id: `EX${i}`, name: namesEX[i], nationality: 'Expat', teachablePrograms: [programs[0], programs[1], programs[2], programs[3], programs[4]], availability: {} });
    }

    teachers.forEach(teacher => {
        DAYS.forEach(day => {
            teacher.availability[day] = {};
            const isWeekend = day === 'Saturday' || day === 'Sunday';
            Object.keys(SHIFTS).forEach(shift => {
                teacher.availability[day][shift] = isWeekend ? Math.random() > 0.4 : (['C', 'D'].includes(shift) ? Math.random() > 0.3 : false);
            });
        });
    });
    return teachers;
};

const generateInitialClasses = (teachers) => {
    const classes = [];
    for (let i = 0; i < 30; i++) {
        const programId = Object.keys(programConfig)[Math.floor(Math.random() * 5)];
        const program = programConfig[programId];
        const level = Math.floor(Math.random() * program.levels) + 1;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - Math.floor(Math.random() * 60));
        const dayCombination = DAY_COMBINATIONS[Math.floor(Math.random() * DAY_COMBINATIONS.length)];
        let shift = dayCombination.includes('Daytime') ? Object.keys(SHIFTS)[Math.floor(Math.random() * 4)] : (Math.random() > 0.5 ? 'C' : 'D');
        const scheduleType = program.scheduleTypes[Math.floor(Math.random() * program.scheduleTypes.length)];
        const reqs = scheduleTypesConfig[scheduleType].requirements;
        const findTeacher = (nat) => teachers.filter(t => t.nationality === nat && t.teachablePrograms.includes(programId)).sort(() => 0.5 - Math.random())[0]?.id;
        
        classes.push({
            id: `CLS${i}`, programId, level, startDate: startDate.toISOString(), endDate: addWeeks(startDate, program.duration).toISOString(),
            schedule: { dayCombination, shift }, scheduleType,
            assignedTeachers: {
                vietnamese: Array.from({ length: reqs.vietnamese }, () => findTeacher('Vietnamese')).filter(Boolean),
                expat: Array.from({ length: reqs.expat }, () => findTeacher('Expat')).filter(Boolean),
            }
        });
    }
    return classes;
};

// --- Helper for Progression ---
const getNextClassInfo = (endingClass) => {
    const { programId, level } = endingClass;
    switch (programId) {
        case 'kindergarten': return { programId: 'young-learners', level: 1 };
        case 'young-learners': return { programId: 'teenagers', level: 1 };
        case 'teenagers': return level >= 12 ? { programId: 'eap', level: 1 } : { programId: 'adults', level: 1 };
        case 'adults': return { programId: 'eap', level: 1 };
        default: return null;
    }
};

// --- UI COMPONENTS ---
const TooltipWrapper = ({ children, text }) => {
    const [show, setShow] = useState(false);
    return (
        <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
            {children}
            {show && <div className="absolute bottom-full mb-2 w-max max-w-xs bg-gray-800 text-white text-xs rounded py-1 px-2 z-10">{text}</div>}
        </div>
    );
};

const ClassPlanningTab = ({ teachers, classes, setClasses, planData, setPlanData, getViabilityForSlot }) => {
    const [form, setForm] = useState(planData || { programId: 'young-learners', level: 1, startDate: new Date().toISOString().split('T')[0] });
    const [viability, setViability] = useState(null);
    const [reanalysisSelection, setReanalysisSelection] = useState({});
    const [reanalysisResults, setReanalysisResults] = useState(null);

    const groupedClassesForReanalysis = useMemo(() => {
        const groups = {};
        classes.forEach(c => {
            const { dayCombination, shift } = c.schedule;
            const { programId } = c;
            if (!groups[dayCombination]) groups[dayCombination] = {};
            if (!groups[dayCombination][shift]) groups[dayCombination][shift] = {};
            if (!groups[dayCombination][shift][programId]) groups[dayCombination][shift][programId] = [];
            groups[dayCombination][shift][programId].push(c);
        });
        for (const dayCombo in groups) {
            for (const shift in groups[dayCombo]) {
                for (const progId in groups[dayCombo][shift]) {
                    groups[dayCombo][shift][progId].sort((a, b) => a.level - b.level);
                }
            }
        }
        return groups;
    }, [classes]);

    useEffect(() => {
        setForm(planData || { programId: 'young-learners', level: 1, startDate: new Date().toISOString().split('T')[0] });
    }, [planData]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setViability(null);
    };

    const checkViability = useCallback(() => {
        const results = [];
        const program = programConfig[form.programId];
        program.scheduleTypes.forEach(scheduleType => {
            DAY_COMBINATIONS.forEach(dayCombination => {
                const applicableShifts = dayCombination.includes('Daytime') ? ['A1', 'A2', 'B1', 'B2'] : ['C', 'D'];
                applicableShifts.forEach(shift => {
                    const { score, available } = getViabilityForSlot(form.programId, form.startDate, scheduleType, dayCombination, shift);
                    results.push({ scheduleType, dayCombination, shift, score, available });
                });
            });
        });
        results.sort((a, b) => b.score - a.score);
        setViability(results);
    }, [form, getViabilityForSlot]);
    
    const handleReanalyze = () => {
        const results = {};
        Object.keys(reanalysisSelection).filter(id => reanalysisSelection[id]).forEach(classId => {
            const classToReanalyze = classes.find(c => c.id === classId);
            if(!classToReanalyze) return;
            const { programId, startDate, scheduleType, schedule } = classToReanalyze;
            const originalViability = getViabilityForSlot(programId, startDate, scheduleType, schedule.dayCombination, schedule.shift);
            if (originalViability.score >= 100) {
                results[classId] = { status: 'OK', suggestions: [] };
            } else {
                const suggestions = [];
                for(let weekOffset = -2; weekOffset <= 2; weekOffset++) {
                    if(weekOffset === 0) continue;
                    const newStartDate = new Date(startDate);
                    newStartDate.setDate(newStartDate.getDate() + weekOffset * 7);
                    if(getViabilityForSlot(programId, newStartDate.toISOString(), scheduleType, schedule.dayCombination, schedule.shift).score >= 100) {
                        suggestions.push({ type: 'Move Week', details: `Move to week of ${newStartDate.toLocaleDateString()}` });
                    }
                }
                const applicableShifts = schedule.dayCombination.includes('Daytime') ? ['A1', 'A2', 'B1', 'B2'] : ['C', 'D'];
                applicableShifts.forEach(altShift => {
                    if(altShift !== schedule.shift && getViabilityForSlot(programId, startDate, scheduleType, schedule.dayCombination, altShift).score >= 100) {
                        suggestions.push({ type: 'Change Shift', details: `Change to Shift ${altShift}` });
                    }
                });
                results[classId] = { status: 'Conflict', suggestions };
            }
        });
        setReanalysisResults(results);
    };

    const handleScheduleClass = (option) => {
        const newClass = {
            id: `CLS${classes.length + 1}-${Date.now()}`,
            programId: form.programId, level: form.level, startDate: new Date(form.startDate).toISOString(),
            endDate: addWeeks(new Date(form.startDate), programConfig[form.programId].duration).toISOString(),
            schedule: { dayCombination: option.dayCombination, shift: option.shift },
            scheduleType: option.scheduleType,
            assignedTeachers: {
                vietnamese: option.available.vietnamese.slice(0, scheduleTypesConfig[option.scheduleType].requirements.vietnamese).map(t => t.id),
                expat: option.available.expat.slice(0, scheduleTypesConfig[option.scheduleType].requirements.expat).map(t => t.id),
            }
        };
        setClasses(prev => [...prev, newClass]);
        setPlanData(null);
        setViability(null);
    };

    const getScoreColor = (score) => score >= 70 ? 'green' : (score >= 40 ? 'yellow' : 'red');

    return (
        <div className="p-6 bg-gray-50 rounded-lg shadow-lg animate-fade-in divide-y divide-gray-200">
            <div className="pb-6">
                <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2"><ClipboardList /> Class Planning</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 p-4 border rounded-lg bg-white">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Program</label>
                        <select name="programId" value={form.programId} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                            {Object.entries(programConfig).map(([id, prog]) => <option key={id} value={id}>{prog.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Level</label>
                        <select name="level" value={form.level} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                            {Array.from({ length: programConfig[form.programId]?.levels || 1 }, (_, i) => i + 1).map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Start Date</label>
                        <input type="date" name="startDate" value={form.startDate} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                    </div>
                </div>
                <div className="text-center">
                    <button onClick={checkViability} className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 font-semibold shadow-md transition-transform transform hover:scale-105">
                        <Search className="inline-block mr-2" size={16}/>Find Best Schedule
                    </button>
                </div>
                {viability && (
                    <div className="mt-6">
                        <h3 className="text-xl font-semibold text-gray-700 mb-3">Viability Results</h3>
                        <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2">
                            {viability.filter(v => v.score > 0).length > 0 ? viability.filter(v => v.score > 0).map((v, i) => {
                                const color = getScoreColor(v.score);
                                const reqs = scheduleTypesConfig[v.scheduleType].requirements;
                                return (
                                    <div key={i} className={`p-4 border-l-4 border-${color}-500 bg-white rounded-r-lg shadow-sm flex items-center justify-between`}>
                                        <div>
                                            <p className="font-bold text-gray-800">{scheduleTypesConfig[v.scheduleType].name} - {v.dayCombination} / {v.shift}</p>
                                            <p className="text-sm text-gray-500">Available: <span className="font-semibold text-teal-600">{v.available.vietnamese.length} VN</span> / <span className="font-semibold text-sky-600">{v.available.expat.length} EX</span> (Req: {reqs.vietnamese} VN / {reqs.expat} EX)</p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className={`w-24 text-center py-1 rounded-full bg-${color}-100 text-${color}-800 font-bold text-sm`}>{Math.round(v.score)}% Viable</div>
                                            <button disabled={v.score < 100} onClick={() => handleScheduleClass(v)} className="bg-green-600 text-white px-4 py-1.5 rounded-md text-sm font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-700">Schedule</button>
                                        </div>
                                    </div>
                                );
                            }) : <p className="text-gray-500 text-center py-4">No available slots found.</p>}
                        </div>
                    </div>
                )}
            </div>
            
            <div className="pt-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2"><RefreshCw /> Re-analyze Planned Classes</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Select classes to check:</h3>
                        <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-2 bg-white p-2 rounded-md border">
                            {DAY_COMBINATIONS.map(dayCombo => groupedClassesForReanalysis[dayCombo] && (
                                <div key={dayCombo} className="pt-2">
                                    <h4 className="font-bold text-gray-800 text-sm bg-gray-100 p-1 rounded sticky top-0">{dayCombo}</h4>
                                    {Object.keys(SHIFTS).map(shift => groupedClassesForReanalysis[dayCombo][shift] && (
                                        <div key={shift} className="pl-3 pt-2">
                                            <h5 className="font-semibold text-gray-600 text-xs uppercase">Shift {shift}</h5>
                                            {Object.keys(groupedClassesForReanalysis[dayCombo][shift]).sort().map(progId => (
                                                <div key={progId} className="pl-3 border-l-2 ml-1 pb-1">
                                                    {groupedClassesForReanalysis[dayCombo][shift][progId].map(c => (
                                                        <div key={c.id} className="flex items-center mt-1">
                                                            <input id={`recheck-${c.id}`} type="checkbox" checked={!!reanalysisSelection[c.id]} onChange={() => setReanalysisSelection(p => ({...p, [c.id]: !p[c.id]}))} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                                                            <label htmlFor={`recheck-${c.id}`} className="ml-3 text-sm text-gray-700"><span className={`font-bold text-${programConfig[c.programId].color}-600`}>{programConfig[c.programId].name} L{c.level}</span></label>
                                                        </div>
                                                    ))}
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                        <button onClick={handleReanalyze} disabled={Object.values(reanalysisSelection).every(v => !v)} className="mt-4 bg-yellow-500 text-white px-6 py-2 rounded-md hover:bg-yellow-600 font-semibold shadow-md disabled:bg-gray-300">Re-analyze</button>
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Suggestions:</h3>
                        <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-2">
                            {reanalysisResults ? Object.entries(reanalysisResults).map(([classId, result]) => {
                                const c = classes.find(cls => cls.id === classId);
                                return (
                                    <div key={classId} className={`p-3 rounded-lg border-l-4 ${result.status === 'OK' ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
                                        <p className="font-bold">{programConfig[c.programId].name} L{c.level}</p>
                                        {result.status === 'OK' ? <p className="text-sm text-green-700 flex items-center gap-1"><CheckCircle size={14}/> Still viable.</p> : (
                                            <div>
                                                <p className="text-sm text-red-700 flex items-center gap-1"><AlertTriangle size={14}/> Conflict detected!</p>
                                                {result.suggestions.length > 0 ? <ul className="list-disc list-inside text-xs mt-1">{result.suggestions.map((s, i) => <li key={i}>{s.details}</li>)}</ul> : <p className="text-xs mt-1">No simple adjustments found.</p>}
                                            </div>
                                        )}
                                    </div>
                                )
                            }) : <p className="text-gray-500 text-sm">Select classes and click "Re-analyze" to see suggestions.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const QuickPlansTab = ({ classes, getViabilityForSlot, setClasses }) => {
    const [selectedProgram, setSelectedProgram] = useState(null);
    const [monthOffset, setMonthOffset] = useState(0);
    const [scheduledMessage, setScheduledMessage] = useState('');

    const suggestions = useMemo(() => {
        if (!selectedProgram) return [];
        const { programId } = selectedProgram;
        const program = programConfig[programId];
        const targetDate = new Date();
        targetDate.setMonth(targetDate.getMonth() + monthOffset, 1);
        const daysInMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
        const allPossibleOpenings = [];
        for (let day = 1; day <= daysInMonth; day++) {
            const startDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), day);
            program.scheduleTypes.forEach(scheduleType => {
                const requirements = scheduleTypesConfig[scheduleType].requirements;
                DAY_COMBINATIONS.forEach(dayCombination => {
                    const applicableShifts = dayCombination.includes('Daytime') ? ['A1', 'A2', 'B1', 'B2'] : ['C', 'D'];
                    applicableShifts.forEach(shift => {
                        const { score, available } = getViabilityForSlot(programId, startDate.toISOString(), scheduleType, dayCombination, shift);
                        if(score >= 100) {
                            const vietnameseSurplus = available.vietnamese.length - requirements.vietnamese;
                            const expatSurplus = available.expat.length - requirements.expat;
                            allPossibleOpenings.push({ programId, level: selectedProgram.level, startDate, scheduleType, dayCombination, shift, available, surplus: vietnameseSurplus + expatSurplus, vietnameseSurplus, expatSurplus });
                        }
                    });
                });
            });
        }
        allPossibleOpenings.sort((a, b) => b.surplus - a.surplus || a.startDate - b.startDate);
        return allPossibleOpenings;
    }, [selectedProgram, monthOffset, getViabilityForSlot]);

    const handleSelectLevel = (programId, level) => {
        setSelectedProgram({ programId, level });
        setMonthOffset(0);
        setScheduledMessage('');
    };

    const handleSchedule = (suggestion) => {
        const { programId, level, startDate, scheduleType, dayCombination, shift, available } = suggestion;
        const newClass = {
            id: `CLS${classes.length + 1}-${Date.now()}`, programId, level, startDate: startDate.toISOString(),
            endDate: addWeeks(startDate, programConfig[programId].duration).toISOString(),
            schedule: { dayCombination, shift }, scheduleType,
            assignedTeachers: {
                vietnamese: available.vietnamese.slice(0, scheduleTypesConfig[scheduleType].requirements.vietnamese).map(t => t.id),
                expat: available.expat.slice(0, scheduleTypesConfig[scheduleType].requirements.expat).map(t => t.id),
            }
        };
        setClasses(prev => [...prev, newClass]);
        setScheduledMessage(`${programConfig[programId].name} L${level} scheduled for ${startDate.toLocaleDateString()}!`);
        setSelectedProgram(p => ({...p})); 
    };
    
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + monthOffset);
    const monthName = targetDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    return (
        <div className="p-6 bg-gray-50 rounded-lg shadow-lg animate-fade-in">
             <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2"><BookOpen/> Quick Plans</h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h3 className="font-semibold text-lg mb-2">1. Select a Class to Open</h3>
                    <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-2">
                        {Object.entries(programConfig).map(([id, program]) => (
                            <div key={id} className="border rounded-lg bg-white overflow-hidden shadow-sm">
                               <p className={`w-full text-left p-3 font-bold text-lg bg-${program.color}-100 text-${program.color}-800`}>{program.icon} {program.name}</p>
                                 <div className="p-3">
                                     <div className="flex flex-wrap gap-2">
                                         {Array.from({length: program.levels}, (_, i) => i+1).map(level => (
                                             <button key={level} onClick={() => handleSelectLevel(id, level)} className={`px-3 py-1 text-sm rounded-md transition-colors ${selectedProgram?.programId === id && selectedProgram?.level === level ? `bg-indigo-600 text-white` : `bg-gray-200 hover:bg-gray-300`}`}>L{level}</button>
                                         ))}
                                     </div>
                                 </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="font-semibold text-lg mb-2">2. Choose Opening Month</h3>
                     {selectedProgram ? (
                        <div>
                             <div className="flex items-center justify-center gap-4 mb-4">
                                <button onClick={() => setMonthOffset(monthOffset - 1)} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">&lt;</button>
                                <span className="text-xl font-semibold w-48 text-center">{monthName}</span>
                                <button onClick={() => setMonthOffset(monthOffset + 1)} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">&gt;</button>
                            </div>
                            {scheduledMessage && <div className="my-3 p-3 bg-green-100 text-green-800 rounded-lg text-center font-semibold">{scheduledMessage}</div>}
                            <h3 className="font-semibold text-lg mb-2 mt-4">3. Best Openings for {monthName}</h3>
                            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-2">
                                {suggestions.length > 0 ? suggestions.map((sug, i) => (
                                    <div key={i} className="p-3 bg-white rounded-lg shadow-sm flex justify-between items-center">
                                        <div>
                                            <p className="font-bold">{sug.startDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                                            <p className="text-xs text-gray-500">{sug.dayCombination}/{sug.shift}</p>
                                            <p className="text-xs font-semibold"><span className="text-teal-600">VN Surplus: +{sug.vietnameseSurplus}</span>,{' '}<span className="text-sky-600">EX Surplus: +{sug.expatSurplus}</span></p>
                                        </div>
                                        <button onClick={() => handleSchedule(sug)} className="bg-green-600 text-white px-4 py-1.5 rounded-md text-sm font-semibold hover:bg-green-700">Schedule</button>
                                    </div>
                                )) : <p className="text-gray-500 p-4 bg-white rounded-lg text-center">No 100% viable openings found for this month.</p>}
                            </div>
                        </div>
                    ) : <p className="text-gray-500 p-4 bg-white rounded-lg text-center">Please select a class level from the left panel first.</p>}
                </div>
             </div>
        </div>
    );
};

const TeacherManagementTab = ({ teachers, setTeachers, classes }) => {
    const handleAvailabilityChange = (teacherId, day, shift) => setTeachers(prev => prev.map(t => t.id === teacherId ? { ...t, availability: { ...t.availability, [day]: { ...t.availability[day], [shift]: !t.availability[day][shift] } } } : t));
    const getAssignedClass = (teacher, day, shift) => classes.find(c => (c.assignedTeachers.vietnamese.includes(teacher.id) || c.assignedTeachers.expat.includes(teacher.id)) && c.schedule.dayCombination.split(' ')[0].split('-').some(d_sub => day.startsWith(d_sub)) && c.schedule.shift === shift);

    return (
        <div className="p-6 bg-gray-50 rounded-lg shadow-lg animate-fade-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Users/> Teacher Management</h2>
            <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                    <tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-100 z-10">Teacher</th>{DAYS.map(day => <th key={day} colSpan={Object.keys(SHIFTS).length} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">{day}</th>)}</tr>
                    <tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-100 z-10"></th>{DAYS.flatMap(day => Object.keys(SHIFTS).map(shift => <th key={`${day}-${shift}`} className="px-2 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">{shift}</th>))}</tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {teachers.map(teacher => <tr key={teacher.id}>
                        <td className="px-6 py-4 whitespace-nowrap sticky left-0 bg-white z-10"><div className="font-bold">{teacher.name}</div><div className="text-sm text-gray-500">{teacher.nationality}</div></td>
                        {DAYS.flatMap(day => Object.keys(SHIFTS).map(shift => {
                            const isDisabled = !(day === 'Saturday' || day === 'Sunday') && !['C', 'D'].includes(shift);
                            const assignedClass = getAssignedClass(teacher, day, shift);
                            const isAvailable = teacher.availability[day][shift];
                            const bgColor = isDisabled ? 'bg-gray-300 cursor-not-allowed' : (assignedClass ? 'bg-red-400' : (isAvailable ? 'bg-green-200' : 'bg-gray-100'));
                            return <td key={`${teacher.id}-${day}-${shift}`} className="p-0"><TooltipWrapper text={assignedClass ? `${programConfig[assignedClass.programId].name} L${assignedClass.level}` : (isDisabled ? "Not Available" : (isAvailable ? "Available" : "Unavailable"))}><button onClick={() => !isDisabled && handleAvailabilityChange(teacher.id, day, shift)} disabled={isDisabled} className={`w-full h-12 border-t border-b border-gray-200 ${bgColor} hover:opacity-80`}></button></TooltipWrapper></td>;
                        }))}
                    </tr>)}
                </tbody>
            </table></div>
        </div>
    );
};

const StaffingForecastTab = ({ teachers, classes }) => {
    const [forecastMonths, setForecastMonths] = useState(12);
    const [desiredGrowth, setDesiredGrowth] = useState(10);
    const forecastData = useMemo(() => {
        const today = new Date();
        let allProjectedClasses = JSON.parse(JSON.stringify(classes));
        const classesToProcess = [...allProjectedClasses];
        const processedIds = new Set(classes.map(c => c.id));
        const forecastEndDate = new Date();
        forecastEndDate.setMonth(forecastEndDate.getMonth() + forecastMonths);

        while (classesToProcess.length > 0) {
            const currentClass = classesToProcess.shift();
            const endDate = new Date(currentClass.endDate);
            if (endDate > forecastEndDate) continue;

            const nextClassInfo = getNextClassInfo(currentClass);
            if (nextClassInfo) {
                const nextProgram = programConfig[nextClassInfo.programId];
                const newStartDate = new Date(endDate);
                newStartDate.setDate(newStartDate.getDate() + 7);
                const newClass = { ...currentClass, id: `PROG-${currentClass.id}-${Math.random()}`, programId: nextClassInfo.programId, level: 1, startDate: newStartDate.toISOString(), endDate: addWeeks(newStartDate, nextProgram.duration).toISOString() };
                if (!processedIds.has(newClass.id)) {
                    allProjectedClasses.push(newClass);
                    classesToProcess.push(newClass);
                    processedIds.add(newClass.id);
                }
            }
        }

        const monthlyGrowthRate = Math.pow(1 + desiredGrowth / 100, 1 / 12);
        let currentClassCount = classes.length;
        for (let i = 0; i < forecastMonths; i++) {
            const newClassesNeeded = Math.round((currentClassCount * monthlyGrowthRate) - currentClassCount);
            currentClassCount += newClassesNeeded;
            const monthStartDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
            for (let j = 0; j < newClassesNeeded; j++) {
                const programId = Math.random() < 0.45 ? 'kindergarten' : 'young-learners';
                const program = programConfig[programId];
                const dayCombo = DAY_COMBINATIONS[Math.floor(Math.random() * DAY_COMBINATIONS.length)];
                const shift = dayCombo.includes('Evening') ? (Math.random() > 0.5 ? 'C' : 'D') : Object.keys(SHIFTS)[Math.floor(Math.random() * 4)];
                const newStartDate = new Date(monthStartDate);
                newStartDate.setDate(Math.floor(Math.random() * 28) + 1);
                allProjectedClasses.push({ id: `GROWTH-${i}-${j}`, programId, level: 1, startDate: newStartDate.toISOString(), endDate: addWeeks(newStartDate, program.duration).toISOString(), schedule: { dayCombination: dayCombo, shift }, scheduleType: program.scheduleTypes[0], assignedTeachers: {} });
            }
        }
        
        const monthlyData = Array.from({ length: forecastMonths }, (_, i) => ({ month: `M${i + 1}`, requiredVN: 0, requiredEX: 0 }));

        allProjectedClasses.forEach(c => {
            const classStart = new Date(c.startDate);
            const classEnd = new Date(c.endDate);
            const reqs = scheduleTypesConfig[c.scheduleType];

            if(!reqs) return;

            const startMonthIndex = (classStart.getFullYear() - today.getFullYear()) * 12 + classStart.getMonth() - today.getMonth();
            const endMonthIndex = (classEnd.getFullYear() - today.getFullYear()) * 12 + classEnd.getMonth() - today.getMonth();

            for (let i = Math.max(0, startMonthIndex); i <= Math.min(forecastMonths - 1, endMonthIndex); i++) {
                if (monthlyData[i]) {
                    monthlyData[i].requiredVN += reqs.requirements.vietnamese;
                    monthlyData[i].requiredEX += reqs.requirements.expat;
                }
            }
        });
        
        return monthlyData;
    }, [classes, forecastMonths, desiredGrowth]);
    const teacherDemand = useMemo(() => !forecastData || forecastData.length === 0 ? { vietnamese: 0, expat: 0 } : { vietnamese: Math.max(...forecastData.map(d => d.requiredVN)), expat: Math.max(...forecastData.map(d => d.requiredEX)) }, [forecastData]);
    const availableTeachers = { vn: teachers.filter(t => t.nationality === 'Vietnamese').length, ex: teachers.filter(t => t.nationality === 'Expat').length };
    const gap = { vn: teacherDemand.vietnamese - availableTeachers.vn, ex: teacherDemand.expat - availableTeachers.ex };
    
    return (
        <div className="p-6 bg-gray-50 rounded-lg shadow-lg animate-fade-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2"><TrendingUp/> Staffing Forecast</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 border rounded-lg bg-white">
                <div><label className="block text-sm font-medium text-gray-700">Forecast Period (Months)</label><input type="range" min="3" max="24" value={forecastMonths} onChange={e => setForecastMonths(Number(e.target.value))} className="mt-1 block w-full" /><span className="text-center block">{forecastMonths} Months</span></div>
                <div><label className="block text-sm font-medium text-gray-700">Desired Annual Growth (%)</label><input type="range" min="0" max="50" step="1" value={desiredGrowth} onChange={e => setDesiredGrowth(Number(e.target.value))} className="mt-1 block w-full" /><span className="text-center block">{desiredGrowth}%</span></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-4 rounded-lg shadow"><h3 className="font-semibold text-lg mb-2">Projected Teacher Demand</h3><ResponsiveContainer width="100%" height={300}><BarChart data={forecastData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Legend /><Bar dataKey="requiredVN" fill="#14B8A6" name="VN Teachers"/><Bar dataKey="requiredEX" fill="#0EA5E9" name="EX Teachers"/></BarChart></ResponsiveContainer></div>
                <div className="bg-white p-4 rounded-lg shadow"><h3 className="font-semibold text-lg mb-2">Peak Demand Gap Analysis</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div><p className="font-bold text-teal-600">Vietnamese Teachers</p><p>Peak Demand: <span className="font-mono">{teacherDemand.vietnamese}</span></p><p>Current Supply: <span className="font-mono">{availableTeachers.vn}</span></p><p className={`font-bold ${gap.vn > 0 ? 'text-red-500' : 'text-green-500'}`}>Gap: <span className="font-mono">{gap.vn > 0 ? `+${Math.ceil(gap.vn)}` : Math.ceil(gap.vn)}</span></p></div>
                        <div><p className="font-bold text-sky-600">Expat Teachers</p><p>Peak Demand: <span className="font-mono">{teacherDemand.expat}</span></p><p>Current Supply: <span className="font-mono">{availableTeachers.ex}</span></p><p className={`font-bold ${gap.ex > 0 ? 'text-red-500' : 'text-green-500'}`}>Gap: <span className="font-mono">{gap.ex > 0 ? `+${Math.ceil(gap.ex)}` : Math.ceil(gap.ex)}</span></p></div>
                    </div>
                    <div className="mt-4"><h4 className="font-semibold">Recommendations</h4>{(gap.vn > 0 || gap.ex > 0) ? <ul className="list-disc list-inside text-sm mt-2">{gap.vn > 0 && <li>Recruit {Math.ceil(gap.vn)} new Vietnamese teachers.</li>}{gap.ex > 0 && <li>Recruit {Math.ceil(gap.ex)} new Expat teachers.</li>}</ul> : <p className="text-green-600 mt-2">Staffing levels are adequate.</p>}</div>
                </div>
            </div>
        </div>
    );
};
const SmartPlanningTab = ({ teachers, classes, setActiveTab, setPlanData, getViabilityForSlot }) => {
    const suggestions = useMemo(() => {
        const today = new Date(); const monthStart = new Date(today.getFullYear(), today.getMonth(), 1); const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0); const progressionExclusions = new Set();
        classes.forEach(c => { const endDate = new Date(c.endDate); if(endDate >= monthStart && endDate <= monthEnd) { const nextClass = getNextClassInfo(c); if(nextClass) { progressionExclusions.add(`${nextClass.programId}-${c.schedule.dayCombination}-${c.schedule.shift}`); } } });
        const opportunities = [];
        Object.keys(programConfig).forEach(programId => {
            programConfig[programId].scheduleTypes.forEach(scheduleType => {
                DAY_COMBINATIONS.forEach(dayCombination => {
                    const applicableShifts = dayCombination.includes('Daytime') ? ['A1', 'A2', 'B1', 'B2'] : ['C', 'D'];
                    applicableShifts.forEach(shift => {
                        const exclusionKey = `${programId}-${dayCombination}-${shift}`; if(progressionExclusions.has(exclusionKey)) return;
                        if(getViabilityForSlot(programId, monthStart.toISOString(), scheduleType, dayCombination, shift).score >= 100) { opportunities.push({ programId, scheduleType, dayCombination, shift }); }
                    });
                });
            });
        });
        return opportunities;
    }, [classes, teachers, getViabilityForSlot]);
    const handlePlan = (suggestion) => { setPlanData({ programId: suggestion.programId, level: 1, startDate: new Date().toISOString().split('T')[0] }); setActiveTab('Class Planning'); };
    return (
        <div className="p-6 bg-gray-50 rounded-lg shadow-lg animate-fade-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Lightbulb/> Smart Planning Suggestions</h2>
            <p className="mb-6 text-gray-600">Best new Level 1 class openings for {new Date().toLocaleString('default', { month: 'long' })} based on teacher availability, excluding natural class progressions.</p>
            {suggestions.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{suggestions.map((sug, i) => <div key={i} className={`p-4 bg-white rounded-lg shadow-sm border-l-4 border-${programConfig[sug.programId].color}-500`}><p className="font-bold text-lg">{programConfig[sug.programId].icon} {programConfig[sug.programId].name} - Level 1</p><p className="text-sm text-gray-600 mt-1">{sug.dayCombination} / {sug.shift} ({SHIFTS[sug.shift]})</p><p className="text-xs text-gray-500">{scheduleTypesConfig[sug.scheduleType].name}</p><button onClick={() => handlePlan(sug)} className="mt-3 w-full bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-indigo-700">Plan This Class</button></div>)}</div> : <p className="text-gray-500 p-6 bg-white rounded-lg text-center">No new optimal class openings found for this month.</p>}
        </div>
    );
};


// --- MAIN APP COMPONENT ---
export default function App() {
    const [activeTab, setActiveTab] = useState('Class Planning');
    const [teachers, setTeachers] = useState([]);
    const [classes, setClasses] = useState([]);
    const [planData, setPlanData] = useState(null);

    const getViabilityForSlot = useCallback((programId, startDate, scheduleType, dayCombination, shift) => {
        const program = programConfig[programId];
        const requirements = scheduleTypesConfig[scheduleType].requirements;
        const daysInvolved = dayCombination.split(' ')[0].split('-');
        const availableTeachers = { vietnamese: [], expat: [] };
        teachers.forEach(teacher => {
            if (!teacher.teachablePrograms.includes(programId)) return;
            const isAvailableForShift = daysInvolved.every(d_sub => {
                const day = DAYS.find(d => d.startsWith(d_sub));
                return day && teacher.availability[day] && teacher.availability[day][shift];
            });
            if (!isAvailableForShift) return;
            const newClassStart = new Date(startDate);
            const newClassEnd = addWeeks(newClassStart, program.duration);
            const hasConflict = classes.some(c => {
                const isAssigned = c.assignedTeachers.vietnamese.includes(teacher.id) || c.assignedTeachers.expat.includes(teacher.id);
                if (!isAssigned) return false;
                const existingStart = new Date(c.startDate);
                const existingEnd = new Date(c.endDate);
                const scheduleMatches = c.schedule.dayCombination === dayCombination && c.schedule.shift === shift;
                return scheduleMatches && newClassStart < existingEnd && newClassEnd > existingStart;
            });
            if (!hasConflict) {
                if (teacher.nationality === 'Vietnamese') availableTeachers.vietnamese.push(teacher);
                else availableTeachers.expat.push(teacher);
            }
        });
        const score = ((Math.min(availableTeachers.vietnamese.length, requirements.vietnamese) + Math.min(availableTeachers.expat.length, requirements.expat)) / (requirements.vietnamese + requirements.expat || 1)) * 100;
        return { score, available: availableTeachers };
    }, [teachers, classes]);

    useEffect(() => {
        const storedTeachers = localStorage.getItem('lc_teachers');
        const storedClasses = localStorage.getItem('lc_classes');
        if (storedTeachers && storedClasses) {
            setTeachers(JSON.parse(storedTeachers));
            setClasses(JSON.parse(storedClasses));
        } else {
            const initialTeachers = generateInitialTeachers();
            setTeachers(initialTeachers);
            setClasses(generateInitialClasses(initialTeachers));
        }
    }, []);

    useEffect(() => {
        if (teachers.length > 0) localStorage.setItem('lc_teachers', JSON.stringify(teachers));
        if (classes.length > 0) localStorage.setItem('lc_classes', JSON.stringify(classes));
    }, [teachers, classes]);

    const TABS = {
        'Class Planning': <ClassPlanningTab teachers={teachers} classes={classes} setClasses={setClasses} planData={planData} setPlanData={setPlanData} getViabilityForSlot={getViabilityForSlot} />,
        'Quick Plans': <QuickPlansTab classes={classes} setActiveTab={setActiveTab} setPlanData={setPlanData} getViabilityForSlot={getViabilityForSlot} setClasses={setClasses} />,
        'Smart Planning': <SmartPlanningTab teachers={teachers} classes={classes} setActiveTab={setActiveTab} setPlanData={setPlanData} getViabilityForSlot={getViabilityForSlot}/>,
        'Teacher Management': <TeacherManagementTab teachers={teachers} setTeachers={setTeachers} classes={classes} />,
        'Staffing Forecast': <StaffingForecastTab teachers={teachers} classes={classes} />,
    };

    const tabIcons = {
        'Class Planning': <ClipboardList />, 'Quick Plans': <BookOpen />, 'Smart Planning': <Lightbulb/>,
        'Teacher Management': <Users />, 'Staffing Forecast': <TrendingUp />,
    };

    return (
        <div className="bg-gradient-to-br from-gray-100 to-blue-100 min-h-screen font-sans text-gray-900 p-4 sm:p-6 lg:p-8">
            <div className="max-w-screen-2xl mx-auto">
                <header className="mb-6">
                    <h1 className="text-4xl font-extrabold text-gray-800 tracking-tight">Language Center Class Planning Simulator</h1>
                    <p className="text-gray-600 mt-1">A comprehensive tool for managing classes, teachers, and forecasting demand.</p>
                </header>
                <div className="flex flex-row gap-6">
                    <div className="flex-shrink-0 w-64"><div className="flex flex-col">
                        {Object.keys(TABS).map(tabName => (
                            <button key={tabName} onClick={() => setActiveTab(tabName)} className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold flex items-center gap-3 transition-all duration-200 ${activeTab === tabName ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-gray-700 hover:bg-gray-200'}`}>
                                {tabIcons[tabName]} {tabName}
                            </button>
                        ))}
                    </div></div>
                    <main className="flex-1 min-w-0">
                        <div className="bg-white rounded-xl shadow-2xl overflow-hidden">{TABS[activeTab]}</div>
                    </main>
                </div>
            </div>
        </div>
    );
}

