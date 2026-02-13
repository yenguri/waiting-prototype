import { useState, useEffect } from 'react';
import type { Notice, NoticeLocale } from '../types/waiting';

interface NoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (notice: Notice) => void;
  initialNotice: Notice;
  existingNotices?: Notice[];
  isEditMode?: boolean;
}

const LOCALE_LABELS: Record<NoticeLocale, string> = {
  ko: '한국어',
  en: 'English',
  zh: '中文',
  ja: '日本語',
};

const LOCALES: NoticeLocale[] = ['ko', 'en', 'zh', 'ja'];

const NoticeModal = ({ isOpen, onClose, onSave, initialNotice, isEditMode = false }: NoticeModalProps) => {
  const [notice, setNotice] = useState<Notice>(initialNotice);
  const [activeLocale, setActiveLocale] = useState<NoticeLocale>('ko');
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    setNotice(initialNotice);
    setActiveLocale('ko');
    setDateError(null);
  }, [initialNotice, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    // 기간 설정 모드일 때만 기간 유효성 검증
    if (!notice.isAlways) {
      if (!notice.startDate || !notice.endDate) {
        setDateError('노출 기간을 설정해주세요.');
        return;
      }
      if (notice.startDate > notice.endDate) {
        setDateError('종료일은 시작일 이후여야 합니다.');
        return;
      }
    }

    const now = new Date().toISOString();
    const currentUser = '관리자'; // TODO: 실제 로그인 사용자 정보로 대체
    const updatedNotice: Notice = {
      ...notice,
      updatedAt: now,
      updatedBy: currentUser,
      createdAt: notice.createdAt || now,
      createdBy: notice.createdBy || currentUser,
    };
    onSave(updatedNotice);
    onClose();
  };

  const handleContentChange = (locale: NoticeLocale, value: string) => {
    setNotice(prev => ({
      ...prev,
      content: {
        ...prev.content,
        [locale]: value,
      },
    }));
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const hasContent = notice.content.ko.trim() !== '';

  return (
    <div className="modal-overlay">
      <div className="modal notice-edit-modal">
        <div className="modal-header">
          <h2 className="modal-title">{isEditMode ? '공지사항 수정' : '새 공지사항'}</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {/* 다국어 탭 */}
          <div className="notice-section">
            <div className="notice-locale-tabs">
              {LOCALES.map((locale) => (
                <button
                  key={locale}
                  className={`locale-tab ${activeLocale === locale ? 'active' : ''} ${notice.content[locale] ? 'has-content' : ''}`}
                  onClick={() => setActiveLocale(locale)}
                >
                  {LOCALE_LABELS[locale]}
                  {notice.content[locale] && <span className="content-dot"></span>}
                </button>
              ))}
            </div>

            <div className="notice-editor">
              <textarea
                className="notice-textarea"
                placeholder={`${LOCALE_LABELS[activeLocale]} 공지사항을 입력하세요...`}
                value={notice.content[activeLocale]}
                onChange={(e) => handleContentChange(activeLocale, e.target.value)}
                rows={6}
              />
              <div className="notice-char-count">
                {notice.content[activeLocale].length} / 2000
              </div>
            </div>

            {activeLocale !== 'ko' && !notice.content[activeLocale] && notice.content.ko && (
              <p className="notice-fallback-hint">
                * 해당 언어 공지사항이 없으면 한국어 공지사항이 표시됩니다.
              </p>
            )}
          </div>

          {/* 노출 여부 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">노출 여부</span>
            </div>
            <div className="notice-visibility-toggle">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={notice.isVisible}
                  onChange={(e) => setNotice({ ...notice, isVisible: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
              <span className="toggle-label">{notice.isVisible ? '노출' : '숨김'}</span>
            </div>
          </div>

          {/* 노출 기간 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">노출 기간</span>
            </div>
            <div className="notice-period-type">
              <label className={`period-option ${notice.isAlways ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="periodType"
                  checked={notice.isAlways}
                  onChange={() => setNotice({ ...notice, isAlways: true })}
                />
                <span>상시</span>
              </label>
              <label className={`period-option ${!notice.isAlways ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="periodType"
                  checked={!notice.isAlways}
                  onChange={() => setNotice({ ...notice, isAlways: false })}
                />
                <span>기간 설정</span>
              </label>
            </div>
            {!notice.isAlways && (
              <div className="notice-date-range">
                <input
                  type="date"
                  className="date-input"
                  value={notice.startDate}
                  onChange={(e) => {
                    setNotice({ ...notice, startDate: e.target.value });
                    setDateError(null);
                  }}
                />
                <span className="date-separator">~</span>
                <input
                  type="date"
                  className="date-input"
                  value={notice.endDate}
                  onChange={(e) => {
                    setNotice({ ...notice, endDate: e.target.value });
                    setDateError(null);
                  }}
                />
              </div>
            )}
            {dateError && (
              <p className="notice-date-error">{dateError}</p>
            )}
          </div>

          {/* 팝업 표시 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">팝업 표시</span>
            </div>
            <div className="notice-visibility-toggle">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={notice.isPopup}
                  onChange={(e) => setNotice({ ...notice, isPopup: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
              <span className="toggle-label">{notice.isPopup ? '팝업으로 표시' : '팝업 표시 안함'}</span>
            </div>
          </div>

          {/* 대표 공지사항 */}
          <div className="setting-section">
            <div className="setting-header">
              <span className="setting-label">대표 공지사항</span>
            </div>
            <div className="notice-visibility-toggle">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={notice.isFeatured}
                  onChange={(e) => setNotice({ ...notice, isFeatured: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
              <span className="toggle-label">{notice.isFeatured ? '대표 공지사항' : '일반 공지사항'}</span>
            </div>
          </div>

          {/* 등록 정보 - 수정 모드에서만 표시 */}
          {isEditMode && (
            <div className="notice-info">
              <div className="notice-info-item">
                <span className="info-label">등록</span>
                <span className="info-value">{notice.createdBy || '-'} ({formatDate(notice.createdAt)})</span>
              </div>
              <div className="notice-info-item">
                <span className="info-label">수정</span>
                <span className="info-value">{notice.updatedBy || '-'} ({formatDate(notice.updatedAt)})</span>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>닫기</button>
          <button
            className="btn-save"
            onClick={handleSave}
            disabled={!hasContent}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoticeModal;
