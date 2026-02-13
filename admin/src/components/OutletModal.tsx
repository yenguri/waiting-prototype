import { useState, useEffect } from 'react';
import type { NoticeLocale, OutletInfo, LocalizedString, OperatingSchedule, DayOfWeek, PartyFieldSettings } from '../types/waiting';

interface OutletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSchedule: (schedule: OperatingSchedule) => void;
  onSaveOutletInfo: (outletInfo: OutletInfo) => void;
  onSavePartySettings: (settings: PartyFieldSettings) => void;
  initialSchedule: OperatingSchedule;
  initialOutletInfo: OutletInfo;
  initialPartySettings: PartyFieldSettings;
  initialTab?: ModalTab;
}

type ModalTab = 'schedule' | 'party' | 'outlet';

const LOCALE_LABELS: Record<NoticeLocale, string> = {
  ko: '한국어',
  en: 'English',
  zh: '中文',
  ja: '日本語',
};

const LOCALES: NoticeLocale[] = ['ko', 'en', 'zh', 'ja'];

const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: '월요일',
  tuesday: '화요일',
  wednesday: '수요일',
  thursday: '목요일',
  friday: '금요일',
  saturday: '토요일',
  sunday: '일요일',
};

const DAYS: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const DAY_INDEX_MAP: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = i % 2 === 0 ? '00' : '30';
  return `${String(hour).padStart(2, '0')}:${minute}`;
});

const PARTY_FIELD_LABELS: Record<keyof PartyFieldSettings, string> = {
  adult: '성인',
  child: '어린이',
  infant: '유아',
  highChair: '유아의자',
};

const PARTY_FIELDS: (keyof PartyFieldSettings)[] = ['adult', 'child', 'infant', 'highChair'];

const OutletModal = ({
  isOpen,
  onClose,
  onSaveSchedule,
  onSaveOutletInfo,
  onSavePartySettings,
  initialSchedule,
  initialOutletInfo,
  initialPartySettings,
  initialTab = 'schedule'
}: OutletModalProps) => {
  const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
  const [schedule, setSchedule] = useState<OperatingSchedule>(initialSchedule);
  const [outletInfo, setOutletInfo] = useState<OutletInfo>(initialOutletInfo);
  const [partySettings, setPartySettings] = useState<PartyFieldSettings>(initialPartySettings);
  const [activeLocale, setActiveLocale] = useState<NoticeLocale>('ko');
  const [specialCodeInput, setSpecialCodeInput] = useState<string>('');

  const today = DAY_INDEX_MAP[new Date().getDay()];

  useEffect(() => {
    setSchedule(initialSchedule);
    setOutletInfo(initialOutletInfo);
    setPartySettings(initialPartySettings);
    setActiveLocale('ko');
    setActiveTab(initialTab);
    setSpecialCodeInput('');
  }, [initialSchedule, initialOutletInfo, initialPartySettings, isOpen, initialTab]);

  if (!isOpen) return null;

  const handleSaveAll = () => {
    onSaveSchedule(schedule);
    onSaveOutletInfo(outletInfo);
    onSavePartySettings(partySettings);
    onClose();
  };

  const handlePartyFieldChange = (field: keyof PartyFieldSettings, key: 'enabled' | 'description' | 'maxCount', value: boolean | string | number) => {
    setPartySettings(prev => ({
      ...prev,
      [field]: {
        ...prev[field],
        [key]: value,
      },
    }));
  };

  const handleScheduleChange = (day: DayOfWeek, field: 'enabled' | 'openTime', value: boolean | string) => {
    setSchedule(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const handleOutletFieldChange = (field: keyof OutletInfo, locale: NoticeLocale, value: string) => {
    if (field === 'contact') {
      setOutletInfo(prev => ({ ...prev, contact: value }));
    } else if (field === 'additionalImages') {
      // 별도 처리
    } else {
      setOutletInfo(prev => ({
        ...prev,
        [field]: {
          ...(prev[field] as LocalizedString),
          [locale]: value,
        },
      }));
    }
  };

  const handleRemoveAdditionalImage = (index: number) => {
    setOutletInfo(prev => ({
      ...prev,
      additionalImages: prev.additionalImages.filter((_, i) => i !== index),
    }));
  };

  const handleAdditionalImageChange = (index: number, locale: NoticeLocale, value: string) => {
    setOutletInfo(prev => ({
      ...prev,
      additionalImages: prev.additionalImages.map((img, i) =>
        i === index ? { ...img, [locale]: value } : img
      ),
    }));
  };

  const handleAddSpecialCode = (code: string) => {
    const trimmedCode = code.trim();
    if (trimmedCode && !outletInfo.specialCodes.includes(trimmedCode)) {
      setOutletInfo(prev => ({
        ...prev,
        specialCodes: [...prev.specialCodes, trimmedCode],
      }));
    }
    setSpecialCodeInput('');
  };

  const handleRemoveSpecialCode = (code: string) => {
    setOutletInfo(prev => ({
      ...prev,
      specialCodes: prev.specialCodes.filter(c => c !== code),
    }));
  };

  const handleSpecialCodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAddSpecialCode(specialCodeInput);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal outlet-modal">
        <div className="modal-header">
          <h2 className="modal-title">원격 웨이팅 업장 설정</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 탭 네비게이션 */}
        <div className="outlet-tabs">
          <button
            className={`outlet-tab ${activeTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setActiveTab('schedule')}
          >
            자동 오픈 설정
          </button>
          <button
            className={`outlet-tab ${activeTab === 'party' ? 'active' : ''}`}
            onClick={() => setActiveTab('party')}
          >
            웨이팅 인원 설정
          </button>
          <button
            className={`outlet-tab ${activeTab === 'outlet' ? 'active' : ''}`}
            onClick={() => setActiveTab('outlet')}
          >
            업장 정보
          </button>
        </div>

        <div className="modal-body">
          {activeTab === 'schedule' && (
            /* 자동 오픈 설정 탭 */
            <div className="schedule-tab-content">
              <p className="setting-description">설정된 시간에 원격 웨이팅이 자동으로 오픈됩니다. 마감은 수동으로 처리합니다.</p>

              <div className="schedule-list">
                {DAYS.map((day) => (
                  <div key={day} className={`schedule-item ${!schedule[day].enabled ? 'disabled' : ''} ${day === today ? 'today' : ''}`}>
                    <div className="schedule-day">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={schedule[day].enabled}
                          onChange={(e) => handleScheduleChange(day, 'enabled', e.target.checked)}
                        />
                        <span className="checkmark"></span>
                        <span className="day-name">{DAY_LABELS[day]}</span>
                      </label>
                      {day === today && <span className="today-badge">오늘</span>}
                    </div>
                    <div className="schedule-time">
                      {schedule[day].enabled ? (
                        <>
                          <span className="time-label">오픈 시간</span>
                          <select
                            value={schedule[day].openTime}
                            onChange={(e) => handleScheduleChange(day, 'openTime', e.target.value)}
                          >
                            {TIME_OPTIONS.map((time) => (
                              <option key={time} value={time}>{time}</option>
                            ))}
                          </select>
                        </>
                      ) : (
                        <span className="status-label manual">수동 오픈</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'party' && (
            /* 웨이팅 인원 설정 탭 */
            <div className="schedule-tab-content">
              {/* 다국어 탭 */}
              <div className="notice-locale-tabs">
                {LOCALES.map((locale) => (
                  <button
                    key={locale}
                    className={`locale-tab ${activeLocale === locale ? 'active' : ''}`}
                    onClick={() => setActiveLocale(locale)}
                  >
                    {LOCALE_LABELS[locale]}
                  </button>
                ))}
              </div>

              <p className="setting-description">웨이팅 등록 시 입력받을 인원 정보를 설정합니다.</p>

              <div className="schedule-list">
                {PARTY_FIELDS.map((field) => {
                  const isAdult = field === 'adult';
                  const isEnabled = isAdult ? true : partySettings[field].enabled;
                  return (
                    <div key={field} className={`schedule-item ${!isEnabled ? 'disabled' : ''}`}>
                      <div className="schedule-day">
                        <label className={`checkbox-label ${isAdult ? 'checkbox-disabled' : ''}`}>
                          <input
                            type="checkbox"
                            checked={isEnabled}
                            disabled={isAdult}
                            onChange={(e) => handlePartyFieldChange(field, 'enabled', e.target.checked)}
                          />
                          <span className="checkmark"></span>
                          <span className="day-name">{PARTY_FIELD_LABELS[field]}</span>
                        </label>
                      </div>
                      <div className="schedule-time">
                        {isEnabled ? (
                          <>
                            <span className="time-label">최대</span>
                            <input
                              type="number"
                              className="form-input party-max-input"
                              min="1"
                              max="99"
                              value={partySettings[field].maxCount}
                              onChange={(e) => handlePartyFieldChange(field, 'maxCount', parseInt(e.target.value) || 1)}
                            />
                            <input
                              type="text"
                              className="form-input party-desc-input"
                              placeholder="부가 설명 (예: 만 13세 이상)"
                              value={partySettings[field].description}
                              onChange={(e) => handlePartyFieldChange(field, 'description', e.target.value)}
                            />
                          </>
                        ) : (
                          <span className="status-label manual">미사용</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'outlet' && (
            /* 업장 정보 탭 */
            <div className="outlet-info-section">
              {/* 다국어 탭 */}
              <div className="notice-locale-tabs">
                {LOCALES.map((locale) => (
                  <button
                    key={locale}
                    className={`locale-tab ${activeLocale === locale ? 'active' : ''}`}
                    onClick={() => setActiveLocale(locale)}
                  >
                    {LOCALE_LABELS[locale]}
                  </button>
                ))}
              </div>

              {/* 원격 웨이팅 노출 여부 */}
              <div className="form-row">
                <label className="form-label">원격 웨이팅 노출 여부</label>
                <div className="toggle-wrapper">
                  <div
                    className={`toggle ${outletInfo.remoteWaitingEnabled ? 'active' : ''}`}
                    onClick={() => setOutletInfo({ ...outletInfo, remoteWaitingEnabled: !outletInfo.remoteWaitingEnabled })}
                  >
                    <div className="toggle-knob" />
                  </div>
                </div>
              </div>

              {/* 노출 범위 제한(스페셜 코드) */}
              <div className="form-row">
                <label className="form-label">노출 범위 제한(스페셜 코드)</label>
                <div className="special-code-inline">
                  <input
                    type="text"
                    className="form-input special-code-input"
                    placeholder="입력 후 Enter"
                    value={specialCodeInput}
                    onChange={(e) => setSpecialCodeInput(e.target.value)}
                    onKeyDown={handleSpecialCodeKeyDown}
                    style={{ width: '120px' }}
                  />
                  {outletInfo.specialCodes.map((code) => (
                    <span key={code} className="special-code-tag">
                      {code}
                      <button
                        type="button"
                        className="special-code-remove"
                        onClick={() => handleRemoveSpecialCode(code)}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* 업장명 */}
              <div className="form-row">
                <label className="form-label">업장명</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="업장명 입력"
                  value={outletInfo.name[activeLocale]}
                  onChange={(e) => handleOutletFieldChange('name', activeLocale, e.target.value)}
                />
              </div>

              {/* 업장 위치 */}
              <div className="form-row">
                <label className="form-label">업장 위치</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="업장 위치 입력"
                  value={outletInfo.location[activeLocale]}
                  onChange={(e) => handleOutletFieldChange('location', activeLocale, e.target.value)}
                />
              </div>

              {/* 업장 전화번호 (공통) */}
              <div className="form-row">
                <label className="form-label">업장 전화번호</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="업장 전화번호 입력"
                  value={outletInfo.contact}
                  onChange={(e) => handleOutletFieldChange('contact', activeLocale, e.target.value)}
                />
              </div>

              {/* 소개 */}
              <div className="form-row">
                <label className="form-label">소개</label>
                <textarea
                  className="form-textarea"
                  placeholder="소개 입력"
                  rows={4}
                  value={outletInfo.description[activeLocale]}
                  onChange={(e) => handleOutletFieldChange('description', activeLocale, e.target.value)}
                />
              </div>

              {/* 웨이팅 안내 */}
              <div className="form-row">
                <label className="form-label">웨이팅 안내</label>
                <textarea
                  className="form-textarea"
                  placeholder="웨이팅 안내 입력"
                  rows={4}
                  value={outletInfo.waitingGuide[activeLocale]}
                  onChange={(e) => handleOutletFieldChange('waitingGuide', activeLocale, e.target.value)}
                />
              </div>

              {/* 대표 이미지 */}
              <div className="form-row">
                <label className="form-label">대표 이미지</label>
                <div className="image-upload-container">
                  {outletInfo.mainImage[activeLocale] ? (
                    <div className="image-upload-preview">
                      <img src={outletInfo.mainImage[activeLocale]} alt="대표 이미지" />
                      <button
                        className="image-remove-btn"
                        onClick={() => handleOutletFieldChange('mainImage', activeLocale, '')}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <label className="image-upload-box">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = URL.createObjectURL(file);
                            handleOutletFieldChange('mainImage', activeLocale, url);
                          }
                        }}
                      />
                      <div className="upload-placeholder">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>이미지 첨부</span>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              {/* 부가 이미지 */}
              <div className="form-row">
                <label className="form-label">
                  부가 이미지
                  <span className="label-sub">({outletInfo.additionalImages.length}개)</span>
                </label>
                <div className="image-upload-grid">
                  {outletInfo.additionalImages.map((img, index) => (
                    <div key={index} className="image-upload-preview">
                      {img[activeLocale] ? (
                        <>
                          <img src={img[activeLocale]} alt={`부가 이미지 ${index + 1}`} />
                          <button
                            className="image-remove-btn"
                            onClick={() => handleRemoveAdditionalImage(index)}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </>
                      ) : (
                        <label className="image-upload-box-sm">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const url = URL.createObjectURL(file);
                                handleAdditionalImageChange(index, activeLocale, url);
                              }
                            }}
                          />
                          <div className="upload-placeholder-sm">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <path d="M12 5v14M5 12h14" />
                            </svg>
                          </div>
                        </label>
                      )}
                    </div>
                  ))}
                  <label className="image-upload-box-add">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const url = URL.createObjectURL(file);
                          setOutletInfo(prev => ({
                            ...prev,
                            additionalImages: [...prev.additionalImages, { ko: url, en: url, zh: url, ja: url }],
                          }));
                        }
                      }}
                    />
                    <div className="upload-placeholder-sm">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </div>
                  </label>
                </div>
              </div>

              {activeLocale !== 'ko' && (
                <p className="notice-fallback-hint">
                  * 해당 언어 정보가 없으면 한국어 정보가 표시됩니다.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>닫기</button>
          <button
            className="btn-save"
            onClick={handleSaveAll}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutletModal;
