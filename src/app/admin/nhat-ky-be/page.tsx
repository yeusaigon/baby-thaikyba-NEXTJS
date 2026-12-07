'use client';
import { useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { collection, doc, onSnapshot, addDoc, updateDoc, deleteDoc, query, orderBy, limit } from 'firebase/firestore';
import { 
    IoFlowerOutline, IoTimeOutline, IoTrashOutline, IoAddCircleOutline,
    IoWaterOutline, IoMoonOutline, IoCafeOutline, IoHeartOutline,
    IoScaleOutline, IoTrendingUpOutline, IoMaleOutline, IoFemaleOutline,
    IoSparklesOutline, IoCheckmarkCircleOutline, IoAlertCircleOutline,
    IoChevronBackOutline, IoChevronForwardOutline, IoExtensionPuzzleOutline,
    IoGameControllerOutline, IoCalendarOutline, IoCreateOutline
} from 'react-icons/io5';
import { BABY_MILESTONES, BabyMilestone, computeBabyAgeDetails } from '@/lib/babyMilestones';
import {
    GrowthEntry,
    analyzePercentile,
    buildGrowthTimeline,
    computeAgeMonthsAtDate,
    formatSignedCmDelta,
    formatSignedWeightDelta,
    getEntryDateStr,
    getTodayLocalDateStr,
    getWhoReference,
    normalizeBabyGender,
} from '@/lib/babyGrowth';
import GrowthTrendChart from '@/components/growth/GrowthTrendChart';

interface JournalEntry {
    id: string;
    type: 'milk_breast' | 'milk_bottle' | 'diaper_wet' | 'diaper_dirty' | 'sleep';
    timestamp: string;
    duration?: number; // minutes for sleep or breast feeding
    amount?: number; // ml for bottle feeding
    notes?: string;
}

export default function BabyCareJournal() {
    const [user, setUser] = useState<any>(null);
    const [resolvedUid, setResolvedUid] = useState<string>('');
    const [profile, setProfile] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'journal' | 'growth' | 'milestones'>('journal');
    const [selectedMilestoneMonth, setSelectedMilestoneMonth] = useState<number>(0);
    
    // Tab 1 States (Journal Logs)
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [logType, setLogType] = useState<'milk_breast' | 'milk_bottle' | 'diaper_wet' | 'diaper_dirty' | 'sleep'>('milk_breast');
    const [amount, setAmount] = useState<number>(100);
    const [duration, setDuration] = useState<number>(15);
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Tab 2 States (WHO Growth Logs)
    const [growthEntries, setGrowthEntries] = useState<GrowthEntry[]>([]);
    const [growthDate, setGrowthDate] = useState<string>(() => getTodayLocalDateStr());
    const [growthGender, setGrowthGender] = useState<'boy' | 'girl'>('girl');
    const [growthAge, setGrowthAge] = useState<number>(0);
    const [growthWeight, setGrowthWeight] = useState<number>(3.5); // kg
    const [growthHeight, setGrowthHeight] = useState<number>(50.0); // cm
    const [growthHead, setGrowthHead] = useState<number | string>(''); // cm
    const [growthNotes, setGrowthNotes] = useState('');
    const [editingGrowthId, setEditingGrowthId] = useState<string | null>(null);
    const [submittingGrowth, setSubmittingGrowth] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (tab === 'journal' || tab === 'growth' || tab === 'milestones') {
            const frame = requestAnimationFrame(() => setActiveTab(tab));
            return () => cancelAnimationFrame(frame);
        }
    }, []);

    useEffect(() => {
        let unsubDb: (() => void) | null = null;
        let unsubGrowth: (() => void) | null = null;
        let unsubProfile: (() => void) | null = null;

        const unsubscribe = auth.onAuthStateChanged((currentUser) => {
            if (currentUser) {
                setUser(currentUser);

                // Realtime listen user profile to check partner connection status
                unsubProfile = onSnapshot(doc(db, "users", currentUser.uid, "settings", "profile"), (d) => {
                    let targetUid = currentUser.uid;
                    if (d.exists()) {
                        const data = d.data();
                        setProfile(data);
                        if (data.babyInfo?.dob) {
                            const bAge = computeBabyAgeDetails(data.babyInfo.dob);
                            setSelectedMilestoneMonth(Math.min(24, Math.max(0, bAge.months)));
                            setGrowthAge(Math.min(24, Math.max(0, bAge.months)));
                        }
                        if (data.babyInfo?.gender) {
                            setGrowthGender(normalizeBabyGender(data.babyInfo.gender));
                        }
                        // Partner sync active: If role is partner and partnerUid is assigned, redirect reads/writes
                        if (data.syncRole === 'partner' && data.partnerUid) {
                            targetUid = data.partnerUid;
                        }
                    }
                    setResolvedUid(targetUid);

                    // 1. Setup Newborn journal listener
                    if (unsubDb) unsubDb();
                    const q = query(
                        collection(db, "users", targetUid, "baby_journal"),
                        orderBy("timestamp", "desc"),
                        limit(50)
                    );
                    unsubDb = onSnapshot(q, (snap) => {
                        const list = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as JournalEntry));
                        setEntries(list);
                        setLoading(false);
                    });

                    // 2. Setup Baby growth listener
                    if (unsubGrowth) unsubGrowth();
                    const qg = query(
                        collection(db, "users", targetUid, "baby_growth"),
                        orderBy("timestamp", "desc")
                    );
                    unsubGrowth = onSnapshot(qg, (snap) => {
                        const list = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as GrowthEntry));
                        setGrowthEntries(list);
                    });
                });
            } else {
                setUser(null);
                setResolvedUid('');
                setProfile(null);
                setEntries([]);
                setGrowthEntries([]);
                setLoading(false);
            }
        });

        return () => {
            unsubscribe();
            if (unsubDb) unsubDb();
            if (unsubGrowth) unsubGrowth();
            if (unsubProfile) unsubProfile();
        };
    }, []);

    // Add Newborn Log
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const dbUid = resolvedUid || user?.uid;
        if (!dbUid || submitting) return;
        setSubmitting(true);

        const payload: Partial<JournalEntry> = {
            type: logType,
            timestamp: new Date().toISOString(),
            notes: notes.trim()
        };

        if (logType === 'milk_bottle') {
            payload.amount = amount;
        } else if (logType === 'milk_breast' || logType === 'sleep') {
            payload.duration = duration;
        }

        try {
            await addDoc(collection(db, "users", dbUid, "baby_journal"), payload);
            setNotes('');
            setAmount(100);
            setDuration(15);
        } catch (err: any) {
            alert("Lỗi ghi nhật ký: " + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Add or Update Growth Log
    const handleGrowthDateChange = (nextDate: string) => {
        setGrowthDate(nextDate);
        if (profile?.babyInfo?.dob && nextDate) {
            setGrowthAge(computeAgeMonthsAtDate(profile.babyInfo.dob, nextDate));
        }
    };

    const handleStartEditGrowth = (item: GrowthEntry) => {
        setEditingGrowthId(item.id);
        setGrowthDate(getEntryDateStr(item));
        setGrowthGender(normalizeBabyGender(item.gender));
        setGrowthAge(Math.min(24, Math.max(0, item.ageMonths)));
        setGrowthWeight(item.weight);
        setGrowthHeight(item.height);
        setGrowthHead(item.headCircumference ?? '');
        setGrowthNotes(item.notes || '');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEditGrowth = () => {
        setEditingGrowthId(null);
        const today = getTodayLocalDateStr();
        setGrowthDate(today);
        if (profile?.babyInfo?.dob) {
            setGrowthAge(computeAgeMonthsAtDate(profile.babyInfo.dob, today));
        }
        setGrowthHead('');
        setGrowthNotes('');
    };

    const handleGrowthSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const dbUid = resolvedUid || user?.uid;
        if (!dbUid || submittingGrowth) return;
        setSubmittingGrowth(true);

        const dateStr = growthDate || getTodayLocalDateStr();
        const payload: Partial<GrowthEntry> = {
            gender: growthGender,
            ageMonths: growthAge,
            weight: Number(growthWeight),
            height: Number(growthHeight),
            measuredDate: dateStr,
            timestamp: new Date(`${dateStr}T12:00:00`).toISOString(),
            notes: growthNotes.trim()
        };
        if (growthHead && Number(growthHead) > 0) {
            payload.headCircumference = Number(growthHead);
        }

        try {
            if (editingGrowthId) {
                await updateDoc(doc(db, "users", dbUid, "baby_growth", editingGrowthId), payload as Record<string, any>);
                setEditingGrowthId(null);
            } else {
                await addDoc(collection(db, "users", dbUid, "baby_growth"), payload);
            }
            setGrowthNotes('');
            setGrowthHead('');
        } catch (err: any) {
            alert("Lỗi lưu chỉ số tăng trưởng: " + err.message);
        } finally {
            setSubmittingGrowth(false);
        }
    };

    const handleDelete = async (id: string) => {
        const dbUid = resolvedUid || user?.uid;
        if (!dbUid || !confirm("Bạn có chắc chắn muốn xóa bản ghi này không?")) return;
        await deleteDoc(doc(db, "users", dbUid, "baby_journal", id));
    };

    const handleDeleteGrowth = async (id: string) => {
        const dbUid = resolvedUid || user?.uid;
        if (!dbUid || !confirm("Bạn có chắc chắn muốn xóa số đo tăng trưởng này không?")) return;
        await deleteDoc(doc(db, "users", dbUid, "baby_growth", id));
    };

    // Calculate Today's stats for Journal
    const todayStr = new Date().toDateString();
    const todayEntries = entries.filter(e => new Date(e.timestamp).toDateString() === todayStr);

    const todayBreastMins = todayEntries
        .filter(e => e.type === 'milk_breast')
        .reduce((sum, e) => sum + (e.duration || 0), 0);

    const todayBottleMl = todayEntries
        .filter(e => e.type === 'milk_bottle')
        .reduce((sum, e) => sum + (e.amount || 0), 0);

    const todayWetDiapers = todayEntries.filter(e => e.type === 'diaper_wet').length;
    const todayDirtyDiapers = todayEntries.filter(e => e.type === 'diaper_dirty').length;

    const todaySleepMins = todayEntries
        .filter(e => e.type === 'sleep')
        .reduce((sum, e) => sum + (e.duration || 0), 0);
    const todaySleepHours = (todaySleepMins / 60).toFixed(1);

    const getIcon = (type: string, size = 20) => {
        switch (type) {
            case 'milk_breast': return <IoHeartOutline size={size} color="#db2777" />;
            case 'milk_bottle': return <IoCafeOutline size={size} color="#0284c7" />;
            case 'diaper_wet': return <IoWaterOutline size={size} color="#0d9488" />;
            case 'diaper_dirty': return <IoFlowerOutline size={size} color="#b45309" />;
            case 'sleep': return <IoMoonOutline size={size} color="#6366f1" />;
            default: return <IoFlowerOutline size={size} />;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'milk_breast': return 'Bú mẹ trực tiếp';
            case 'milk_bottle': return 'Bú bình';
            case 'diaper_wet': return 'Thay tã (Ướt)';
            case 'diaper_dirty': return 'Thay tã (Bẩn)';
            case 'sleep': return 'Bé ngủ';
            default: return 'Khác';
        }
    };

    // Calculate current growth analysis live states
    const activeWeightRef = getWhoReference(growthGender, growthAge, 'weight');
    const activeHeightRef = getWhoReference(growthGender, growthAge, 'height');
    const weightAnalysis = analyzePercentile(growthWeight, activeWeightRef, 'weight');
    const heightAnalysis = analyzePercentile(growthHeight, activeHeightRef, 'height');
    const growthTimeline = buildGrowthTimeline(growthEntries, profile?.babyInfo);

    return (
        <div className="utility-page-container fade-in">
            {/* Header Banner */}
            <div className="journal-header-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 2 }}>
                    <div style={{ background: 'rgba(255,255,255,0.2)', padding: '12px', borderRadius: '50%', color: 'white', display: 'flex' }}>
                        <IoHeartOutline size={30} />
                    </div>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900 }}>
                            Nhật Ký Chăm Sóc Bé
                            {profile?.syncRole === 'partner' && (
                                <span style={{ fontSize: '0.75rem', background: '#22c55e', color: 'white', padding: '4px 8px', borderRadius: '12px', marginLeft: '10px', verticalAlign: 'middle' }}>
                                    Đang đồng bộ 👨‍👩‍👦
                                </span>
                            )}
                        </h2>
                        <p style={{ opacity: 0.9, fontSize: '0.88rem', marginTop: '4px', lineHeight: 1.4 }}>
                            Theo dõi cữ ăn ngủ của trẻ sơ sinh và đánh giá tăng trưởng theo chuẩn khoa học WHO.
                        </p>
                    </div>
                </div>
            </div>

            {/* Tab Switched Header */}
            <div className="journal-tabs">
                <button 
                    onClick={() => setActiveTab('journal')} 
                    className={`journal-tab-btn ${activeTab === 'journal' ? 'active' : ''}`}
                >
                    <IoFlowerOutline size={18} /> Nhật ký sinh hoạt
                </button>
                <button 
                    onClick={() => setActiveTab('growth')} 
                    className={`journal-tab-btn ${activeTab === 'growth' ? 'active' : ''}`}
                >
                    <IoTrendingUpOutline size={18} /> Tăng trưởng WHO
                </button>
                <button 
                    onClick={() => setActiveTab('milestones')} 
                    className={`journal-tab-btn ${activeTab === 'milestones' ? 'active' : ''}`}
                >
                    <IoSparklesOutline size={18} /> Cột mốc phát triển & EASY
                </button>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>Đang tải dữ liệu nhật ký...</div>
            ) : activeTab === 'journal' ? (
                <>
                    {/* Daily Stats Summary */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
                        <div style={{ background: 'white', borderRadius: '18px', padding: '16px', textAlign: 'center', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <div style={{ background: '#fdf2f8', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: '#db2777' }}>
                                <IoCafeOutline size={20} style={{ margin: 'auto' }} />
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Dinh dưỡng</div>
                            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b', marginTop: '4px' }}>
                                {todayBottleMl > 0 ? `${todayBottleMl} ml` : ''}
                                {todayBreastMins > 0 ? ` + ${todayBreastMins}p bú` : ''}
                                {todayBottleMl === 0 && todayBreastMins === 0 ? 'Chưa ghi' : ''}
                            </div>
                        </div>

                        <div style={{ background: 'white', borderRadius: '18px', padding: '16px', textAlign: 'center', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <div style={{ background: '#f0fdfa', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: '#0d9488' }}>
                                <IoWaterOutline size={20} style={{ margin: 'auto' }} />
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Tã bỉm</div>
                            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b', marginTop: '4px' }}>
                                💦 {todayWetDiapers} | 💩 {todayDirtyDiapers}
                            </div>
                        </div>

                        <div style={{ background: 'white', borderRadius: '18px', padding: '16px', textAlign: 'center', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <div style={{ background: '#e0e7ff', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: '#6366f1' }}>
                                <IoMoonOutline size={20} style={{ margin: 'auto' }} />
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Giấc ngủ</div>
                            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e293b', marginTop: '4px' }}>
                                {todaySleepHours} giờ
                            </div>
                        </div>
                    </div>

                    {/* Layout Split: Form & History List */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px', alignItems: 'start' }} className="journal-layout-grid">
                        
                        {/* Logger Form */}
                        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: '24px', padding: '24px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', fontWeight: 900, color: '#1e293b' }}>Ghi nhận hoạt động mới</h3>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <span className="text-label">Loại hoạt động</span>
                                    <select 
                                        className="form-input" 
                                        value={logType}
                                        onChange={(e) => setLogType(e.target.value as any)}
                                        style={{ appearance: 'none', background: 'white', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '12px' }}
                                    >
                                        <option value="milk_breast">🍼 Bú mẹ trực tiếp (phút)</option>
                                        <option value="milk_bottle">🥛 Bú bình (ml)</option>
                                        <option value="diaper_wet">💦 Thay tã (Ướt)</option>
                                        <option value="diaper_dirty">💩 Thay tã (Bẩn)</option>
                                        <option value="sleep">💤 Giấc ngủ (phút)</option>
                                    </select>
                                </div>

                                {logType === 'milk_bottle' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <span className="text-label">Lượng sữa uống (ml)</span>
                                        <input 
                                            type="number"
                                            className="form-input"
                                            value={amount}
                                            onChange={(e) => setAmount(Number(e.target.value))}
                                            min={10}
                                            max={400}
                                        />
                                    </div>
                                )}

                                {(logType === 'milk_breast' || logType === 'sleep') && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <span className="text-label">Thời lượng (phút)</span>
                                        <input 
                                            type="number"
                                            className="form-input"
                                            value={duration}
                                            onChange={(e) => setDuration(Number(e.target.value))}
                                            min={1}
                                            max={600}
                                        />
                                    </div>
                                )}

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <span className="text-label">Ghi chú thêm</span>
                                    <textarea 
                                        className="form-input"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Ghi nhận biểu hiện của bé, ví dụ: bé ngủ say, phân vàng sệt, bú ngoan..."
                                        style={{ minHeight: '80px', resize: 'vertical' }}
                                    />
                                </div>

                                <button 
                                    type="submit" 
                                    className="btn-primary" 
                                    style={{ background: 'linear-gradient(135deg, #db2777 0%, #ec4899 100%)', boxShadow: '0 10px 25px -5px rgba(219, 39, 119, 0.4)', marginTop: '8px' }}
                                    disabled={submitting}
                                >
                                    <IoAddCircleOutline size={22} /> Ghi nhận hoạt động
                                </button>
                            </div>
                        </form>

                        {/* History list */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#1e293b' }}>Lịch sử hoạt động gần đây</h3>

                            {entries.length === 0 ? (
                                <div style={{ background: '#fafafa', border: '1px dashed #e2e8f0', padding: '40px 20px', borderRadius: '24px', textAlign: 'center', color: '#94a3b8' }}>
                                    Chưa có hoạt động nào được ghi chép trong hôm nay.
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {entries.map((item, idx) => {
                                        const date = new Date(item.timestamp);
                                        const timeStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                                        const dateStr = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

                                        return (
                                            <div 
                                                key={item.id || idx}
                                                style={{
                                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                    padding: '16px', background: 'white', borderRadius: '20px',
                                                    border: '1px solid #f1f5f9', boxShadow: '0 4px 12px rgba(0,0,0,0.01)',
                                                    transition: 'transform 0.2s'
                                                }}
                                                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                                                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                            >
                                                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                                                    <div style={{
                                                        width: '42px', height: '42px', borderRadius: '12px',
                                                        background: '#f8fafc', display: 'flex', alignItems: 'center',
                                                        justifyContent: 'center', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)'
                                                    }}>
                                                        {getIcon(item.type, 20)}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#1e293b' }}>
                                                            {getTypeLabel(item.type)}
                                                            {item.amount && ` (${item.amount} ml)`}
                                                            {item.duration && ` (${item.duration} phút)`}
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px', fontWeight: 600 }}>
                                                            <span>⏰ {timeStr}</span>
                                                            <span>•</span>
                                                            <span>📅 {dateStr}</span>
                                                        </div>
                                                        {item.notes && (
                                                            <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', color: '#475569', fontStyle: 'italic', lineHeight: 1.4 }}>
                                                                &ldquo;{item.notes}&rdquo;
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <button 
                                                    onClick={() => handleDelete(item.id)}
                                                    style={{ border: 'none', background: 'transparent', color: '#94a3b8', padding: '6px', cursor: 'pointer', transition: 'color 0.2s' }}
                                                    onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                                                    onMouseOut={(e) => e.currentTarget.style.color = '#94a3b8'}
                                                >
                                                    <IoTrashOutline size={18} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : activeTab === 'growth' ? (
                /* WHO Growth Tracker Tab UI */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px', alignItems: 'start' }} className="journal-layout-grid animate-fade-in">
                    
                    {/* Left Column: Form & Analysis Gauges */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <form onSubmit={handleGrowthSubmit} style={{ background: 'white', borderRadius: '24px', padding: '24px', border: editingGrowthId ? '2px solid #0d9488' : '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#1e293b' }}>
                                    {editingGrowthId ? 'Chỉnh sửa chỉ số tăng trưởng' : 'Thêm chỉ số đo tăng trưởng'}
                                </h3>
                                {editingGrowthId && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEditGrowth}
                                        style={{
                                            border: '1px solid #cbd5e1',
                                            background: '#f8fafc',
                                            color: '#475569',
                                            padding: '6px 12px',
                                            borderRadius: '10px',
                                            fontSize: '0.78rem',
                                            fontWeight: 700,
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Hủy sửa
                                    </button>
                                )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {/* Measurement Date */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <label htmlFor="growth-date-input" className="text-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                        <IoCalendarOutline size={14} /> Ngày đo cân nặng & chiều cao
                                    </label>
                                    <input
                                        id="growth-date-input"
                                        type="date"
                                        value={growthDate}
                                        max={getTodayLocalDateStr()}
                                        onChange={(e) => handleGrowthDateChange(e.target.value)}
                                        className="form-input"
                                        style={{ minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                        required
                                    />
                                </div>

                                {/* Gender Selection */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <span className="text-label">Giới tính của bé</span>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                        <button 
                                            type="button"
                                            onClick={() => setGrowthGender('boy')}
                                            className={`gender-btn boy ${growthGender === 'boy' ? 'active' : ''}`}
                                            style={{
                                                padding: '12px', borderRadius: '14px', border: '1.5px solid #cbd5e1',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                                fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', background: 'white', transition: 'all 0.2s'
                                            }}
                                        >
                                            <IoMaleOutline size={16} color="#0284c7" /> Bé Trai
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => setGrowthGender('girl')}
                                            className={`gender-btn girl ${growthGender === 'girl' ? 'active' : ''}`}
                                            style={{
                                                padding: '12px', borderRadius: '14px', border: '1.5px solid #cbd5e1',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                                fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', background: 'white', transition: 'all 0.2s'
                                            }}
                                        >
                                            <IoFemaleOutline size={16} color="#db2777" /> Bé Gái
                                        </button>
                                    </div>
                                </div>

                                {/* Age & Numbers Input Row */}
                                <div className="growth-form-row">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <label htmlFor="growth-age-select" className="text-label">Tuổi (0–24 tháng)</label>
                                        <select 
                                            id="growth-age-select"
                                            value={growthAge} 
                                            onChange={(e) => setGrowthAge(Number(e.target.value))}
                                            className="form-input"
                                            style={{ appearance: 'none', background: 'white', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '12px', minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                        >
                                            {[...Array(25)].map((_, i) => (
                                                <option key={i} value={i}>
                                                    {i === 0 ? '0 tháng (Sơ sinh)' : `${i} tháng`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <label htmlFor="growth-weight-input" className="text-label">Cân nặng (kg)</label>
                                        <input 
                                            id="growth-weight-input"
                                            type="number" 
                                            step="0.01"
                                            min="0.5"
                                            max="40"
                                            inputMode="decimal"
                                            value={growthWeight}
                                            onChange={(e) => setGrowthWeight(Number(e.target.value))}
                                            className="form-input"
                                            style={{ minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                        />
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <label htmlFor="growth-height-input" className="text-label">Chiều cao (cm)</label>
                                        <input 
                                            id="growth-height-input"
                                            type="number" 
                                            step="0.1"
                                            min="25"
                                            max="130"
                                            inputMode="decimal"
                                            value={growthHeight}
                                            onChange={(e) => setGrowthHeight(Number(e.target.value))}
                                            className="form-input"
                                            style={{ minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                        />
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <label htmlFor="growth-head-input" className="text-label">Vòng đầu (cm)</label>
                                        <input 
                                            id="growth-head-input"
                                            type="number" 
                                            step="0.1"
                                            min="15"
                                            max="70"
                                            inputMode="decimal"
                                            placeholder="Tùy chọn"
                                            value={growthHead}
                                            onChange={(e) => setGrowthHead(e.target.value)}
                                            className="form-input"
                                            style={{ minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <label htmlFor="growth-notes-input" className="text-label">Ghi chú</label>
                                    <input 
                                        id="growth-notes-input"
                                        type="text" 
                                        placeholder="Ví dụ: Đo lúc bé ngủ, khám định kỳ..."
                                        value={growthNotes}
                                        onChange={(e) => setGrowthNotes(e.target.value)}
                                        className="form-input"
                                        style={{ minHeight: '46px', fontSize: 'max(1rem, 1em)' }}
                                    />
                                </div>

                                <button 
                                    type="submit" 
                                    className="btn-primary" 
                                    style={{ background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)', boxShadow: '0 10px 25px -5px rgba(13, 148, 136, 0.4)', marginTop: '8px', minHeight: '48px' }}
                                    disabled={submittingGrowth}
                                >
                                    <IoScaleOutline size={20} /> {editingGrowthId ? 'Cập nhật chỉ số tăng trưởng' : 'Lưu chỉ số tăng trưởng'}
                                </button>
                            </div>
                        </form>

                        {/* Interactive WHO Percentile Gauge Banners */}
                        <div style={{ background: 'white', borderRadius: '24px', padding: '24px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#475569', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <IoScaleOutline size={18} color="#0d9488" /> Đánh giá phần trăm phân vị (Percentile)
                            </h4>

                            {/* Weight Gauge */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                                    <span style={{ color: '#1e293b' }}>Cân nặng ({growthWeight} kg):</span>
                                    <span style={{ color: weightAnalysis.classColor }}>{weightAnalysis.percentileLabel}</span>
                                </div>
                                <div className="gauge-container">
                                    <div className="gauge-track">
                                        <div className="gauge-segment red-low"></div>
                                        <div className="gauge-segment amber-low"></div>
                                        <div className="gauge-segment green-mid"></div>
                                        <div className="gauge-segment blue-high"></div>
                                        <div className="gauge-segment purple-high"></div>
                                    </div>
                                    <div className="gauge-marker" style={{ left: `${weightAnalysis.positionPct}%`, background: weightAnalysis.classColor }}></div>
                                </div>
                                <div className="gauge-labels">
                                    <span>3rd (Thấp)</span>
                                    <span>50th (Trung bình)</span>
                                    <span>97th (Cao)</span>
                                </div>
                                <p style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '6px', lineHeight: 1.45, fontWeight: 500 }}>
                                    {weightAnalysis.desc}
                                </p>
                            </div>

                            {/* Height Gauge */}
                            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                                    <span style={{ color: '#1e293b' }}>Chiều cao ({growthHeight} cm):</span>
                                    <span style={{ color: heightAnalysis.classColor }}>{heightAnalysis.percentileLabel}</span>
                                </div>
                                <div className="gauge-container">
                                    <div className="gauge-track">
                                        <div className="gauge-segment red-low"></div>
                                        <div className="gauge-segment amber-low"></div>
                                        <div className="gauge-segment green-mid"></div>
                                        <div className="gauge-segment blue-high"></div>
                                        <div className="gauge-segment purple-high"></div>
                                    </div>
                                    <div className="gauge-marker" style={{ left: `${heightAnalysis.positionPct}%`, background: heightAnalysis.classColor }}></div>
                                </div>
                                <div className="gauge-labels">
                                    <span>3rd (Thấp)</span>
                                    <span>50th (Trung bình)</span>
                                    <span>97th (Cao)</span>
                                </div>
                                <p style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '6px', lineHeight: 1.45, fontWeight: 500 }}>
                                    {heightAnalysis.desc}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Time-Series Chart & Historical Logs */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        <div style={{ background: 'white', borderRadius: '24px', padding: '20px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                            <h3 style={{ margin: '0 0 12px 0', fontSize: '1.05rem', fontWeight: 900, color: '#1e293b' }}>
                                Biểu đồ cân nặng & chiều cao theo thời gian
                            </h3>
                            <GrowthTrendChart
                                timeline={growthTimeline}
                                babyGender={profile?.babyInfo?.gender || growthGender}
                            />
                        </div>

                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#1e293b' }}>
                            Nhật ký tăng trưởng theo thời gian ({growthTimeline.length} mốc)
                        </h3>

                        {growthTimeline.length === 0 ? (
                            <div style={{ background: '#fafafa', border: '1px dashed #e2e8f0', padding: '40px 20px', borderRadius: '24px', textAlign: 'center', color: '#94a3b8' }}>
                                Chưa có số đo tăng trưởng nào được ghi nhận. Hãy lưu cân nặng và chiều cao của bé.
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {[...growthTimeline].reverse().map((item, idx) => {
                                    const wRef = getWhoReference(item.gender, item.ageMonths, 'weight');
                                    const hRef = getWhoReference(item.gender, item.ageMonths, 'height');
                                    const wAnalysis = item.weight > 0 ? analyzePercentile(item.weight, wRef, 'weight') : null;
                                    const hAnalysis = item.height > 0 ? analyzePercentile(item.height, hRef, 'height') : null;

                                    return (
                                        <div 
                                            key={item.id || idx}
                                            style={{
                                                padding: '16px', background: item.isBirthBaseline ? '#fffbeb' : 'white', borderRadius: '20px',
                                                border: item.isBirthBaseline ? '1px solid #fde68a' : '1px solid #f1f5f9', boxShadow: '0 4px 12px rgba(0,0,0,0.01)',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap'
                                            }}
                                        >
                                            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flex: 1, minWidth: '220px' }}>
                                                <div style={{
                                                    width: '42px', height: '42px', borderRadius: '12px',
                                                    background: item.gender === 'boy' ? '#e0f2fe' : '#fce7f3',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    color: item.gender === 'boy' ? '#0284c7' : '#db2777', flexShrink: 0
                                                }}>
                                                    {item.gender === 'boy' ? <IoMaleOutline size={20} /> : <IoFemaleOutline size={20} />}
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#1e293b' }}>
                                                        {item.isBirthBaseline ? 'Lúc chào đời' : `${item.ageMonths} tháng tuổi`} • Cân: {item.weight}kg • Cao: {item.height}cm
                                                        {item.headCircumference ? ` • Vòng đầu: ${item.headCircumference}cm` : ''}
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>📅 {item.displayDate}</span>
                                                        {item.weightDeltaKg !== null && (
                                                            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: item.weightDeltaKg >= 0 ? '#16a34a' : '#dc2626', background: item.weightDeltaKg >= 0 ? '#f0fdf4' : '#fef2f2', padding: '2px 7px', borderRadius: '8px' }}>
                                                                Cân {formatSignedWeightDelta(item.weightDeltaKg)}
                                                            </span>
                                                        )}
                                                        {item.heightDeltaCm !== null && (
                                                            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', background: '#f0f9ff', padding: '2px 7px', borderRadius: '8px' }}>
                                                                Cao {formatSignedCmDelta(item.heightDeltaCm)}
                                                            </span>
                                                        )}
                                                        {wAnalysis && (
                                                            <span style={{ 
                                                                fontSize: '0.68rem', 
                                                                fontWeight: 700, 
                                                                color: wAnalysis.classColor, 
                                                                background: `${wAnalysis.classColor}14`, 
                                                                padding: '2px 8px', 
                                                                borderRadius: '8px' 
                                                            }}>
                                                                Cân: {wAnalysis.shortBadge}
                                                            </span>
                                                        )}
                                                        {hAnalysis && (
                                                            <span style={{ 
                                                                fontSize: '0.68rem', 
                                                                fontWeight: 700, 
                                                                color: hAnalysis.classColor, 
                                                                background: `${hAnalysis.classColor}14`, 
                                                                padding: '2px 8px', 
                                                                borderRadius: '8px' 
                                                            }}>
                                                                Cao: {hAnalysis.shortBadge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {item.notes && (
                                                        <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
                                                            &ldquo;{item.notes}&rdquo;
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {!item.isBirthBaseline && (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStartEditGrowth(item)}
                                                        aria-label="Chỉnh sửa số đo"
                                                        style={{ border: '1px solid #e2e8f0', background: '#f8fafc', color: '#334155', padding: '6px 10px', borderRadius: '10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 700 }}
                                                    >
                                                        <IoCreateOutline size={15} /> Sửa
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={() => handleDeleteGrowth(item.id)}
                                                        aria-label="Xóa số đo"
                                                        style={{ border: 'none', background: 'transparent', color: '#94a3b8', padding: '6px', cursor: 'pointer', transition: 'color 0.2s' }}
                                                        onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                                                        onMouseOut={(e) => e.currentTarget.style.color = '#94a3b8'}
                                                    >
                                                        <IoTrashOutline size={18} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                </div>
            ) : (
                /* Cột mốc phát triển (Milestones) & EASY Tab UI */
                <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Month Picker Bar */}
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        padding: '16px 20px',
                        border: '1px solid #f1f5f9',
                        boxShadow: 'var(--shadow-soft)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <IoSparklesOutline size={20} color="#7c3aed" />
                                <strong style={{ fontSize: '0.95rem', color: '#1e293b' }}>Chọn mốc tuổi phát triển của bé:</strong>
                            </div>
                            {profile?.babyInfo?.dob && (
                                <button
                                    onClick={() => {
                                        const bAge = computeBabyAgeDetails(profile.babyInfo.dob);
                                        setSelectedMilestoneMonth(Math.min(24, Math.max(0, bAge.months)));
                                    }}
                                    style={{
                                        border: 'none',
                                        background: '#f5f3ff',
                                        color: '#7c3aed',
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        fontSize: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                    }}
                                >
                                    🌟 Xem mốc tháng của bé ({computeBabyAgeDetails(profile.babyInfo.dob).months} tháng)
                                </button>
                            )}
                        </div>

                        {/* Month Pills */}
                        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                            {Object.values(BABY_MILESTONES).map((m) => {
                                const isSelected = m.month === selectedMilestoneMonth;
                                const isBabyCurrent = profile?.babyInfo?.dob && computeBabyAgeDetails(profile.babyInfo.dob).months === m.month;
                                return (
                                    <button
                                        key={m.month}
                                        onClick={() => setSelectedMilestoneMonth(m.month)}
                                        style={{
                                            flex: '0 0 auto',
                                            padding: '8px 16px',
                                            borderRadius: '14px',
                                            border: '1.5px solid',
                                            borderColor: isSelected ? '#7c3aed' : (isBabyCurrent ? '#c4b5fd' : '#e2e8f0'),
                                            background: isSelected ? '#7c3aed' : (isBabyCurrent ? '#ede9fe' : 'white'),
                                            color: isSelected ? 'white' : (isBabyCurrent ? '#6d28d9' : '#475569'),
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            position: 'relative'
                                        }}
                                    >
                                        {m.month === 0 ? 'Sơ sinh (0m)' : `${m.month} tháng`}
                                        {isBabyCurrent && !isSelected && (
                                            <span style={{ position: 'absolute', top: '-4px', right: '-4px', width: '8px', height: '8px', borderRadius: '50%', background: '#7c3aed' }} />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Milestone Detail Card */}
                    {(() => {
                        const m = BABY_MILESTONES[selectedMilestoneMonth] || BABY_MILESTONES[0];
                        return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                {/* Hero Card */}
                                <div style={{
                                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    color: 'white',
                                    boxShadow: '0 12px 30px -8px rgba(139, 92, 246, 0.4)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                                        <div>
                                            <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                                                {m.month === 0 ? 'Mốc 0 - 1 tháng' : `Mốc ${m.month} tháng tuổi`}
                                            </span>
                                            <h2 style={{ margin: '10px 0 6px 0', fontSize: '1.35rem', fontWeight: 900 }}>
                                                {m.title}
                                            </h2>
                                        </div>
                                    </div>
                                    <p style={{ margin: '8px 0 0 0', opacity: 0.95, fontSize: '0.88rem', lineHeight: 1.55 }}>
                                        {m.headline}
                                    </p>
                                </div>

                                {/* EASY Routine Card */}
                                <div style={{
                                    background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                                    border: '1.5px solid #a7f3d0',
                                    borderRadius: '24px',
                                    padding: '22px',
                                    boxShadow: 'var(--shadow-soft)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#065f46', fontWeight: 900, fontSize: '1.02rem' }}>
                                            <IoMoonOutline size={22} color="#059669" />
                                            <span>Khuyến nghị nhịp sinh hoạt: {m.easyRoutine.name}</span>
                                        </div>
                                        <span style={{ fontSize: '0.72rem', background: '#d1fae5', color: '#047857', padding: '3px 10px', borderRadius: '12px', fontWeight: 700 }}>
                                            Phương pháp E.A.S.Y
                                        </span>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                                        <div style={{ background: 'white', padding: '12px 14px', borderRadius: '16px', border: '1px solid #d1fae5' }}>
                                            <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 600 }}>⏱️ Thời gian thức (Wake Window)</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#065f46', marginTop: '4px' }}>{m.easyRoutine.wakeWindow}</div>
                                        </div>
                                        <div style={{ background: 'white', padding: '12px 14px', borderRadius: '16px', border: '1px solid #d1fae5' }}>
                                            <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 600 }}>💤 Số giấc ngủ ngày</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#065f46', marginTop: '4px' }}>{m.easyRoutine.napCount}</div>
                                        </div>
                                        <div style={{ background: 'white', padding: '12px 14px', borderRadius: '16px', border: '1px solid #d1fae5' }}>
                                            <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 600 }}>🌙 Giấc ngủ đêm</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#065f46', marginTop: '4px' }}>{m.easyRoutine.nightSleep}</div>
                                        </div>
                                    </div>

                                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#047857', lineHeight: 1.5, background: 'rgba(255,255,255,0.7)', padding: '10px 14px', borderRadius: '14px' }}>
                                        💡 <strong>Lời khuyên nếp sinh hoạt & dinh dưỡng:</strong> {m.easyRoutine.description} • {m.feedingSleep}
                                    </p>
                                </div>

                                {/* 4 Milestone Domains Grid */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                                    {/* 1. Gross Motor */}
                                    <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <span style={{ fontSize: '1.2rem' }}>🏃</span> Vận động thô (Gross Motor)
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.motorGross.map((item, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* 2. Fine Motor */}
                                    <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0369a1', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <span style={{ fontSize: '1.2rem' }}>🖐️</span> Vận động tinh (Fine Motor)
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.motorFine.map((item, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* 3. Sensory & Cognitive */}
                                    <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b45309', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <span style={{ fontSize: '1.2rem' }}>🧠</span> Giác quan & Nhận thức
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.sensoryCognitive.map((item, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* 4. Language & Social */}
                                    <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #f1f5f9', boxShadow: 'var(--shadow-soft)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#be185d', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <span style={{ fontSize: '1.2rem' }}>💬</span> Giao tiếp & Cảm xúc
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.socialLanguage.map((item, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {/* Play Tips & Red Flags */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                                    {/* Play Tips */}
                                    <div style={{ background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', borderRadius: '22px', padding: '20px', border: '1.5px solid #ddd6fe' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#6d28d9', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <IoGameControllerOutline size={20} color="#7c3aed" /> Gợi ý trò chơi tương tác phát triển trí não
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.playTips.map((tip, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#4c1d95', lineHeight: 1.45 }}>{tip}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Red Flags */}
                                    <div style={{ background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', borderRadius: '22px', padding: '20px', border: '1.5px solid #fecdd3' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#be123c', fontWeight: 800, fontSize: '0.95rem', marginBottom: '12px' }}>
                                            <IoAlertCircleOutline size={20} color="#e11d48" /> Dấu hiệu cờ đỏ cần theo dõi (Red Flags)
                                        </div>
                                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {m.redFlags.map((flag, idx) => (
                                                <li key={idx} style={{ fontSize: '0.82rem', color: '#9f1239', lineHeight: 1.45 }}>{flag}</li>
                                            ))}
                                        </ul>
                                        <p style={{ margin: '12px 0 0 0', fontSize: '0.74rem', color: '#881337', fontStyle: 'italic', lineHeight: 1.4 }}>
                                            * Lưu ý: Mỗi bé có tốc độ phát triển riêng. Nếu bé xuất hiện từ 2 dấu hiệu trên hoặc ba mẹ cảm thấy lo lắng, hãy tham khảo ý kiến bác sĩ nhi khoa.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}

            <style jsx global>{`
                .journal-header-banner {
                    background: linear-gradient(135deg, #db2777 0%, #ec4899 100%);
                    color: white;
                    padding: 24px;
                    border-radius: 28px;
                    margin-bottom: 25px;
                    position: relative;
                    overflow: hidden;
                    box-shadow: 0 15px 35px -10px rgba(219, 39, 119, 0.4);
                }
                .journal-header-banner::before {
                    content: '';
                    position: absolute;
                    top: -50%; left: -50%; width: 200%;
                    height: 200%;
                    background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 60%);
                    pointer-events: none;
                }

                /* Tab Switching styles */
                .journal-tabs {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 24px;
                    border-bottom: 2px solid #f1f5f9;
                    padding-bottom: 8px;
                }
                .journal-tab-btn {
                    padding: 10px 20px;
                    border: none;
                    background: transparent;
                    color: #64748b;
                    font-size: 0.9rem;
                    font-weight: 700;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    border-radius: 12px;
                    transition: all 0.25s ease;
                }
                .journal-tab-btn:hover {
                    color: #db2777;
                    background: #fff1f2;
                }
                .journal-tab-btn.active {
                    color: #db2777;
                    background: #ffe4e6;
                }

                /* Gender selectors style */
                .gender-btn.boy.active {
                    border-color: #0284c7 !important;
                    background: #f0f9ff !important;
                    color: #0284c7 !important;
                    box-shadow: 0 4px 12px rgba(2, 132, 199, 0.08);
                }
                .gender-btn.girl.active {
                    border-color: #db2777 !important;
                    background: #fff1f2 !important;
                    color: #db2777 !important;
                    box-shadow: 0 4px 12px rgba(219, 39, 119, 0.08);
                }

                /* Multi-column grid for growth numbers */
                .growth-form-row {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
                    gap: 12px;
                }

                /* Visual Gauge ProgressBar */
                .gauge-container {
                    position: relative;
                    height: 12px;
                    width: 100%;
                    margin: 8px 0;
                }
                .gauge-track {
                    display: flex;
                    height: 100%;
                    width: 100%;
                    border-radius: 6px;
                    overflow: hidden;
                }
                .gauge-segment {
                    height: 100%;
                }
                .gauge-segment.red-low { width: 15%; background: #fee2e2; }
                .gauge-segment.amber-low { width: 20%; background: #fef3c7; }
                .gauge-segment.green-mid { width: 30%; background: #d1fae5; }
                .gauge-segment.blue-high { width: 20%; background: #dbeafe; }
                .gauge-segment.purple-high { width: 15%; background: #f3e8ff; }

                .gauge-marker {
                    position: absolute;
                    top: -4px;
                    width: 8px;
                    height: 20px;
                    border-radius: 4px;
                    border: 2px solid white;
                    box-shadow: 0 2px 5px rgba(0,0,0,0.25);
                    transform: translateX(-50%);
                    transition: left 0.35s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .gauge-labels {
                    display: flex;
                    justify-content: space-between;
                    font-size: 0.65rem;
                    color: #94a3b8;
                    font-weight: 700;
                    margin-top: 4px;
                }

                @media (max-width: 900px) {
                    .journal-layout-grid {
                        grid-template-columns: 1fr !important;
                    }
                    .growth-form-row {
                        grid-template-columns: 1fr !important;
                        gap: 16px;
                    }
                }
            `}</style>
        </div>
    );
}
