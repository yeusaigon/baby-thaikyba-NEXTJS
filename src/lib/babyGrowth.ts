export interface WHORecord {
    m3: number;   // 3rd percentile
    m15: number;  // 15th percentile
    m50: number;  // 50th percentile (Median)
    m85: number;  // 85th percentile
    m97: number;  // 97th percentile
}

export interface GrowthEntry {
    id: string;
    gender: 'boy' | 'girl';
    ageMonths: number;
    weight: number; // kg
    height: number; // cm
    headCircumference?: number; // cm
    measuredDate?: string; // YYYY-MM-DD
    timestamp: string;
    notes?: string;
    isBirthBaseline?: boolean;
}

export interface GrowthTimelinePoint extends GrowthEntry {
    dateStr: string; // YYYY-MM-DD
    displayDate: string; // dd/mm/yyyy
    shortDate: string; // dd/mm
    weightDeltaKg: number | null;
    heightDeltaCm: number | null;
}

export interface MotherWeightLog {
    id: string;
    type: 'weight';
    datetime: string; // YYYY-MM-DDTHH:mm or YYYY-MM-DD
    weightKg: number;
    notes?: string;
}

export interface PercentileAnalysis {
    percentileLabel: string;
    shortBadge: string;
    classColor: string;
    desc: string;
    positionPct: number;
}

// WHO Weight-for-age standards (0-24 months, kg)
export const WHO_WEIGHT_BOYS: Record<number, WHORecord> = {
    0: { m3: 2.5, m15: 2.9, m50: 3.3, m85: 3.9, m97: 4.4 },
    1: { m3: 3.4, m15: 3.9, m50: 4.5, m85: 5.1, m97: 5.8 },
    2: { m3: 4.3, m15: 4.9, m50: 5.6, m85: 6.3, m97: 7.1 },
    3: { m3: 5.0, m15: 5.7, m50: 6.4, m85: 7.2, m97: 8.0 },
    4: { m3: 5.6, m15: 6.3, m50: 7.0, m85: 7.8, m97: 8.7 },
    5: { m3: 6.0, m15: 6.8, m50: 7.5, m85: 8.4, m97: 9.3 },
    6: { m3: 6.4, m15: 7.1, m50: 7.9, m85: 8.8, m97: 9.8 },
    7: { m3: 6.7, m15: 7.4, m50: 8.3, m85: 9.2, m97: 10.3 },
    8: { m3: 6.9, m15: 7.7, m50: 8.6, m85: 9.6, m97: 10.7 },
    9: { m3: 7.1, m15: 8.0, m50: 8.9, m85: 9.9, m97: 11.0 },
    10: { m3: 7.4, m15: 8.2, m50: 9.2, m85: 10.2, m97: 11.4 },
    11: { m3: 7.6, m15: 8.4, m50: 9.4, m85: 10.5, m97: 11.7 },
    12: { m3: 7.8, m15: 8.6, m50: 9.6, m85: 10.8, m97: 12.0 },
    13: { m3: 8.0, m15: 8.8, m50: 9.9, m85: 11.0, m97: 12.3 },
    14: { m3: 8.2, m15: 9.0, m50: 10.1, m85: 11.3, m97: 12.6 },
    15: { m3: 8.4, m15: 9.2, m50: 10.3, m85: 11.5, m97: 12.8 },
    16: { m3: 8.5, m15: 9.4, m50: 10.5, m85: 11.7, m97: 13.1 },
    17: { m3: 8.7, m15: 9.6, m50: 10.7, m85: 12.0, m97: 13.4 },
    18: { m3: 8.9, m15: 9.8, m50: 10.9, m85: 12.2, m97: 13.6 },
    19: { m3: 9.0, m15: 10.0, m50: 11.1, m85: 12.5, m97: 13.9 },
    20: { m3: 9.2, m15: 10.1, m50: 11.3, m85: 12.7, m97: 14.2 },
    21: { m3: 9.4, m15: 10.3, m50: 11.5, m85: 12.9, m97: 14.4 },
    22: { m3: 9.5, m15: 10.5, m50: 11.8, m85: 13.2, m97: 14.7 },
    23: { m3: 9.7, m15: 10.7, m50: 12.0, m85: 13.4, m97: 15.0 },
    24: { m3: 9.8, m15: 10.8, m50: 12.2, m85: 13.6, m97: 15.2 },
};

export const WHO_WEIGHT_GIRLS: Record<number, WHORecord> = {
    0: { m3: 2.4, m15: 2.8, m50: 3.2, m85: 3.7, m97: 4.2 },
    1: { m3: 3.2, m15: 3.6, m50: 4.2, m85: 4.8, m97: 5.5 },
    2: { m3: 3.9, m15: 4.4, m50: 5.1, m85: 5.8, m97: 6.6 },
    3: { m3: 4.5, m15: 5.0, m50: 5.8, m85: 6.6, m97: 7.5 },
    4: { m3: 5.0, m15: 5.6, m50: 6.4, m85: 7.3, m97: 8.2 },
    5: { m3: 5.4, m15: 6.1, m50: 6.9, m85: 7.8, m97: 8.8 },
    6: { m3: 5.7, m15: 6.5, m50: 7.3, m85: 8.2, m97: 9.3 },
    7: { m3: 6.0, m15: 6.8, m50: 7.6, m85: 8.6, m97: 9.8 },
    8: { m3: 6.3, m15: 7.0, m50: 7.9, m85: 9.0, m97: 10.2 },
    9: { m3: 6.5, m15: 7.3, m50: 8.2, m85: 9.3, m97: 10.5 },
    10: { m3: 6.7, m15: 7.5, m50: 8.5, m85: 9.6, m97: 10.9 },
    11: { m3: 6.9, m15: 7.7, m50: 8.7, m85: 9.9, m97: 11.2 },
    12: { m3: 7.0, m15: 7.9, m50: 8.9, m85: 10.1, m97: 11.5 },
    13: { m3: 7.2, m15: 8.1, m50: 9.2, m85: 10.4, m97: 11.8 },
    14: { m3: 7.4, m15: 8.3, m50: 9.4, m85: 10.6, m97: 12.0 },
    15: { m3: 7.6, m15: 8.5, m50: 9.6, m85: 10.9, m97: 12.3 },
    16: { m3: 7.7, m15: 8.7, m50: 9.8, m85: 11.1, m97: 12.6 },
    17: { m3: 7.9, m15: 8.9, m50: 10.0, m85: 11.4, m97: 12.9 },
    18: { m3: 8.1, m15: 9.1, m50: 10.2, m85: 11.6, m97: 13.1 },
    19: { m3: 8.2, m15: 9.2, m50: 10.4, m85: 11.8, m97: 13.4 },
    20: { m3: 8.4, m15: 9.4, m50: 10.6, m85: 12.1, m97: 13.7 },
    21: { m3: 8.6, m15: 9.6, m50: 10.9, m85: 12.3, m97: 13.9 },
    22: { m3: 8.7, m15: 9.8, m50: 11.1, m85: 12.5, m97: 14.2 },
    23: { m3: 8.9, m15: 10.0, m50: 11.3, m85: 12.8, m97: 14.5 },
    24: { m3: 9.0, m15: 10.2, m50: 11.5, m85: 13.0, m97: 14.7 },
};

// WHO Length/Height-for-age standards (0-24 months, cm)
export const WHO_HEIGHT_BOYS: Record<number, WHORecord> = {
    0: { m3: 46.1, m15: 48.0, m50: 49.9, m85: 51.8, m97: 53.7 },
    1: { m3: 50.8, m15: 52.8, m50: 54.7, m85: 56.7, m97: 58.6 },
    2: { m3: 54.4, m15: 56.4, m50: 58.4, m85: 60.4, m97: 62.4 },
    3: { m3: 57.3, m15: 59.4, m50: 61.4, m85: 63.5, m97: 65.5 },
    4: { m3: 59.7, m15: 61.8, m50: 63.9, m85: 66.0, m97: 68.0 },
    5: { m3: 61.7, m15: 63.8, m50: 65.9, m85: 68.0, m97: 70.1 },
    6: { m3: 63.3, m15: 65.5, m50: 67.6, m85: 69.8, m97: 71.9 },
    7: { m3: 64.8, m15: 67.0, m50: 69.2, m85: 71.3, m97: 73.5 },
    8: { m3: 66.2, m15: 68.4, m50: 70.6, m85: 72.8, m97: 75.0 },
    9: { m3: 67.5, m15: 69.7, m50: 72.0, m85: 74.2, m97: 76.5 },
    10: { m3: 68.7, m15: 71.0, m50: 73.3, m85: 75.6, m97: 77.9 },
    11: { m3: 69.9, m15: 72.2, m50: 74.5, m85: 76.9, m97: 79.2 },
    12: { m3: 71.0, m15: 73.4, m50: 75.7, m85: 78.1, m97: 80.5 },
    13: { m3: 72.1, m15: 74.5, m50: 76.9, m85: 79.3, m97: 81.8 },
    14: { m3: 73.1, m15: 75.6, m50: 78.0, m85: 80.5, m97: 83.0 },
    15: { m3: 74.1, m15: 76.6, m50: 79.1, m85: 81.7, m97: 84.2 },
    16: { m3: 75.0, m15: 77.6, m50: 80.2, m85: 82.8, m97: 85.4 },
    17: { m3: 76.0, m15: 78.6, m50: 81.2, m85: 83.9, m97: 86.5 },
    18: { m3: 76.9, m15: 79.6, m50: 82.3, m85: 85.0, m97: 87.7 },
    19: { m3: 77.7, m15: 80.5, m50: 83.2, m85: 86.0, m97: 88.8 },
    20: { m3: 78.6, m15: 81.4, m50: 84.2, m85: 87.0, m97: 89.8 },
    21: { m3: 79.4, m15: 82.3, m50: 85.1, m85: 88.0, m97: 90.9 },
    22: { m3: 80.2, m15: 83.1, m50: 86.0, m85: 89.0, m97: 91.9 },
    23: { m3: 81.0, m15: 83.9, m50: 86.9, m85: 89.9, m97: 92.9 },
    24: { m3: 81.7, m15: 84.8, m50: 87.8, m85: 90.9, m97: 93.9 },
};

export const WHO_HEIGHT_GIRLS: Record<number, WHORecord> = {
    0: { m3: 45.4, m15: 47.3, m50: 49.1, m85: 51.0, m97: 52.9 },
    1: { m3: 49.8, m15: 51.7, m50: 53.7, m85: 55.6, m97: 57.6 },
    2: { m3: 53.0, m15: 55.0, m50: 57.1, m85: 59.1, m97: 61.1 },
    3: { m3: 55.6, m15: 57.7, m50: 59.8, m85: 61.9, m97: 64.0 },
    4: { m3: 57.8, m15: 59.9, m50: 62.1, m85: 64.3, m97: 66.4 },
    5: { m3: 59.6, m15: 61.8, m50: 64.0, m85: 66.2, m97: 68.5 },
    6: { m3: 61.2, m15: 63.5, m50: 65.7, m85: 68.0, m97: 70.3 },
    7: { m3: 62.7, m15: 65.0, m50: 67.3, m85: 69.6, m97: 71.9 },
    8: { m3: 64.0, m15: 66.4, m50: 68.7, m85: 71.1, m97: 73.5 },
    9: { m3: 65.3, m15: 67.7, m50: 70.1, m85: 72.6, m97: 75.0 },
    10: { m3: 66.5, m15: 69.0, m50: 71.5, m85: 74.0, m97: 76.4 },
    11: { m3: 67.7, m15: 70.2, m50: 72.8, m85: 75.3, m97: 77.8 },
    12: { m3: 68.9, m15: 71.4, m50: 74.0, m85: 76.6, m97: 79.2 },
    13: { m3: 70.0, m15: 72.6, m50: 75.2, m85: 77.8, m97: 80.5 },
    14: { m3: 71.0, m15: 73.7, m50: 76.4, m85: 79.1, m97: 81.7 },
    15: { m3: 72.0, m15: 74.8, m50: 77.5, m85: 80.2, m97: 83.0 },
    16: { m3: 73.0, m15: 75.8, m50: 78.6, m85: 81.4, m97: 84.2 },
    17: { m3: 74.0, m15: 76.8, m50: 79.7, m85: 82.5, m97: 85.4 },
    18: { m3: 74.9, m15: 77.8, m50: 80.7, m85: 83.6, m97: 86.5 },
    19: { m3: 75.8, m15: 78.8, m50: 81.7, m85: 84.7, m97: 87.6 },
    20: { m3: 76.7, m15: 79.7, m50: 82.7, m85: 85.7, m97: 88.7 },
    21: { m3: 77.5, m15: 80.6, m50: 83.7, m85: 86.7, m97: 89.8 },
    22: { m3: 78.4, m15: 81.5, m50: 84.6, m85: 87.7, m97: 90.8 },
    23: { m3: 79.2, m15: 82.3, m50: 85.5, m85: 88.7, m97: 91.9 },
    24: { m3: 80.0, m15: 83.2, m50: 86.4, m85: 89.6, m97: 92.9 },
};

export function normalizeBabyGender(gender?: string): 'boy' | 'girl' {
    if (gender === 'boy' || gender === 'male') return 'boy';
    return 'girl';
}

export function getTodayLocalDateStr(): string {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function getEntryDateStr(entry: Pick<GrowthEntry, 'measuredDate' | 'timestamp'>): string {
    if (entry.measuredDate && /^\d{4}-\d{2}-\d{2}$/.test(entry.measuredDate)) {
        return entry.measuredDate;
    }
    if (entry.timestamp) {
        const d = new Date(entry.timestamp);
        if (!Number.isNaN(d.getTime())) {
            return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        }
    }
    return getTodayLocalDateStr();
}

export function formatDateVi(dateStr: string): string {
    if (!dateStr || !dateStr.includes('-')) return '--/--/----';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}

export function formatShortDateVi(dateStr: string): string {
    if (!dateStr || !dateStr.includes('-')) return '--/--';
    const [, m, d] = dateStr.split('-');
    return `${d}/${m}`;
}

/**
 * Compute baby's age in months (clamped 0..24) at a specific measurement date.
 */
export function computeAgeMonthsAtDate(dob?: string, measureDateStr?: string): number {
    if (!dob || !measureDateStr) return 0;
    const birth = new Date(dob + 'T00:00:00');
    const measure = new Date(measureDateStr + 'T00:00:00');
    if (Number.isNaN(birth.getTime()) || Number.isNaN(measure.getTime())) return 0;
    const diffDays = Math.max(0, Math.floor((measure.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24)));
    const approxMonths = Math.round((diffDays / 30.4375) * 10) / 10;
    return Math.min(24, Math.max(0, Math.round(approxMonths)));
}

export function getWhoReference(
    gender: 'boy' | 'girl',
    ageMonths: number,
    metric: 'weight' | 'height'
): WHORecord {
    const table =
        metric === 'weight'
            ? gender === 'boy'
                ? WHO_WEIGHT_BOYS
                : WHO_WEIGHT_GIRLS
            : gender === 'boy'
              ? WHO_HEIGHT_BOYS
              : WHO_HEIGHT_GIRLS;
    const clamped = Math.min(24, Math.max(0, ageMonths));
    const lower = Math.floor(clamped);
    const upper = Math.min(24, Math.ceil(clamped));
    if (lower === upper) return table[lower];
    const ratio = clamped - lower;
    const a = table[lower];
    const b = table[upper];
    return {
        m3: Number((a.m3 + (b.m3 - a.m3) * ratio).toFixed(2)),
        m15: Number((a.m15 + (b.m15 - a.m15) * ratio).toFixed(2)),
        m50: Number((a.m50 + (b.m50 - a.m50) * ratio).toFixed(2)),
        m85: Number((a.m85 + (b.m85 - a.m85) * ratio).toFixed(2)),
        m97: Number((a.m97 + (b.m97 - a.m97) * ratio).toFixed(2)),
    };
}

export const analyzePercentile = (
    value: number,
    ref: WHORecord,
    type: 'weight' | 'height'
): PercentileAnalysis => {
    if (value <= ref.m3) {
        return {
            percentileLabel: 'Dưới 3rd (Cảnh báo đỏ ⚠️)',
            shortBadge: '< 3rd',
            classColor: '#ef4444',
            desc:
                type === 'weight'
                    ? 'Bé đang có nguy cơ nhẹ cân/suy dinh dưỡng. Mẹ nên theo dõi sát hoặc tham khảo ý kiến bác sĩ nhi khoa.'
                    : 'Chiều cao bé đang thấp hơn nhiều so với chuẩn. Cần kiểm tra chế độ dinh dưỡng và vitamin D3.',
            positionPct: Math.max(5, (value / ref.m3) * 15),
        };
    }
    if (value <= ref.m15) {
        return {
            percentileLabel: '3rd - 15th (Cận dưới 📉)',
            shortBadge: '3rd-15th',
            classColor: '#f59e0b',
            desc:
                type === 'weight'
                    ? 'Bé hơi nhẹ cân so với trung bình. Mẹ chú ý tăng cường cữ bú hoặc dinh dưỡng bổ sung.'
                    : 'Chiều cao bé ở giới hạn dưới. Chú ý bổ sung vitamin D3 K2 và vận động.',
            positionPct: 15 + ((value - ref.m3) / Math.max(0.01, ref.m15 - ref.m3)) * 20,
        };
    }
    if (value <= ref.m85) {
        return {
            percentileLabel: '15th - 85th (Đạt chuẩn WHO ✅)',
            shortBadge: 'Chuẩn WHO',
            classColor: '#10b981',
            desc: 'Chỉ số của bé nằm trong khoảng phát triển khỏe mạnh chuẩn WHO. Mẹ tiếp tục duy trì nhé!',
            positionPct: 35 + ((value - ref.m15) / Math.max(0.01, ref.m85 - ref.m15)) * 30,
        };
    }
    if (value <= ref.m97) {
        return {
            percentileLabel: '85th - 97th (Cận trên 📈)',
            shortBadge: '85th-97th',
            classColor: '#3b82f6',
            desc:
                type === 'weight'
                    ? 'Bé trộm vía phát triển tốt ở ngưỡng trên chuẩn WHO.'
                    : 'Bé phát triển chiều cao vượt trội so với trung bình.',
            positionPct: 65 + ((value - ref.m85) / Math.max(0.01, ref.m97 - ref.m85)) * 20,
        };
    }
    return {
        percentileLabel: 'Trên 97th (Vượt chuẩn ⚠️)',
        shortBadge: '> 97th',
        classColor: '#a855f7',
        desc:
            type === 'weight'
                ? 'Cân nặng vượt ngưỡng 97th. Mẹ theo dõi cân đối dinh dưỡng và vận động cho bé.'
                : 'Chiều cao của bé vượt trội trên mức 97th.',
        positionPct: Math.min(95, 85 + ((value - ref.m97) / Math.max(0.01, ref.m97)) * 15),
    };
};

export function formatWeightKgDisplay(kg: number | null | undefined): string {
    if (kg === null || kg === undefined || !Number.isFinite(kg)) return '--';
    return `${Number(kg.toFixed(2))} kg`;
}

export function formatSignedWeightDelta(deltaKg: number | null | undefined): string {
    if (deltaKg === null || deltaKg === undefined || !Number.isFinite(deltaKg)) return '--';
    if (Math.abs(deltaKg) < 0.001) return '0 g';
    const sign = deltaKg > 0 ? '+' : '-';
    const absKg = Math.abs(deltaKg);
    if (absKg < 1) {
        return `${sign}${Math.round(absKg * 1000)} g`;
    }
    return `${sign}${Number(absKg.toFixed(2))} kg`;
}

export function formatSignedCmDelta(deltaCm: number | null | undefined): string {
    if (deltaCm === null || deltaCm === undefined || !Number.isFinite(deltaCm)) return '--';
    if (Math.abs(deltaCm) < 0.05) return '0 cm';
    const sign = deltaCm > 0 ? '+' : '-';
    return `${sign}${Number(Math.abs(deltaCm).toFixed(1))} cm`;
}

export interface BabyInfoMinimal {
    dob?: string;
    gender?: string;
    birthWeight?: number | string;
    birthHeight?: number | string;
    birthHeadCircumference?: number | string;
}

/**
 * Build chronological growth timeline with optional birth baseline & deltas between points.
 */
export function buildGrowthTimeline(
    entries: GrowthEntry[],
    babyInfo?: BabyInfoMinimal | null
): GrowthTimelinePoint[] {
    const normalizedEntries = entries.map((e) => {
        const dateStr = getEntryDateStr(e);
        return {
            ...e,
            gender: normalizeBabyGender(e.gender),
            weight: Number(e.weight) || 0,
            height: Number(e.height) || 0,
            dateStr,
        };
    });

    const birthWGrams = Number(babyInfo?.birthWeight) || 0;
    const birthWKg = birthWGrams > 0 ? (birthWGrams > 20 ? birthWGrams / 1000 : birthWGrams) : 0;
    const birthH = Number(babyInfo?.birthHeight) || 0;
    const birthHead = Number(babyInfo?.birthHeadCircumference) || 0;

    if (babyInfo?.dob && (birthWKg > 0 || birthH > 0)) {
        const hasBirthEntry = normalizedEntries.some(
            (e) => e.dateStr === babyInfo.dob || e.ageMonths === 0
        );
        if (!hasBirthEntry) {
            normalizedEntries.push({
                id: '__birth_baseline__',
                gender: normalizeBabyGender(babyInfo.gender),
                ageMonths: 0,
                weight: Number(birthWKg.toFixed(2)),
                height: Number(birthH.toFixed(1)),
                headCircumference: birthHead > 0 ? birthHead : undefined,
                measuredDate: babyInfo.dob,
                timestamp: `${babyInfo.dob}T00:00:00.000Z`,
                notes: 'Chỉ số lúc bé chào đời (từ Hồ sơ)',
                dateStr: babyInfo.dob,
                isBirthBaseline: true,
            });
        }
    }

    normalizedEntries.sort((a, b) => {
        const byDate = a.dateStr.localeCompare(b.dateStr);
        if (byDate !== 0) return byDate;
        return (a.timestamp || '').localeCompare(b.timestamp || '');
    });

    return normalizedEntries.map((item, idx) => {
        const prev = idx > 0 ? normalizedEntries[idx - 1] : null;
        const weightDeltaKg =
            prev && item.weight > 0 && prev.weight > 0 ? item.weight - prev.weight : null;
        const heightDeltaCm =
            prev && item.height > 0 && prev.height > 0 ? item.height - prev.height : null;

        return {
            ...item,
            displayDate: formatDateVi(item.dateStr),
            shortDate: formatShortDateVi(item.dateStr),
            weightDeltaKg,
            heightDeltaCm,
        };
    });
}
