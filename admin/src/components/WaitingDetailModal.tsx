import { useState, useEffect } from 'react';
import type { WaitingCard, WaitingStatus } from '../types/waiting';

interface WaitingDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  waitingData: WaitingCard | null;
  onCall: (id: number) => void;
  onEnter: (id: number) => void;
  onCancel: (id: number) => void;
  onSaveMemo: (id: number, memo: string) => void;
}

const WaitingDetailModal = ({
  isOpen,
  onClose,
  waitingData,
  onCall,
  onEnter,
  onCancel,
  onSaveMemo,
}: WaitingDetailModalProps) => {
  const [memo, setMemo] = useState('');
  const [isEditingMemo, setIsEditingMemo] = useState(false);

  useEffect(() => {
    if (waitingData) {
      setMemo(waitingData.staffMemo || '');
    }
  }, [waitingData]);

  if (!isOpen || !waitingData) return null;

  const getStatusLabel = (status: WaitingStatus) => {
    const labels: Record<WaitingStatus, string> = {
      WAITING: '대기중',
      CALLED: '호출됨',
      ENTERED: '입장완료',
      CANCELLED: '취소',
      NO_SHOW: '노쇼',
    };
    return labels[status];
  };

  const getStatusClass = (status: WaitingStatus) => {
    const classes: Record<WaitingStatus, string> = {
      WAITING: 'status-waiting',
      CALLED: 'status-called',
      ENTERED: 'status-entered',
      CANCELLED: 'status-cancelled',
      NO_SHOW: 'status-noshow',
    };
    return classes[status];
  };

  const getChannelLabel = (channel: string) => {
    const labels: Record<string, string> = {
      APP: '원격 (앱)',
      WALK_IN: '현장',
      KIOSK: '키오스크',
    };
    return labels[channel] || channel;
  };

  const getMemberGradeBadge = (grade: string | null | undefined) => {
    if (!grade) return null;
    const gradeColors: Record<string, string> = {
      VIP: 'grade-vip',
      GOLD: 'grade-gold',
      SILVER: 'grade-silver',
      BASIC: 'grade-basic',
    };
    return <span className={`member-grade-badge ${gradeColors[grade]}`}>{grade}</span>;
  };

  const totalParty = waitingData.partySize.adult + waitingData.partySize.child + waitingData.partySize.infant;
  const canCall = waitingData.callCount < 3 && waitingData.status === 'WAITING';
  const canEnter = waitingData.status === 'WAITING' || waitingData.status === 'CALLED';
  const canCancel = waitingData.status === 'WAITING' || waitingData.status === 'CALLED';

  const handleSaveMemo = () => {
    onSaveMemo(waitingData.id, memo);
    setIsEditingMemo(false);
  };

  const handleCall = () => {
    onCall(waitingData.id);
  };

  const handleEnter = () => {
    onEnter(waitingData.id);
    onClose();
  };

  const handleCancel = () => {
    if (window.confirm('대기를 취소하시겠습니까?')) {
      onCancel(waitingData.id);
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal detail-modal">
        <div className="modal-header">
          <div className="modal-title-row">
            <h2 className="modal-title">대기 상세 정보</h2>
            <span className={`status-badge-lg ${getStatusClass(waitingData.status)}`}>
              {getStatusLabel(waitingData.status)}
            </span>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {/* 기본 정보 */}
          <div className="detail-section">
            <h3 className="detail-section-title">기본 정보</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">대기번호</span>
                <span className="detail-value waiting-number-lg">{waitingData.number}번</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">고객명</span>
                <span className="detail-value">
                  {waitingData.customerName}
                  {getMemberGradeBadge(waitingData.memberGrade)}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">연락처</span>
                <span className="detail-value">{waitingData.phoneNumber || waitingData.contact}</span>
              </div>
              {waitingData.email && (
                <div className="detail-item">
                  <span className="detail-label">이메일</span>
                  <span className="detail-value">{waitingData.email}</span>
                </div>
              )}
              <div className="detail-item">
                <span className="detail-label">인원</span>
                <span className="detail-value">
                  총 {totalParty}명 (성인 {waitingData.partySize.adult} / 어린이 {waitingData.partySize.child} / 유아 {waitingData.partySize.infant})
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">등록채널</span>
                <span className="detail-value">
                  <span className={`channel-badge channel-${waitingData.channel.toLowerCase()}`}>
                    {getChannelLabel(waitingData.channel)}
                  </span>
                </span>
              </div>
              {waitingData.roomNumber && (
                <div className="detail-item">
                  <span className="detail-label">객실번호</span>
                  <span className="detail-value">{waitingData.roomNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* 대기 정보 */}
          <div className="detail-section">
            <h3 className="detail-section-title">대기 정보</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">등록시간</span>
                <span className="detail-value">{waitingData.registeredAt}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">대기시간</span>
                <span className={`detail-value ${waitingData.overtimeMinutes > 0 ? 'text-danger' : ''}`}>
                  {waitingData.waitingMinutes}분
                  {waitingData.overtimeMinutes > 0 && ` (${waitingData.overtimeMinutes}분 초과)`}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">호출횟수</span>
                <span className={`detail-value ${waitingData.callCount >= 3 ? 'text-danger' : ''}`}>
                  {waitingData.callCount}/3회
                </span>
              </div>
              {waitingData.lastCalledAt && (
                <div className="detail-item">
                  <span className="detail-label">마지막 호출</span>
                  <span className="detail-value">{waitingData.lastCalledAt}</span>
                </div>
              )}
            </div>
          </div>

          {/* 요청사항 */}
          {waitingData.requests && waitingData.requests.length > 0 && (
            <div className="detail-section">
              <h3 className="detail-section-title">고객 요청사항</h3>
              <div className="requests-list">
                {waitingData.requests.map((request, index) => (
                  <span key={index} className="request-tag">{request}</span>
                ))}
              </div>
            </div>
          )}

          {/* 직원 메모 */}
          <div className="detail-section">
            <div className="detail-section-header">
              <h3 className="detail-section-title">직원 메모</h3>
              {!isEditingMemo && (
                <button className="edit-memo-btn" onClick={() => setIsEditingMemo(true)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  편집
                </button>
              )}
            </div>
            {isEditingMemo ? (
              <div className="memo-edit-area">
                <textarea
                  className="memo-textarea"
                  placeholder="메모를 입력하세요 (예: 휠체어 이용, 프로포즈 예정)"
                  rows={3}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                />
                <div className="memo-actions">
                  <button className="btn-cancel-sm" onClick={() => {
                    setMemo(waitingData.staffMemo || '');
                    setIsEditingMemo(false);
                  }}>
                    취소
                  </button>
                  <button className="btn-save-sm" onClick={handleSaveMemo}>
                    저장
                  </button>
                </div>
              </div>
            ) : (
              <div className="memo-display">
                {memo ? memo : <span className="text-muted">등록된 메모가 없습니다</span>}
              </div>
            )}
          </div>

          {/* 상태 변경 이력 */}
          {waitingData.statusHistory && waitingData.statusHistory.length > 0 && (
            <div className="detail-section">
              <h3 className="detail-section-title">상태 변경 이력</h3>
              <div className="status-history">
                {waitingData.statusHistory.map((item, index) => (
                  <div key={index} className="history-item">
                    <span className={`status-dot ${getStatusClass(item.status)}`}></span>
                    <span className="history-status">{getStatusLabel(item.status)}</span>
                    <span className="history-time">{item.changedAt}</span>
                    <span className="history-by">{item.changedBy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer detail-footer">
          <div className="footer-left">
            <button
              className="btn-action btn-cancel-action"
              onClick={handleCancel}
              disabled={!canCancel}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
              취소
            </button>
          </div>
          <div className="footer-right">
            <button
              className="btn-action btn-call-action"
              onClick={handleCall}
              disabled={!canCall}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              호출 ({waitingData.callCount}/3)
            </button>
            <button
              className="btn-action btn-enter-action"
              onClick={handleEnter}
              disabled={!canEnter}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 13l4 4L19 7" />
              </svg>
              입장
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaitingDetailModal;
