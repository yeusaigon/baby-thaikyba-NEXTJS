'use client';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import Link from 'next/link';
import { 
    IoHomeOutline, IoSettingsOutline, IoClipboardOutline, 
    IoCalendarOutline, IoRestaurantOutline, IoImagesOutline, 
    IoBriefcaseOutline, IoBookOutline, IoMusicalNotesOutline, 
    IoShieldHalfOutline, IoHelpOutline, IoLogOutOutline, 
    IoPersonOutline, IoFlowerOutline, IoCloseOutline,
    IoMedicalOutline, IoHeartOutline, IoWalletOutline, IoAppsOutline,
    IoPulseOutline, IoFootstepsOutline, IoWarningOutline, IoPeopleOutline
} from 'react-icons/io5';

export type AppMode = 'pregnancy' | 'postpartum';

export interface MenuDef {
    id: string;
    label: string;
    postpartumLabel?: string;
    icon: string;
    color: string;
    target: string;
    group: 'system' | 'health' | 'tool' | 'knowledge';
    modes?: AppMode[];
    searchConfigs?: any[];
}

// Define MENU DEFS
export const MENU_DEFS: MenuDef[] = [
    { id: 'home', label: 'Trang chủ', icon: 'home-outline', color: '#0d9488', target: '/admin', group: 'system' },
    { id: 'settings', label: 'Cài đặt', icon: 'settings-outline', color: '#64748b', target: '/admin/settings', group: 'system' },
    { id: 'dongbo', label: 'Đồng bộ gia đình', icon: 'people-outline', color: '#10b981', target: '/admin/dong-bo', group: 'system' },
    { 
        id: 'sokham', 
        label: 'Sổ khám bệnh', 
        postpartumLabel: 'Sổ khám mẹ & bé',
        icon: 'clipboard-outline', 
        color: '#10b981', 
        target: '/admin/sokhambenh', 
        group: 'health',
        searchConfigs: [
            { type: 'firestore', collectionName: 'visits', fields: ['notes', 'doctor', 'address', 'babyWeight', 'weight'], titleField: 'notes', descField: 'doctor', dateField: 'date' }
        ]
    },
    { id: 'toancanh', label: 'Toàn cảnh mẹ bầu', icon: 'clipboard-outline', color: '#ec4899', target: '/admin/toan-canh', group: 'health', modes: ['pregnancy'] },
    { 
        id: 'dinhduong', 
        label: 'Dinh dưỡng', 
        postpartumLabel: 'Dinh dưỡng & Lợi sữa',
        icon: 'restaurant-outline', 
        color: '#f97316', 
        target: '/admin/dinh-duong', 
        group: 'health',
        searchConfigs: [
            { type: 'static', staticKey: 'FOOD_DB', fields: ['name', 'desc'], titleField: 'name', descField: 'desc' },
            { type: 'firestore', collectionName: 'nutrition_diary', fields: ['content'], titleField: 'content', descField: 'calories', dateField: 'datetime' }
        ]
    },
    { 
        id: 'suckhoe', 
        label: 'Theo dõi sức khỏe', 
        icon: 'pulse-outline', 
        color: '#06b6d4', 
        target: '/admin/suc-khoe', 
        group: 'health',
        searchConfigs: [
            { type: 'firestore', collectionName: 'health_vitals', fields: ['notes', 'systolic', 'diastolic', 'glucose', 'value', 'type'], titleField: 'type', descField: 'notes', dateField: 'datetime' }
        ]
    },
    { 
        id: 'album', 
        label: 'Album ảnh', 
        icon: 'images-outline', 
        color: '#8b5cf6', 
        target: '/admin/album', 
        group: 'tool',
        searchConfigs: [
            { type: 'firestore', collectionName: 'photos', fields: ['caption'], titleField: 'caption', dateField: 'date' },
            { type: 'firestore', collectionName: 'videos', fields: ['title', 'notes'], titleField: 'title', descField: 'notes', dateField: 'date' }
        ]
    },
    { 
        id: 'chuanbi', 
        label: 'Đồ đi sinh', 
        icon: 'briefcase-outline', 
        color: '#f59e0b', 
        target: '/admin/chuan-bi-di-sinh', 
        group: 'tool',
        modes: ['pregnancy'],
        searchConfigs: [
            { type: 'firestore', collectionName: 'checklist_hospital', fields: ['name'], titleField: 'name' }
        ]
    },
    { 
        id: 'tiemchung', 
        label: 'Tiêm chủng', 
        icon: 'medical-outline', 
        color: '#10b981', 
        target: '/admin/tiem-chung', 
        group: 'tool',
        searchConfigs: [
            { type: 'firestore', collectionName: 'immunizations', fields: ['vaccineName', 'notes', 'location'], titleField: 'vaccineName', descField: 'notes', dateField: 'date' }
        ]
    },
    { 
        id: 'nhatkybe', 
        label: 'Nhật ký bé', 
        icon: 'heart-outline', 
        color: '#ec4899', 
        target: '/admin/nhat-ky-be', 
        group: 'tool',
        searchConfigs: [
            { type: 'firestore', collectionName: 'baby_journal', fields: ['title', 'content'], titleField: 'title', descField: 'content', dateField: 'date' }
        ]
    },
    { 
        id: 'taichinh', 
        label: 'Tài chính', 
        icon: 'wallet-outline', 
        color: '#f59e0b', 
        target: '/admin/tai-chinh', 
        group: 'tool',
        searchConfigs: [
            { type: 'firestore', collectionName: 'maternity_finance', fields: ['notes'], titleField: 'notes', descField: 'notes', dateField: 'date' }
        ]
    },
    { 
        id: 'cudongthai', 
        label: 'Cử động thai', 
        icon: 'footsteps-outline', 
        color: '#db2777', 
        target: '/admin/cu-dong-thai', 
        group: 'tool',
        modes: ['pregnancy'],
        searchConfigs: [
            { type: 'firestore', collectionName: 'baby_kicks', fields: ['notes'], titleField: 'notes', descField: 'notes', dateField: 'startTime' }
        ]
    },
    { id: 'thaigiao', label: 'Thai giáo', icon: 'musical-notes-outline', color: '#db2777', target: '/admin/thai-giao', group: 'knowledge', modes: ['pregnancy'] },
    { 
        id: 'kiengky', 
        label: 'Kiêng kỵ', 
        icon: 'shield-half-outline', 
        color: '#ef4444', 
        target: '/admin/kieng-ky', 
        group: 'knowledge',
        modes: ['pregnancy'],
        searchConfigs: [
            { type: 'static', staticKey: 'PRECAUTIONS_DATA', fields: ['title', 'description', 'folkBelief', 'scienceExplain'], titleField: 'title', descField: 'description' }
        ]
    },
    { id: 'canhbao', label: 'Cảnh báo đỏ', icon: 'warning-outline', color: '#ef4444', target: '/admin/canh-bao', group: 'knowledge' }
];

export const isMenuVisibleInMode = (item: MenuDef, mode: AppMode = 'pregnancy'): boolean => {
    if (!item.modes || item.modes.length === 0) return true;
    return item.modes.includes(mode);
};

export const getMenuLabelForMode = (item: MenuDef, mode: AppMode = 'pregnancy'): string => {
    if (mode === 'postpartum' && item.postpartumLabel) return item.postpartumLabel;
    return item.label;
};

export const DEFAULT_MENU_IDS = ['home', 'toancanh', 'album', 'sokham', 'chuanbi', 'settings', 'tiemchung', 'nhatkybe', 'taichinh', 'suckhoe', 'cudongthai', 'canhbao', 'dongbo'];

const getMenuIcon = (iconName: string, color: string, size = 22) => {
    switch (iconName) {
        case 'home-outline': return <IoHomeOutline size={size} color={color} />;
        case 'settings-outline': return <IoSettingsOutline size={size} color={color} />;
        case 'clipboard-outline': return <IoClipboardOutline size={size} color={color} />;
        case 'calendar-outline': return <IoCalendarOutline size={size} color={color} />;
        case 'restaurant-outline': return <IoRestaurantOutline size={size} color={color} />;
        case 'images-outline': return <IoImagesOutline size={size} color={color} />;
        case 'briefcase-outline': return <IoBriefcaseOutline size={size} color={color} />;
        case 'book-outline': return <IoBookOutline size={size} color={color} />;
        case 'musical-notes-outline': return <IoMusicalNotesOutline size={size} color={color} />;
        case 'shield-half-outline': return <IoShieldHalfOutline size={size} color={color} />;
        case 'medical-outline': return <IoMedicalOutline size={size} color={color} />;
        case 'heart-outline': return <IoHeartOutline size={size} color={color} />;
        case 'wallet-outline': return <IoWalletOutline size={size} color={color} />;
        case 'pulse-outline': return <IoPulseOutline size={size} color={color} />;
        case 'footsteps-outline': return <IoFootstepsOutline size={size} color={color} />;
        case 'warning-outline': return <IoWarningOutline size={size} color={color} />;
        case 'people-outline': return <IoPeopleOutline size={size} color={color} />;
        default: return <IoHelpOutline size={size} color={color} />;
    }
};

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [profile, setProfile] = useState<any>({});
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        let unsubscribeProfile: (() => void) | null = null;

        const unsubscribeAuth = auth.onAuthStateChanged((currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                unsubscribeProfile = onSnapshot(doc(db, "users", currentUser.uid, "settings", "profile"), (d) => {
                    if (d.exists()) {
                        setProfile(d.data());
                    }
                });
            } else {
                setUser(null);
                setProfile({});
                if (unsubscribeProfile) {
                    unsubscribeProfile();
                    unsubscribeProfile = null;
                }
            }
        });

        return () => {
            unsubscribeAuth();
            if (unsubscribeProfile) unsubscribeProfile();
        };
    }, []);

    const appMode: AppMode = profile.appMode === 'postpartum' ? 'postpartum' : 'pregnancy';
    const menuConfig = profile.menuConfig || DEFAULT_MENU_IDS;

    // Filter menu items by mode + user menuConfig (exclude settings as it is static at the end, and keep home at the top if enabled)
    const homeEnabled = menuConfig.includes('home');
    const homeItem = MENU_DEFS.find(item => item.id === 'home');

    const sortedDynamicItems = MENU_DEFS.filter(item => 
        menuConfig.includes(item.id) &&
        item.id !== 'settings' &&
        item.id !== 'home' &&
        isMenuVisibleInMode(item, appMode)
    ).sort((a, b) => getMenuLabelForMode(a, appMode).localeCompare(getMenuLabelForMode(b, appMode), 'vi'));

    const dynamicItems = homeEnabled && homeItem ? [homeItem, ...sortedDynamicItems] : sortedDynamicItems;

    const handleLogout = () => {
        if (confirm("Bạn có chắc chắn muốn đăng xuất không?")) {
            signOut(auth).then(() => {
                router.replace('/');
                onClose();
            });
        }
    };

    return (
        <div id="drawer-container">
            {/* Overlay */}
            <div 
                id="menu-overlay" 
                className={`menu-overlay ${isOpen ? 'open' : ''}`} 
                onClick={onClose}
                style={{
                    position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.24)',
                    backdropFilter: 'blur(3px)',
                    WebkitBackdropFilter: 'blur(3px)',
                    zIndex: 99, opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'all' : 'none',
                    transition: 'opacity 0.3s ease'
                }}
            />

            {/* Side Menu */}
            <div 
                id="side-menu" 
                className={`side-menu ${isOpen ? 'open' : ''}`}
                style={{
                    position: 'fixed', top: 0, left: 0, bottom: 0, width: '280px',
                    background: 'linear-gradient(180deg, #fff7fb 0%, #ffffff 44%, #f0fdfa 100%)',
                    zIndex: 100,
                    boxShadow: '14px 0 42px rgba(236, 72, 153, 0.12)',
                    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
                    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex', flexDirection: 'column'
                }}
            >


                {/* Header (Logo & Brand only) */}
                <div className="menu-header" style={{
                    padding: '30px 20px 20px 20px', 
                    background: 'linear-gradient(135deg, #fff1f7 0%, #ffffff 46%, #e9fbf7 100%)', 
                    borderTopRightRadius: '24px',
                    borderBottom: '1px solid rgba(251, 207, 232, 0.7)',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    {/* Close button inside sidebar */}
                    <button
                        onClick={onClose}
                        className="side-menu-close-btn"
                        style={{
                            position: 'absolute',
                            top: '16px',
                            right: '16px',
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'rgba(255, 255, 255, 0.85)',
                            backdropFilter: 'blur(8px)',
                            WebkitBackdropFilter: 'blur(8px)',
                            border: '1px solid rgba(13, 148, 136, 0.2)',
                            boxShadow: '0 4px 12px rgba(13, 148, 136, 0.08)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#0d9488',
                            cursor: 'pointer',
                            zIndex: 10,
                            transition: 'all 0.25s ease'
                        }}
                        onMouseOver={(e) => {
                            e.currentTarget.style.background = '#0d9488';
                            e.currentTarget.style.color = 'white';
                            e.currentTarget.style.borderColor = '#0d9488';
                        }}
                        onMouseOut={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.85)';
                            e.currentTarget.style.color = '#0d9488';
                            e.currentTarget.style.borderColor = 'rgba(13, 148, 136, 0.2)';
                        }}
                    >
                        <IoCloseOutline size={20} />
                    </button>

                    <IoFlowerOutline style={{
                        position: 'absolute', top: '-20px', right: '-20px', 
                        fontSize: '150px', color: '#f9a8d4', opacity: 0.18, pointerEvents: 'none'
                    }} />
                    
                    {/* Logo & Brand */}
                    <Link 
                        href="/admin" 
                        replace
                        onClick={onClose}
                        style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative', zIndex: 2, textDecoration: 'none' }}
                    >
                        <img 
                            src="/logo.png" 
                            width="44" 
                            height="44"
                            style={{ borderRadius: '12px', boxShadow: 'var(--shadow-soft)', objectFit: 'cover' }}
                            alt="Logo"
                        />
                        <div style={{ fontWeight: 900, fontSize: '1.35rem', color: '#0d9488' }}>
                            {appMode === 'postpartum' ? (
                                <>Nuôi<span style={{ color: '#ec4899' }}>Con</span></>
                            ) : (
                                <>ThaiKy<span style={{ color: '#f97316' }}>Pro</span></>
                            )}
                        </div>
                    </Link>
                </div>

                {/* Menu list */}
                <div id="drawer-list" className="menu-list" style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '15px 10px',
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.64) 0%, rgba(240, 253, 250, 0.38) 100%)'
                }}>

                    {/* Dynamic configured pages */}
                    {dynamicItems.map(item => {
                        const isActive = pathname === item.target;
                        return (
                            <Link 
                                href={item.target} 
                                replace
                                key={item.id} 
                                onClick={onClose} 
                                className={`menu-item-link ${isActive ? 'active' : ''}`} 
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
                                    borderRadius: '14px', textDecoration: 'none', color: isActive ? '#0f766e' : '#64748b',
                                    fontWeight: isActive ? 800 : 600,
                                    background: isActive ? 'linear-gradient(135deg, rgba(255, 241, 242, 0.9) 0%, rgba(240, 253, 250, 0.95) 100%)' : 'transparent',
                                    border: isActive ? '1px solid rgba(251, 207, 232, 0.72)' : '1px solid transparent',
                                    boxShadow: isActive ? '0 8px 18px rgba(13, 148, 136, 0.08)' : 'none',
                                    marginBottom: '5px',
                                    transition: 'background 0.2s ease, color 0.2s ease, transform 0.2s ease'
                                }}
                            >
                                {getMenuIcon(item.icon, isActive ? item.color : '#64748b')}
                                {getMenuLabelForMode(item, appMode)}
                            </Link>
                        );
                    })}

                    <div style={{ height: '1px', background: 'linear-gradient(90deg, transparent, rgba(251, 207, 232, 0.75), transparent)', margin: '10px 0' }} />

                    {/* All Apps Link */}
                    <Link 
                        href="/admin/ung-dung" 
                        replace
                        onClick={onClose} 
                        className={`menu-item-link ${pathname === '/admin/ung-dung' ? 'active' : ''}`} 
                        style={{
                            display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
                            borderRadius: '14px', textDecoration: 'none', color: pathname === '/admin/ung-dung' ? '#0f766e' : '#64748b',
                            fontWeight: pathname === '/admin/ung-dung' ? 800 : 600,
                            background: pathname === '/admin/ung-dung' ? 'linear-gradient(135deg, rgba(255, 241, 242, 0.9) 0%, rgba(240, 253, 250, 0.95) 100%)' : 'transparent',
                            border: pathname === '/admin/ung-dung' ? '1px solid rgba(251, 207, 232, 0.72)' : '1px solid transparent',
                            boxShadow: pathname === '/admin/ung-dung' ? '0 8px 18px rgba(13, 148, 136, 0.08)' : 'none',
                            marginBottom: '5px'
                        }}
                    >
                        <IoAppsOutline size={22} color={pathname === '/admin/ung-dung' ? '#6366f1' : '#64748b'} />
                        Tất cả ứng dụng
                    </Link>

                    {/* Fixed Settings link */}
                    <Link 
                        href="/admin/settings" 
                        replace
                        onClick={onClose} 
                        className={`menu-item-link ${pathname === '/admin/settings' ? 'active' : ''}`} 
                        style={{
                            display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
                            borderRadius: '14px', textDecoration: 'none', color: pathname === '/admin/settings' ? '#0f766e' : '#64748b',
                            fontWeight: pathname === '/admin/settings' ? 800 : 600,
                            background: pathname === '/admin/settings' ? 'linear-gradient(135deg, rgba(255, 241, 242, 0.9) 0%, rgba(240, 253, 250, 0.95) 100%)' : 'transparent',
                            border: pathname === '/admin/settings' ? '1px solid rgba(251, 207, 232, 0.72)' : '1px solid transparent',
                            boxShadow: pathname === '/admin/settings' ? '0 8px 18px rgba(13, 148, 136, 0.08)' : 'none',
                            marginBottom: '5px'
                        }}
                    >
                        <IoSettingsOutline size={22} color={pathname === '/admin/settings' ? '#64748b' : '#64748b'} />
                        Cài đặt
                    </Link>
                </div>

                {/* Footer (User session & Logout) */}
                <div className="menu-footer" style={{ 
                    padding: '20px', 
                    borderTop: '1px solid rgba(251, 207, 232, 0.55)', 
                    background: 'rgba(255, 247, 251, 0.74)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                }}>
                    {/* Logout Button */}
                    <button 
                        onClick={handleLogout} 
                        style={{
                            width: '100%',
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '10px', 
                            background: '#fff1f2', 
                            color: '#e11d48',
                            border: 'none', 
                            fontWeight: 700, 
                            borderRadius: '12px', 
                            cursor: 'pointer',
                            fontSize: '0.85rem', 
                            boxShadow: '0 2px 6px rgba(225,29,72,0.06)',
                            transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.background = '#ffe4e6'}
                        onMouseOut={(e) => e.currentTarget.style.background = '#fff1f2'}
                    >
                        <IoLogOutOutline size={16} /> Đăng xuất
                    </button>
                    
                    {/* Email & Copyright info */}
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, wordBreak: 'break-all' }}>
                            {user?.email || ''}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 500, marginTop: '2px' }}>
                            © {new Date().getFullYear()} Phan Minh Trí • All Rights Reserved
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
