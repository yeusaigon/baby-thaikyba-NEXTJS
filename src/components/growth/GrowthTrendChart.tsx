'use client';

import { useId, useState } from 'react';
import { IoAddOutline, IoScaleOutline, IoTrendingUpOutline } from 'react-icons/io5';
import {
    GrowthTimelinePoint,
    getWhoReference,
    normalizeBabyGender,
} from '@/lib/babyGrowth';

interface GrowthTrendChartProps {
    timeline: GrowthTimelinePoint[];
    babyGender?: string;
    compact?: boolean;
    onQuickAdd?: () => void;
}

export default function GrowthTrendChart({
    timeline,
    babyGender,
    compact = false,
    onQuickAdd,
}: GrowthTrendChartProps) {
    const [metric, setMetric] = useState<'weight' | 'height'>('weight');
    const titleId = useId();
    const gender = normalizeBabyGender(babyGender);

    const validPoints = timeline.filter((pt) =>
        metric === 'weight' ? pt.weight > 0 : pt.height > 0
    );

    const width = 520;
    const height = compact ? 185 : 225;
    const padLeft = 42;
    const padRight = 22;
    const padTop = 22;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const latestPt = validPoints[validPoints.length - 1] || null;

    const renderChartContent = () => {
        if (validPoints.length === 0) {
            return (
                <div
                    style={{
                        background: '#f8fafc',
                        border: '1.5px dashed #cbd5e1',
                        borderRadius: '18px',
                        padding: compact ? '20px 16px' : '28px 20px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '10px',
                    }}
                >
                    <IoTrendingUpOutline size={28} color="#94a3b8" aria-hidden="true" />
                    <div style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 600 }}>
                        Chưa có dữ liệu {metric === 'weight' ? 'cân nặng' : 'chiều cao'} theo thời gian.
                    </div>
                    {onQuickAdd && (
                        <button
                            type="button"
                            onClick={onQuickAdd}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                minHeight: '44px',
                                padding: '8px 16px',
                                borderRadius: '12px',
                                border: 'none',
                                background: '#0d9488',
                                color: 'white',
                                fontWeight: 700,
                                fontSize: '0.84rem',
                                cursor: 'pointer',
                            }}
                        >
                            <IoAddOutline size={18} aria-hidden="true" /> Ghi số đo đầu tiên
                        </button>
                    )}
                </div>
            );
        }

        const refs = validPoints.map((pt) => getWhoReference(gender, pt.ageMonths, metric));
        const actualValues = validPoints.map((pt) => (metric === 'weight' ? pt.weight : pt.height));
        const allValues = [
            ...actualValues,
            ...refs.map((r) => r.m15),
            ...refs.map((r) => r.m85),
        ];

        const rawMin = Math.min(...allValues);
        const rawMax = Math.max(...allValues);
        const paddingVal = metric === 'weight' ? Math.max(0.5, (rawMax - rawMin) * 0.18) : Math.max(2, (rawMax - rawMin) * 0.18);
        const minY = Math.max(0, rawMin - paddingVal);
        const maxY = rawMax + paddingVal;
        const rangeY = Math.max(0.1, maxY - minY);

        const getX = (idx: number) => {
            if (validPoints.length === 1) return padLeft + plotW / 2;
            return padLeft + (idx * plotW) / (validPoints.length - 1);
        };
        const getY = (val: number) => padTop + plotH - ((val - minY) * plotH) / rangeY;

        const actualPolyline = validPoints
            .map((pt, i) => `${getX(i)},${getY(metric === 'weight' ? pt.weight : pt.height)}`)
            .join(' ');

        const medianPolyline = refs
            .map((r, i) => `${getX(i)},${getY(r.m50)}`)
            .join(' ');

        const bandPolygon =
            validPoints.length >= 2
                ? [
                      ...refs.map((r, i) => `${getX(i)},${getY(r.m85)}`),
                      ...[...refs].reverse().map((r, revI) => {
                          const origI = refs.length - 1 - revI;
                          return `${getX(origI)},${getY(r.m15)}`;
                      }),
                  ].join(' ')
                : '';

        const yTicks = [minY, minY + rangeY / 2, maxY];
        const lineColor = metric === 'weight' ? '#db2777' : '#0284c7';
        const labelStep = validPoints.length > 7 ? Math.ceil(validPoints.length / 6) : 1;

        return (
            <div
                tabIndex={0}
                role="region"
                aria-labelledby={titleId}
                style={{
                    background: '#f8fafc',
                    borderRadius: '18px',
                    padding: '14px 12px 10px',
                    border: '1px solid #e2e8f0',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#64748b',
                        marginBottom: '6px',
                        paddingInline: '4px',
                    }}
                >
                    <span id={titleId}>
                        Diễn biến {metric === 'weight' ? 'cân nặng (kg)' : 'chiều cao (cm)'} theo thời gian
                    </span>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <span style={{ color: lineColor }}>● Thực tế của bé</span>
                        <span style={{ color: '#10b981' }}>--- Chuẩn WHO (50th & 15th-85th)</span>
                    </div>
                </div>

                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    width="100%"
                    height="auto"
                    style={{ display: 'block', overflow: 'visible' }}
                    aria-label={`Biểu đồ ${metric === 'weight' ? 'cân nặng' : 'chiều cao'} của bé theo thời gian`}
                >
                    {/* Horizontal Grid & Y Axis Ticks */}
                    {yTicks.map((tick, idx) => {
                        const y = getY(tick);
                        return (
                            <g key={idx}>
                                <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={width - padRight}
                                    y2={y}
                                    stroke="#e2e8f0"
                                    strokeDasharray="3 3"
                                />
                                <text
                                    x={padLeft - 6}
                                    y={y + 3}
                                    fontSize="9.5"
                                    fontWeight="700"
                                    fill="#94a3b8"
                                    textAnchor="end"
                                >
                                    {metric === 'weight' ? tick.toFixed(1) : Math.round(tick)}
                                </text>
                            </g>
                        );
                    })}

                    {/* WHO 15th - 85th healthy band */}
                    {bandPolygon && (
                        <polygon points={bandPolygon} fill="rgba(16, 185, 129, 0.12)" />
                    )}

                    {/* WHO 50th median line */}
                    {validPoints.length >= 2 && (
                        <polyline
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="1.8"
                            strokeDasharray="5 4"
                            points={medianPolyline}
                        />
                    )}

                    {/* Baby actual trend line */}
                    {validPoints.length >= 2 && (
                        <polyline
                            fill="none"
                            stroke={lineColor}
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={actualPolyline}
                        />
                    )}

                    {/* Data Points & Labels */}
                    {validPoints.map((pt, idx) => {
                        const val = metric === 'weight' ? pt.weight : pt.height;
                        const cx = getX(idx);
                        const cy = getY(val);
                        const showDateLabel =
                            idx === 0 ||
                            idx === validPoints.length - 1 ||
                            idx % labelStep === 0;
                        const showValueLabel =
                            validPoints.length <= 8 ||
                            idx === 0 ||
                            idx === validPoints.length - 1 ||
                            idx % labelStep === 0;

                        return (
                            <g key={pt.id || idx}>
                                <circle
                                    cx={cx}
                                    cy={cy}
                                    r={pt.isBirthBaseline ? 4.5 : 5.5}
                                    fill={pt.isBirthBaseline ? '#fef3c7' : 'white'}
                                    stroke={pt.isBirthBaseline ? '#d97706' : lineColor}
                                    strokeWidth="2.5"
                                >
                                    <title>
                                        {`${pt.displayDate} (${pt.ageMonths} tháng): ${val} ${
                                            metric === 'weight' ? 'kg' : 'cm'
                                        }`}
                                    </title>
                                </circle>

                                {showValueLabel && (
                                    <text
                                        x={cx}
                                        y={cy - 10}
                                        fontSize="10"
                                        fontWeight="800"
                                        fill={pt.isBirthBaseline ? '#b45309' : lineColor}
                                        textAnchor="middle"
                                    >
                                        {metric === 'weight' ? `${val}kg` : `${val}cm`}
                                    </text>
                                )}

                                {showDateLabel && (
                                    <text
                                        x={cx}
                                        y={height - 8}
                                        fontSize="9"
                                        fontWeight="700"
                                        fill="#64748b"
                                        textAnchor="middle"
                                    >
                                        {pt.isBirthBaseline ? `Sinh (${pt.shortDate})` : pt.shortDate}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>

                {validPoints.length === 1 && latestPt && (
                    <div
                        style={{
                            marginTop: '6px',
                            fontSize: '0.75rem',
                            color: '#475569',
                            textAlign: 'center',
                            fontWeight: 600,
                        }}
                    >
                        Mới có 1 mốc đo ({latestPt.displayDate}). Thêm mốc tiếp theo để vẽ đường tăng trưởng theo thời gian.
                    </div>
                )}
            </div>
        );
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Metric Toggle Buttons */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                    type="button"
                    onClick={() => setMetric('weight')}
                    aria-pressed={metric === 'weight'}
                    style={{
                        flex: '1 1 130px',
                        minHeight: '44px',
                        padding: '8px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid',
                        borderColor: metric === 'weight' ? '#db2777' : '#e2e8f0',
                        background: metric === 'weight' ? '#fdf2f8' : 'white',
                        color: metric === 'weight' ? '#be185d' : '#475569',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                    }}
                >
                    <IoScaleOutline size={16} aria-hidden="true" /> Cân nặng (kg)
                </button>
                <button
                    type="button"
                    onClick={() => setMetric('height')}
                    aria-pressed={metric === 'height'}
                    style={{
                        flex: '1 1 130px',
                        minHeight: '44px',
                        padding: '8px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid',
                        borderColor: metric === 'height' ? '#0284c7' : '#e2e8f0',
                        background: metric === 'height' ? '#f0f9ff' : 'white',
                        color: metric === 'height' ? '#0369a1' : '#475569',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                    }}
                >
                    <IoTrendingUpOutline size={16} aria-hidden="true" /> Chiều cao (cm)
                </button>
            </div>

            {renderChartContent()}
        </div>
    );
}
