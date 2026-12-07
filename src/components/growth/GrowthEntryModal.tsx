'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
    IoCalendarOutline,
    IoCloseOutline,
    IoFemaleOutline,
    IoHeartOutline,
    IoMaleOutline,
    IoPersonOutline,
    IoScaleOutline,
} from 'react-icons/io5';
import {
    GrowthEntry,
    analyzePercentile,
    computeAgeMonthsAtDate,
    getEntryDateStr,
    getTodayLocalDateStr,
    getWhoReference,
    normalizeBabyGender,
} from '@/lib/babyGrowth';

interface BabyProfileBrief {
    name?: string;
    dob?: string;
    gender?: string;
    birthWeight?: number | string;
    birthHeight?: number | string;
}

interface GrowthEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialSubject?: 'baby' | 'mother';
    editingEntry?: GrowthEntry | null;
    babyInfo?: BabyProfileBrief | null;
    latestBabyEntry?: GrowthEntry | null;
    latestMotherWeight?: number | null;
    motherHeightCm?: number | null;
    motherWeightBefore?: number | null;
    onSaveBabyGrowth: (
        payload: Omit<GrowthEntry, 'id'>,
        editId?: string
    ) => Promise<void>;
    onSaveMotherWeight?: (payload: {
        weightKg: number;
        dateStr: string;
        notes: string;
    }) => Promise<void>;
}

interface InnerFormProps {
    initialSubject: 'baby' | 'mother';
    editingEntry: GrowthEntry | null;
    babyInfo?: BabyProfileBrief | null;
    latestBabyEntry?: GrowthEntry | null;
    latestMotherWeight?: number | null;
    motherHeightCm?: number | null;
    motherWeightBefore?: number | null;
    onClose: () => void;
    onSaveBabyGrowth: GrowthEntryModalProps['onSaveBabyGrowth'];
    onSaveMotherWeight?: GrowthEntryModalProps['onSaveMotherWeight'];
}

function GrowthModalInnerForm({
    initialSubject,
    editingEntry,
    babyInfo,
    latestBabyEntry,
    latestMotherWeight,
    motherHeightCm,
    motherWeightBefore,
    onClose,
    onSaveBabyGrowth,
    onSaveMotherWeight,
}: InnerFormProps) {
    const titleId = useId();
    const dateInputId = useId();
    const ageSelectId = useId();
    const weightInputId = useId();
    const heightInputId = useId();
    const headInputId = useId();
    const notesInputId = useId();
    const momDateInputId = useId();
    const momWeightInputId = useId();
    const momNotesInputId = useId();

    const todayStr = getTodayLocalDateStr();
    const defaultDate = editingEntry ? getEntryDateStr(editingEntry) : todayStr;
    const defaultAge = editingEntry
        ? editingEntry.ageMonths
        : babyInfo?.dob
          ? computeAgeMonthsAtDate(babyInfo.dob, defaultDate)
          : (latestBabyEntry?.ageMonths ?? 0);

    const defaultGender = editingEntry
        ? normalizeBabyGender(editingEntry.gender)
        : normalizeBabyGender(babyInfo?.gender);

    const defaultWeight = editingEntry
        ? String(editingEntry.weight)
        : latestBabyEntry?.weight
          ? String(latestBabyEntry.weight)
          : babyInfo?.birthWeight
            ? String(
                  Number(babyInfo.birthWeight) > 20
                      ? Number((Number(babyInfo.birthWeight) / 1000).toFixed(2))
                      : Number(babyInfo.birthWeight)
              )
            : '3.5';

    const defaultHeight = editingEntry
        ? String(editingEntry.height)
        : latestBabyEntry?.height
          ? String(latestBabyEntry.height)
          : babyInfo?.birthHeight
            ? String(babyInfo.birthHeight)
            : '50';

    const [subject, setSubject] = useState<'baby' | 'mother'>(
        editingEntry ? 'baby' : initialSubject
    );

    // Baby fields
    const [measuredDate, setMeasuredDate] = useState(defaultDate);
    const [gender, setGender] = useState<'boy' | 'girl'>(defaultGender);
    const [ageMonths, setAgeMonths] = useState<number>(defaultAge);
    const [weightStr, setWeightStr] = useState(defaultWeight);
    const [heightStr, setHeightStr] = useState(defaultHeight);
    const [headStr, setHeadStr] = useState(
        editingEntry?.headCircumference ? String(editingEntry.headCircumference) : ''
    );
    const [notes, setNotes] = useState(editingEntry?.notes || '');

    // Mother weight fields
    const [momDate, setMomDate] = useState(todayStr);
    const [momWeightStr, setMomWeightStr] = useState(
        latestMotherWeight
            ? String(latestMotherWeight)
            : motherWeightBefore
              ? String(motherWeightBefore)
              : ''
    );
    const [momNotes, setMomNotes] = useState('');

    const [errorMsg, setErrorMsg] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleBabyDateChange = (nextDate: string) => {
        setMeasuredDate(nextDate);
        if (babyInfo?.dob && nextDate) {
            setAgeMonths(computeAgeMonthsAtDate(babyInfo.dob, nextDate));
        }
    };

    const parsedWeight = Number(weightStr.replace(',', '.'));
    const parsedHeight = Number(heightStr.replace(',', '.'));
    const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
    const validHeight = Number.isFinite(parsedHeight) && parsedHeight > 0 ? parsedHeight : 0;

    const wRef = getWhoReference(gender, ageMonths, 'weight');
    const hRef = getWhoReference(gender, ageMonths, 'height');
    const wAnalysis = validWeight > 0 ? analyzePercentile(validWeight, wRef, 'weight') : null;
    const hAnalysis = validHeight > 0 ? analyzePercentile(validHeight, hRef, 'height') : null;

    const parsedMomWeight = Number(momWeightStr.replace(',', '.'));
    const momBmi =
        motherHeightCm && motherHeightCm > 0 && parsedMomWeight > 0
            ? parsedMomWeight / Math.pow(motherHeightCm / 100, 2)
            : null;

    const handleSubmitBaby = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (!measuredDate) {
            setErrorMsg('Vui lòng chọn ngày đo.');
            return;
        }
        if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 40) {
            setErrorMsg('Vui lòng nhập cân nặng bé hợp lệ (kg, ví dụ 4.8 hoặc 6.2).');
            return;
        }
        if (!Number.isFinite(parsedHeight) || parsedHeight < 25 || parsedHeight > 130) {
            setErrorMsg('Vui lòng nhập chiều cao bé hợp lệ (cm, từ 25 đến 130).');
            return;
        }

        const parsedHead = headStr.trim() ? Number(headStr.replace(',', '.')) : undefined;
        if (parsedHead !== undefined && (!Number.isFinite(parsedHead) || parsedHead < 15 || parsedHead > 70)) {
            setErrorMsg('Vòng đầu hợp lệ nằm trong khoảng 15 - 70 cm.');
            return;
        }

        setSubmitting(true);
        try {
            const isoTimestamp = new Date(`${measuredDate}T12:00:00`).toISOString();
            const payload: Omit<GrowthEntry, 'id'> = {
                gender,
                ageMonths,
                weight: Number(parsedWeight.toFixed(2)),
                height: Number(parsedHeight.toFixed(1)),
                measuredDate,
                timestamp: isoTimestamp,
                notes: notes.trim(),
            };
            if (parsedHead !== undefined && parsedHead > 0) {
                payload.headCircumference = Number(parsedHead.toFixed(1));
            }
            await onSaveBabyGrowth(payload, editingEntry?.id);
            onClose();
        } catch (err: any) {
            setErrorMsg('Không thể lưu số đo: ' + (err?.message || 'Lỗi không xác định'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitMother = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!onSaveMotherWeight) return;
        setErrorMsg('');

        if (!momDate) {
            setErrorMsg('Vui lòng chọn ngày cân.');
            return;
        }
        if (!Number.isFinite(parsedMomWeight) || parsedMomWeight < 25 || parsedMomWeight > 200) {
            setErrorMsg('Vui lòng nhập cân nặng mẹ hợp lệ (kg, từ 25 đến 200).');
            return;
        }

        setSubmitting(true);
        try {
            await onSaveMotherWeight({
                weightKg: Number(parsedMomWeight.toFixed(1)),
                dateStr: momDate,
                notes: momNotes.trim(),
            });
            onClose();
        } catch (err: any) {
            setErrorMsg('Không thể lưu cân nặng mẹ: ' + (err?.message || 'Lỗi không xác định'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="growth-dialog-panel">
            <div className="growth-dialog-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                        style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '12px',
                            background: subject === 'baby' ? '#fce7f3' : '#ecfdf5',
                            color: subject === 'baby' ? '#db2777' : '#059669',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <IoScaleOutline size={20} aria-hidden="true" />
                    </div>
                    <div>
                        <h1 id={titleId} style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: '#0f172a' }}>
                            {editingEntry
                                ? 'Chỉnh sửa chỉ số đo của bé'
                                : subject === 'baby'
                                  ? 'Ghi cân nặng & chiều cao bé'
                                  : 'Ghi cân nặng mẹ sau sinh'}
                        </h1>
                        <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
                            Lưu mốc theo ngày để vẽ biểu đồ tăng trưởng theo thời gian
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng cửa sổ"
                    className="growth-dialog-close"
                >
                    <IoCloseOutline size={22} aria-hidden="true" />
                </button>
            </div>

            {!editingEntry && onSaveMotherWeight && (
                <div className="subject-switcher" role="tablist" aria-label="Chọn đối tượng theo dõi">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={subject === 'baby'}
                        onClick={() => {
                            setSubject('baby');
                            setErrorMsg('');
                        }}
                        className={`subject-tab ${subject === 'baby' ? 'active-baby' : ''}`}
                    >
                        <IoHeartOutline size={16} aria-hidden="true" />
                        Bé ({babyInfo?.name || 'Em bé'})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={subject === 'mother'}
                        onClick={() => {
                            setSubject('mother');
                            setErrorMsg('');
                        }}
                        className={`subject-tab ${subject === 'mother' ? 'active-mother' : ''}`}
                    >
                        <IoPersonOutline size={16} aria-hidden="true" />
                        Mẹ sau sinh
                    </button>
                </div>
            )}

            {errorMsg && (
                <div
                    role="alert"
                    style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#b91c1c',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        marginBottom: '12px',
                    }}
                >
                    {errorMsg}
                </div>
            )}

            {subject === 'baby' ? (
                <form onSubmit={handleSubmitBaby} aria-labelledby={titleId} className="growth-modal-form">
                    <div className="field-row-2">
                        <div className="field-group">
                            <label htmlFor={dateInputId} className="field-label">
                                <IoCalendarOutline size={14} aria-hidden="true" /> Ngày đo *
                            </label>
                            <input
                                id={dateInputId}
                                name="measuredDate"
                                type="date"
                                value={measuredDate}
                                max={todayStr}
                                onChange={(e) => handleBabyDateChange(e.target.value)}
                                className="field-control"
                                required
                            />
                        </div>

                        <div className="field-group">
                            <label htmlFor={ageSelectId} className="field-label">
                                Mốc tuổi (WHO 0–24 tháng)
                            </label>
                            <select
                                id={ageSelectId}
                                name="ageMonths"
                                value={ageMonths}
                                onChange={(e) => setAgeMonths(Number(e.target.value))}
                                className="field-control"
                            >
                                {[...Array(25)].map((_, m) => (
                                    <option key={m} value={m}>
                                        {m === 0 ? '0 tháng (Sơ sinh)' : `${m} tháng tuổi`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <fieldset className="gender-fieldset">
                        <legend className="field-label" style={{ marginBottom: '6px' }}>
                            Giới tính chuẩn WHO
                        </legend>
                        <div className="field-row-2">
                            <button
                                type="button"
                                onClick={() => setGender('boy')}
                                aria-pressed={gender === 'boy'}
                                className={`gender-pill ${gender === 'boy' ? 'boy-active' : ''}`}
                            >
                                <IoMaleOutline size={16} aria-hidden="true" /> Bé trai
                            </button>
                            <button
                                type="button"
                                onClick={() => setGender('girl')}
                                aria-pressed={gender === 'girl'}
                                className={`gender-pill ${gender === 'girl' ? 'girl-active' : ''}`}
                            >
                                <IoFemaleOutline size={16} aria-hidden="true" /> Bé gái
                            </button>
                        </div>
                    </fieldset>

                    <div className="field-row-2">
                        <div className="field-group">
                            <label htmlFor={weightInputId} className="field-label">
                                Cân nặng (kg) *
                            </label>
                            <input
                                id={weightInputId}
                                name="weight"
                                type="number"
                                step="0.01"
                                min="0.5"
                                max="40"
                                inputMode="decimal"
                                enterKeyHint="next"
                                value={weightStr}
                                onChange={(e) => setWeightStr(e.target.value)}
                                className="field-control"
                                placeholder="VD: 5.45"
                                autoFocus
                                required
                            />
                            <span className="field-hint">
                                {validWeight > 0 ? `= ${Math.round(validWeight * 1000)} g` : 'Nhập theo kg (VD: 4.8)'}
                            </span>
                        </div>

                        <div className="field-group">
                            <label htmlFor={heightInputId} className="field-label">
                                Chiều cao / Dài (cm) *
                            </label>
                            <input
                                id={heightInputId}
                                name="height"
                                type="number"
                                step="0.1"
                                min="25"
                                max="130"
                                inputMode="decimal"
                                enterKeyHint="next"
                                value={heightStr}
                                onChange={(e) => setHeightStr(e.target.value)}
                                className="field-control"
                                placeholder="VD: 58.5"
                                required
                            />
                            <span className="field-hint">Đo nằm với bé dưới 24 tháng</span>
                        </div>
                    </div>

                    {(wAnalysis || hAnalysis) && (
                        <div
                            style={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '14px',
                                padding: '10px 12px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                                fontSize: '0.78rem',
                            }}
                        >
                            {wAnalysis && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ color: '#475569', fontWeight: 600 }}>Đánh giá cân nặng:</span>
                                    <strong style={{ color: wAnalysis.classColor }}>{wAnalysis.percentileLabel}</strong>
                                </div>
                            )}
                            {hAnalysis && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ color: '#475569', fontWeight: 600 }}>Đánh giá chiều cao:</span>
                                    <strong style={{ color: hAnalysis.classColor }}>{hAnalysis.percentileLabel}</strong>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="field-row-2">
                        <div className="field-group">
                            <label htmlFor={headInputId} className="field-label">
                                Vòng đầu (cm - tùy chọn)
                            </label>
                            <input
                                id={headInputId}
                                name="headCircumference"
                                type="number"
                                step="0.1"
                                min="15"
                                max="70"
                                inputMode="decimal"
                                value={headStr}
                                onChange={(e) => setHeadStr(e.target.value)}
                                className="field-control"
                                placeholder="VD: 39.5"
                            />
                        </div>

                        <div className="field-group">
                            <label htmlFor={notesInputId} className="field-label">
                                Ghi chú
                            </label>
                            <input
                                id={notesInputId}
                                name="notes"
                                type="text"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="field-control"
                                placeholder="Khám định kỳ, tại nhà..."
                            />
                        </div>
                    </div>

                    <div className="dialog-actions">
                        <button type="button" onClick={onClose} className="btn-cancel">
                            Hủy
                        </button>
                        <button type="submit" disabled={submitting} className="btn-save-baby">
                            {submitting
                                ? 'Đang lưu...'
                                : editingEntry
                                  ? 'Cập nhật số đo'
                                  : 'Lưu cân nặng & chiều cao'}
                        </button>
                    </div>
                </form>
            ) : (
                <form onSubmit={handleSubmitMother} aria-labelledby={titleId} className="growth-modal-form">
                    <div className="field-row-2">
                        <div className="field-group">
                            <label htmlFor={momDateInputId} className="field-label">
                                <IoCalendarOutline size={14} aria-hidden="true" /> Ngày cân *
                            </label>
                            <input
                                id={momDateInputId}
                                name="momDate"
                                type="date"
                                value={momDate}
                                max={todayStr}
                                onChange={(e) => setMomDate(e.target.value)}
                                className="field-control"
                                required
                            />
                        </div>

                        <div className="field-group">
                            <label htmlFor={momWeightInputId} className="field-label">
                                Cân nặng mẹ (kg) *
                            </label>
                            <input
                                id={momWeightInputId}
                                name="momWeight"
                                type="number"
                                step="0.1"
                                min="25"
                                max="200"
                                inputMode="decimal"
                                value={momWeightStr}
                                onChange={(e) => setMomWeightStr(e.target.value)}
                                className="field-control"
                                placeholder="VD: 55.5"
                                autoFocus
                                required
                            />
                        </div>
                    </div>

                    {(motherWeightBefore || momBmi) && (
                        <div
                            style={{
                                background: '#f0fdf4',
                                border: '1px solid #bbf7d0',
                                borderRadius: '14px',
                                padding: '10px 12px',
                                fontSize: '0.8rem',
                                color: '#166534',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                            }}
                        >
                            {motherWeightBefore && parsedMomWeight > 0 && (
                                <div>
                                    So với trước bầu ({motherWeightBefore} kg):{' '}
                                    <strong>
                                        {parsedMomWeight - motherWeightBefore > 0 ? '+' : ''}
                                        {(parsedMomWeight - motherWeightBefore).toFixed(1)} kg
                                    </strong>
                                </div>
                            )}
                            {momBmi && (
                                <div>
                                    BMI hiện tại (chiều cao {motherHeightCm} cm):{' '}
                                    <strong>{momBmi.toFixed(1)}</strong>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="field-group">
                        <label htmlFor={momNotesInputId} className="field-label">
                            Ghi chú phục hồi
                        </label>
                        <input
                            id={momNotesInputId}
                            name="momNotes"
                            type="text"
                            value={momNotes}
                            onChange={(e) => setMomNotes(e.target.value)}
                            className="field-control"
                            placeholder="VD: Cân buổi sáng, sau sinh 2 tháng..."
                        />
                    </div>

                    <div className="dialog-actions">
                        <button type="button" onClick={onClose} className="btn-cancel">
                            Hủy
                        </button>
                        <button type="submit" disabled={submitting} className="btn-save-mother">
                            {submitting ? 'Đang lưu...' : 'Lưu cân nặng mẹ'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}

export default function GrowthEntryModal(props: GrowthEntryModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const { isOpen, onClose, editingEntry, initialSubject = 'baby' } = props;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    // Fallback light-dismiss for browsers without closedby="any" (e.g. Safari)
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

        let pressedOutside = false;
        const isOutside = (e: PointerEvent) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };

        const onPointerDown = (e: PointerEvent) => {
            pressedOutside = isOutside(e);
        };
        const onPointerUp = (e: PointerEvent) => {
            if (pressedOutside && isOutside(e)) {
                dialog.close();
            }
            pressedOutside = false;
        };

        dialog.addEventListener('pointerdown', onPointerDown);
        dialog.addEventListener('pointerup', onPointerUp);
        return () => {
            dialog.removeEventListener('pointerdown', onPointerDown);
            dialog.removeEventListener('pointerup', onPointerUp);
        };
    }, []);

    const formKey = `${isOpen ? 'open' : 'closed'}_${editingEntry?.id || 'new'}_${initialSubject}`;

    return (
        <>
            <dialog
                ref={dialogRef}
                onClose={onClose}
                aria-label="Ghi nhận cân nặng và chiều cao"
                className="growth-native-dialog"
                {...({ closedby: 'any' } as Record<string, string>)}
            >
                {isOpen && (
                    <GrowthModalInnerForm
                        key={formKey}
                        initialSubject={initialSubject}
                        editingEntry={editingEntry || null}
                        babyInfo={props.babyInfo}
                        latestBabyEntry={props.latestBabyEntry}
                        latestMotherWeight={props.latestMotherWeight}
                        motherHeightCm={props.motherHeightCm}
                        motherWeightBefore={props.motherWeightBefore}
                        onClose={onClose}
                        onSaveBabyGrowth={props.onSaveBabyGrowth}
                        onSaveMotherWeight={props.onSaveMotherWeight}
                    />
                )}
            </dialog>

            <style jsx global>{`
                dialog.growth-native-dialog {
                    border: none;
                    border-radius: 26px;
                    padding: 0;
                    width: min(520px, calc(100vw - 24px));
                    max-height: min(90dvh, 760px);
                    margin: auto;
                    background: #ffffff;
                    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
                    overflow-y: auto;
                }
                dialog.growth-native-dialog:modal {
                    overscroll-behavior: contain;
                }
                dialog.growth-native-dialog::backdrop {
                    background: rgba(15, 23, 42, 0.45);
                    backdrop-filter: blur(4px);
                    overflow: hidden;
                    overscroll-behavior: contain;
                }
                .growth-dialog-panel {
                    padding: 20px;
                    display: flex;
                    flex-direction: column;
                }
                .growth-dialog-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 12px;
                    margin-bottom: 14px;
                }
                .growth-dialog-close {
                    min-width: 44px;
                    min-height: 44px;
                    border-radius: 50%;
                    border: 1px solid #e2e8f0;
                    background: #f8fafc;
                    color: #475569;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    flex-shrink: 0;
                }
                .subject-switcher {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 8px;
                    background: #f1f5f9;
                    padding: 5px;
                    border-radius: 14px;
                    margin-bottom: 14px;
                }
                .subject-tab {
                    min-height: 44px;
                    border: none;
                    border-radius: 10px;
                    background: transparent;
                    color: #475569;
                    font-weight: 700;
                    font-size: 0.84rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                }
                .subject-tab.active-baby {
                    background: white;
                    color: #db2777;
                    box-shadow: 0 2px 8px rgba(219, 39, 119, 0.12);
                }
                .subject-tab.active-mother {
                    background: white;
                    color: #059669;
                    box-shadow: 0 2px 8px rgba(5, 150, 105, 0.12);
                }
                .growth-modal-form {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }
                .field-row-2 {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }
                @media (max-width: 520px) {
                    .field-row-2 {
                        grid-template-columns: 1fr;
                    }
                }
                .field-group {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                    min-width: 0;
                }
                .field-label {
                    font-size: 0.8rem;
                    font-weight: 800;
                    color: #334155;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                }
                .field-control {
                    font: inherit;
                    font-size: max(1rem, 1em);
                    min-height: 46px;
                    padding: 10px 12px;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 12px;
                    background: #ffffff;
                    color: #0f172a;
                    box-sizing: border-box;
                    width: 100%;
                }
                .field-control:focus-visible {
                    outline: 3px solid #0b57d0;
                    outline-offset: 1px;
                }
                .field-hint {
                    font-size: 0.72rem;
                    color: #64748b;
                    font-weight: 600;
                }
                .gender-fieldset {
                    border: none;
                    padding: 0;
                    margin: 0;
                }
                .gender-pill {
                    min-height: 44px;
                    border-radius: 12px;
                    border: 1.5px solid #cbd5e1;
                    background: white;
                    color: #475569;
                    font-weight: 800;
                    font-size: 0.86rem;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    cursor: pointer;
                }
                .gender-pill.boy-active {
                    border-color: #0284c7;
                    background: #f0f9ff;
                    color: #0284c7;
                }
                .gender-pill.girl-active {
                    border-color: #db2777;
                    background: #fdf2f8;
                    color: #db2777;
                }
                .dialog-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                    margin-top: 4px;
                    flex-wrap: wrap;
                }
                .btn-cancel {
                    min-height: 46px;
                    padding: 10px 18px;
                    border-radius: 12px;
                    border: 1.5px solid #cbd5e1;
                    background: white;
                    color: #475569;
                    font-weight: 700;
                    cursor: pointer;
                }
                .btn-save-baby {
                    min-height: 46px;
                    padding: 10px 20px;
                    border-radius: 12px;
                    border: none;
                    background: linear-gradient(135deg, #db2777 0%, #ec4899 100%);
                    color: white;
                    font-weight: 800;
                    cursor: pointer;
                    flex: 1;
                }
                .btn-save-mother {
                    min-height: 46px;
                    padding: 10px 20px;
                    border-radius: 12px;
                    border: none;
                    background: linear-gradient(135deg, #059669 0%, #10b981 100%);
                    color: white;
                    font-weight: 800;
                    cursor: pointer;
                    flex: 1;
                }
                .btn-save-baby:disabled,
                .btn-save-mother:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }
            `}</style>
        </>
    );
}
