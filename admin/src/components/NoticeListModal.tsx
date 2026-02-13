import { useState } from 'react';
import type { Notice } from '../types/waiting';
import NoticeModal from './NoticeModal';

interface NoticeListModalProps {
  isOpen: boolean;
  onClose: () => void;
  notices: Notice[];
  onSave: (notices: Notice[]) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const createEmptyNotice = (): Notice => ({
  id: generateId(),
  isVisible: true,
  isAlways: true,
  isPopup: false,
  isFeatured: false,
  content: { ko: '', en: '', zh: '', ja: '' },
  startDate: '',
  endDate: '',
  createdAt: null,
  createdBy: null,
  updatedAt: null,
  updatedBy: null,
});

const NoticeListModal = ({ isOpen, onClose, notices, onSave }: NoticeListModalProps) => {
  const [localNotices, setLocalNotices] = useState<Notice[]>(notices);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  if (!isOpen) return null;

  // 로컬 시간대 기준 오늘 날짜
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const isActive = (notice: Notice) => {
    if (!notice.isVisible) return false;
    if (notice.isAlways) return true;
    return notice.startDate <= today && notice.endDate >= today;
  };

  const formatDateRange = (notice: Notice) => {
    if (notice.isAlways) return '상시';
    if (!notice.startDate || !notice.endDate) return '-';
    return `${notice.startDate.replace(/-/g, '.')} ~ ${notice.endDate.replace(/-/g, '.')}`;
  };

  const handleAddNew = () => {
    const newNotice = createEmptyNotice();
    // 첫 번째 공지사항이면 자동으로 대표 공지사항으로 설정
    if (localNotices.length === 0) {
      newNotice.isFeatured = true;
    }
    setEditingNotice(newNotice);
    setIsEditMode(false);
    setIsEditModalOpen(true);
  };

  const handleEdit = (notice: Notice) => {
    setEditingNotice(notice);
    setIsEditMode(true);
    setIsEditModalOpen(true);
  };

  const handleDelete = (noticeId: string) => {
    const notice = localNotices.find(n => n.id === noticeId);
    // 대표 공지사항은 삭제 불가
    if (notice?.isFeatured) return;
    const updated = localNotices.filter(n => n.id !== noticeId);
    setLocalNotices(updated);
  };

  const handleNoticeSave = (updatedNotice: Notice) => {
    const exists = localNotices.find(n => n.id === updatedNotice.id);
    let updated: Notice[];

    // 대표 공지사항으로 설정하면 기존 대표 공지사항 해제
    if (updatedNotice.isFeatured) {
      if (exists) {
        updated = localNotices.map(n => {
          if (n.id === updatedNotice.id) return updatedNotice;
          return { ...n, isFeatured: false };
        });
      } else {
        updated = [...localNotices.map(n => ({ ...n, isFeatured: false })), updatedNotice];
      }
    } else {
      if (exists) {
        updated = localNotices.map(n => n.id === updatedNotice.id ? updatedNotice : n);
      } else {
        updated = [...localNotices, updatedNotice];
      }
    }
    setLocalNotices(updated);
    setIsEditModalOpen(false);
  };

  const handleSaveAll = () => {
    onSave(localNotices);
    onClose();
  };

  const getPreviewText = (notice: Notice) => {
    const text = notice.content.ko || notice.content.en || '-';
    return text.length > 50 ? text.substring(0, 50) + '...' : text;
  };

  // 대표 공지사항만 최상단, 나머지는 배열 순서 유지
  const sortedNotices = [...localNotices].sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return 0;
  });

  // 순서 변경 함수 (대표 공지사항 제외한 일반 공지사항끼리만 이동)
  const handleMoveUp = (noticeId: string) => {
    const notice = localNotices.find(n => n.id === noticeId);
    if (!notice || notice.isFeatured) return;

    const nonFeatured = localNotices.filter(n => !n.isFeatured);
    const featured = localNotices.filter(n => n.isFeatured);
    const currentIndex = nonFeatured.findIndex(n => n.id === noticeId);
    if (currentIndex <= 0) return;

    const newNonFeatured = [...nonFeatured];
    [newNonFeatured[currentIndex - 1], newNonFeatured[currentIndex]] =
      [newNonFeatured[currentIndex], newNonFeatured[currentIndex - 1]];
    setLocalNotices([...featured, ...newNonFeatured]);
  };

  const handleMoveDown = (noticeId: string) => {
    const notice = localNotices.find(n => n.id === noticeId);
    if (!notice || notice.isFeatured) return;

    const nonFeatured = localNotices.filter(n => !n.isFeatured);
    const featured = localNotices.filter(n => n.isFeatured);
    const currentIndex = nonFeatured.findIndex(n => n.id === noticeId);
    if (currentIndex < 0 || currentIndex >= nonFeatured.length - 1) return;

    const newNonFeatured = [...nonFeatured];
    [newNonFeatured[currentIndex], newNonFeatured[currentIndex + 1]] =
      [newNonFeatured[currentIndex + 1], newNonFeatured[currentIndex]];
    setLocalNotices([...featured, ...newNonFeatured]);
  };

  // 순서 이동 가능 여부 확인
  const canMoveUp = (notice: Notice) => {
    if (notice.isFeatured) return false;
    const nonFeatured = localNotices.filter(n => !n.isFeatured);
    return nonFeatured.findIndex(n => n.id === notice.id) > 0;
  };

  const canMoveDown = (notice: Notice) => {
    if (notice.isFeatured) return false;
    const nonFeatured = localNotices.filter(n => !n.isFeatured);
    const index = nonFeatured.findIndex(n => n.id === notice.id);
    return index >= 0 && index < nonFeatured.length - 1;
  };

  return (
    <>
      <div className="modal-overlay">
        <div className="modal notice-list-modal">
          <div className="modal-header">
            <h2 className="modal-title">원격 웨이팅 공지사항</h2>
            <button className="modal-close" onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="modal-body">
            <div className="notice-list-header">
              <p className="notice-list-description">
                현재 날짜에 해당하는 공지사항이 고객에게 표시됩니다.
              </p>
              <button className="btn-add-notice" onClick={handleAddNew}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                새 공지사항
              </button>
            </div>

            {sortedNotices.length === 0 ? (
              <div className="notice-list-empty">
                <p>등록된 공지사항이 없습니다.</p>
              </div>
            ) : (
              <div className="notice-list">
                {sortedNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className={`notice-list-item ${isActive(notice) ? 'active' : ''}`}
                  >
                    {/* 순서 변경 버튼 */}
                    <div className="notice-order-buttons">
                      <button
                        className="btn-order"
                        onClick={() => handleMoveUp(notice.id)}
                        disabled={!canMoveUp(notice)}
                        title="위로 이동"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 15l-6-6-6 6" />
                        </svg>
                      </button>
                      <button
                        className="btn-order"
                        onClick={() => handleMoveDown(notice.id)}
                        disabled={!canMoveDown(notice)}
                        title="아래로 이동"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                    </div>
                    <div className="notice-item-content">
                      <div className="notice-item-header">
                        {/* 배지들 */}
                        <div className="notice-badges">
                          {notice.isFeatured && (
                            <span className="notice-badge notice-featured-badge">대표</span>
                          )}
                          {notice.isVisible ? (
                            <span className="notice-badge notice-visible-badge">노출</span>
                          ) : (
                            <span className="notice-badge notice-hidden-badge">비노출</span>
                          )}
                          {notice.isPopup && (
                            <span className="notice-badge notice-popup-badge">팝업</span>
                          )}
                        </div>
                      </div>
                      <p className="notice-preview">{getPreviewText(notice)}</p>
                      <span className="notice-date-range">
                        {formatDateRange(notice)}
                      </span>
                    </div>
                    <div className="notice-item-actions">
                      <button className="btn-edit-notice" onClick={() => handleEdit(notice)}>
                        수정
                      </button>
                      {!notice.isFeatured && (
                        <button className="btn-delete-notice" onClick={() => handleDelete(notice.id)}>
                          삭제
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn-cancel" onClick={onClose}>취소</button>
            <button className="btn-save" onClick={handleSaveAll}>저장</button>
          </div>
        </div>
      </div>

      {isEditModalOpen && editingNotice && (
        <NoticeModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleNoticeSave}
          initialNotice={editingNotice}
          existingNotices={localNotices}
          isEditMode={isEditMode}
        />
      )}
    </>
  );
};

export default NoticeListModal;
