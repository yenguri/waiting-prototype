import { useState, useRef, useEffect } from 'react';
import type { WaitingCard, WalkInFormData } from '../types/waiting';
import WalkInModal from '../components/WalkInModal';
import WaitingDetailModal from '../components/WaitingDetailModal';
import DevGuide from '../components/DevGuide';

// 개발자 가이드 항목
const devGuideItems = [
  {
    id: 'waiting-tab-rename',
    label: '웨이팅 탭',
    spec: {
      summary: '좌측 패널에서 웨이팅 대기열을 관리한다',
      trigger: '"웨이팅" 탭 클릭',
      action: '대기 중인 웨이팅 목록 표시\n대기/취소 필터로 목록 전환',
      result: '대기 건수와 현재 대기 시간 표시',
      note: '기존 "현장대기"에서 "웨이팅"으로 명칭 변경',
    },
    targetSelector: '[data-guide="waiting-tab"]',
  },
  {
    id: 'remote-waiting-card',
    label: '원격 웨이팅 카드',
    spec: {
      summary: '스마트버틀러로 등록된 웨이팅의\n고객 정보를 표시한다',
      trigger: '스마트버틀러에서 웨이팅 등록 시',
      action: '카드 헤더에 고객 정보 표시',
      result: '원격: (고객명 / 객실번호 / 연락처)\n현장: (연락처)만 표시',
      exception: '비회원 원격 등록 시\n고객명 대신 "비회원" 표시',
    },
    targetSelector: '[data-guide="waiting-card"]',
  },
  {
    id: 'walkin-modal',
    label: '현장 대기 추가',
    spec: {
      summary: '현장에서 직접 웨이팅을 등록한다',
      trigger: '"추가" 버튼 클릭',
      action: '[발송 방식] 휴대폰/이메일 선택\n[인원수] 성인/어린이/유아/유아의자 입력',
      result: '등록 완료 시 웨이팅 목록에 추가',
      note: '인원수는 성인/어린이/유아(유아의자)\n형식으로 표시',
    },
    targetSelector: '[data-guide="walkin-add-btn"]',
  },
];

interface TableReservationManagementProps {
  waitingList: WaitingCard[];
  setWaitingList: React.Dispatch<React.SetStateAction<WaitingCard[]>>;
}

type WaitingTabType = '외부채널예약' | '예약대기' | '웨이팅';
type ReservationTabType = '예약리스트' | '취소/노쇼리스트' | 'TO-GO' | '전체예약';
type WaitingFilterType = '대기' | '취소';

// 알림 발송 내역 타입
interface NotificationHistory {
  no: number;
  type: '알림톡' | '이메일';
  templateName: string;
  status: '발송완료' | '발송실패' | '발송중';
  sentAt: string;
}

// 테이블 타입
interface TableItem {
  id: string;
  name: string;
  capacity: number;
  status: 'empty' | 'occupied' | 'reserved';
  seatedWaiting?: WaitingCard;
  seatedAt?: string;
}

// 테이블 초기 데이터
const initialTables: TableItem[] = [
  { id: 'A1', name: 'A1', capacity: 2, status: 'empty' },
  { id: 'A2', name: 'A2', capacity: 2, status: 'empty' },
  { id: 'A3', name: 'A3', capacity: 4, status: 'empty' },
  { id: 'B1', name: 'B1', capacity: 4, status: 'empty' },
  { id: 'B2', name: 'B2', capacity: 4, status: 'empty' },
  { id: 'B3', name: 'B3', capacity: 6, status: 'empty' },
  { id: 'C1', name: 'C1', capacity: 6, status: 'empty' },
  { id: 'C2', name: 'C2', capacity: 8, status: 'empty' },
];

const TableReservationManagement = ({ waitingList, setWaitingList }: TableReservationManagementProps) => {
  const [selectedDate, setSelectedDate] = useState('2026-02-05');
  const [waitingTab, setWaitingTab] = useState<WaitingTabType>('웨이팅');
  const [waitingFilter, setWaitingFilter] = useState<WaitingFilterType>('대기');
  const [reservationTab, setReservationTab] = useState<ReservationTabType>('예약리스트');

  // 모달 상태
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isNotificationHistoryOpen, setIsNotificationHistoryOpen] = useState(false);
  const [selectedWaiting, setSelectedWaiting] = useState<WaitingCard | null>(null);
  const [notificationHistory, setNotificationHistory] = useState<NotificationHistory[]>([]);

  // Toast
  const [toasts, setToasts] = useState<string[]>([]);

  // 테이블 상태
  const [tables, setTables] = useState<TableItem[]>(initialTables);

  // 드래그 중인 웨이팅
  const [draggedWaiting, setDraggedWaiting] = useState<WaitingCard | null>(null);

  // 컨텍스트 메뉴 상태
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    tableId: string | null;
  }>({ visible: false, x: 0, y: 0, tableId: null });

  const contextMenuRef = useRef<HTMLDivElement>(null);

  // 컨텍스트 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(prev => ({ ...prev, visible: false }));
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const getDayOfWeek = (dateStr: string) => {
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const date = new Date(dateStr);
    return days[date.getDay()];
  };

  const handleDateChange = (direction: 'prev' | 'next') => {
    const date = new Date(selectedDate);
    if (direction === 'prev') {
      date.setDate(date.getDate() - 1);
    } else {
      date.setDate(date.getDate() + 1);
    }
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const showToast = (message: string) => {
    setToasts(prev => [...prev, message]);
    setTimeout(() => {
      setToasts(prev => prev.slice(1));
    }, 3000);
  };

  const removeToast = (index: number) => {
    setToasts(prev => prev.filter((_, i) => i !== index));
  };

  // 대기열 요약 계산
  const waitingCount = waitingList.filter(w => w.status === 'WAITING' || w.status === 'CALLED').length;
  const currentWaitingTime = waitingList.length > 0
    ? Math.max(...waitingList.filter(w => w.status === 'WAITING' || w.status === 'CALLED').map(w => w.waitingMinutes + w.overtimeMinutes))
    : 0;

  // 필터링된 대기 목록
  const filteredWaitingList = waitingList.filter(card => {
    if (waitingFilter === '대기') {
      return card.status === 'WAITING' || card.status === 'CALLED';
    } else {
      return card.status === 'CANCELLED' || card.status === 'NO_SHOW';
    }
  });

  // 워크인 등록 처리 (PRD B-2)
  const handleWalkInSubmit = (data: WalkInFormData) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const contact = data.notificationChannel === 'phone' ? data.phoneNumber : data.email;

    const newWaiting: WaitingCard = {
      id: Date.now(),
      number: waitingList.length + 1,
      customerName: '',
      contact: contact,
      phoneNumber: data.phoneNumber,
      email: data.email,
      partySize: data.partySize,
      highChairCount: data.highChairCount,
      registeredAt: formattedDate,
      waitingMinutes: 0,
      overtimeMinutes: 0,
      callCount: 0,
      status: 'WAITING',
      channel: 'WALK_IN',
      requests: [],
      staffMemo: '',
      statusHistory: [
        { status: 'WAITING', changedAt: formattedDate, changedBy: '관리자' },
      ],
    };
    setWaitingList([...waitingList, newWaiting]);
    showToast('대기가 등록되었습니다.');
  };

  // 호출 처리 (PRD B-1-1)
  const handleCall = (id: number) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    setWaitingList(prev => prev.map(card => {
      if (card.id === id && card.callCount < 3) {
        const newHistory = [
          ...(card.statusHistory || []),
          { status: 'CALLED' as const, changedAt: formattedDate, changedBy: '관리자' },
        ];
        return {
          ...card,
          callCount: card.callCount + 1,
          lastCalledAt: formattedDate,
          status: 'CALLED' as const,
          statusHistory: newHistory,
        };
      }
      return card;
    }));

    // 선택된 웨이팅 데이터 업데이트
    if (selectedWaiting && selectedWaiting.id === id) {
      setSelectedWaiting(prev => prev ? {
        ...prev,
        callCount: prev.callCount + 1,
        lastCalledAt: formattedDate,
        status: 'CALLED',
      } : null);
    }

    showToast('호출하였습니다.');
  };

  // 입장 처리 (PRD B-1-1)
  const handleEnter = (id: number) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    setWaitingList(prev => prev.map(card => {
      if (card.id === id) {
        return {
          ...card,
          status: 'ENTERED' as const,
          statusHistory: [
            ...(card.statusHistory || []),
            { status: 'ENTERED' as const, changedAt: formattedDate, changedBy: '관리자' },
          ],
        };
      }
      return card;
    }));
    showToast('입장 처리되었습니다.');
  };

  // 취소 처리 (PRD B-1-1)
  const handleCancel = (id: number) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    setWaitingList(prev => prev.map(card => {
      if (card.id === id) {
        return {
          ...card,
          status: 'CANCELLED' as const,
          statusHistory: [
            ...(card.statusHistory || []),
            { status: 'CANCELLED' as const, changedAt: formattedDate, changedBy: '관리자' },
          ],
        };
      }
      return card;
    }));
    showToast('취소 처리되었습니다.');
  };

  // 메모 저장 (PRD B-3)
  const handleSaveMemo = (id: number, memo: string) => {
    setWaitingList(prev => prev.map(card => {
      if (card.id === id) {
        return { ...card, staffMemo: memo };
      }
      return card;
    }));

    if (selectedWaiting && selectedWaiting.id === id) {
      setSelectedWaiting(prev => prev ? { ...prev, staffMemo: memo } : null);
    }
    showToast('메모가 저장되었습니다.');
  };

  // 인원 포맷팅: 성인/어린이/유아(유아의자)
  const formatPartySize = (partySize: { adult: number; child: number; infant: number }, highChairCount?: number) => {
    const base = `${partySize.adult}/${partySize.child}/${partySize.infant}`;
    if (highChairCount && highChairCount > 0) {
      return `${base}(${highChairCount})`;
    }
    return base;
  };

  // 드래그 시작
  const handleDragStart = (e: React.DragEvent, card: WaitingCard) => {
    setDraggedWaiting(card);
    e.dataTransfer.effectAllowed = 'move';
  };

  // 드래그 종료
  const handleDragEnd = () => {
    setDraggedWaiting(null);
  };

  // 테이블 위에 드래그 오버
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // 테이블에 드롭 (착석 처리)
  const handleDrop = (e: React.DragEvent, tableId: string) => {
    e.preventDefault();
    if (!draggedWaiting) return;

    const table = tables.find(t => t.id === tableId);
    if (!table || table.status === 'occupied') {
      showToast('이미 사용 중인 테이블입니다.');
      return;
    }

    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    // 테이블 상태 업데이트
    setTables(prev => prev.map(t => {
      if (t.id === tableId) {
        return {
          ...t,
          status: 'occupied' as const,
          seatedWaiting: draggedWaiting,
          seatedAt: formattedDate,
        };
      }
      return t;
    }));

    // 웨이팅 상태를 ENTERED로 변경
    setWaitingList(prev => prev.map(card => {
      if (card.id === draggedWaiting.id) {
        return {
          ...card,
          status: 'ENTERED' as const,
          statusHistory: [
            ...(card.statusHistory || []),
            { status: 'ENTERED' as const, changedAt: formattedDate, changedBy: '관리자' },
          ],
        };
      }
      return card;
    }));

    setDraggedWaiting(null);
    showToast(`${draggedWaiting.number}번 고객이 ${tableId} 테이블에 착석했습니다.`);
  };

  // 테이블 우클릭 (컨텍스트 메뉴)
  const handleTableContextMenu = (e: React.MouseEvent, tableId: string) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      tableId,
    });
  };

  // 테이블 예약 취소 (빈 테이블로)
  const handleClearTable = () => {
    if (!contextMenu.tableId) return;

    const table = tables.find(t => t.id === contextMenu.tableId);
    if (table?.seatedWaiting) {
      // 웨이팅 목록에서 해당 고객을 취소 상태로 변경
      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      setWaitingList(prev => prev.map(card => {
        if (card.id === table.seatedWaiting?.id) {
          return {
            ...card,
            status: 'CANCELLED' as const,
            statusHistory: [
              ...(card.statusHistory || []),
              { status: 'CANCELLED' as const, changedAt: formattedDate, changedBy: '관리자' },
            ],
          };
        }
        return card;
      }));
    }

    setTables(prev => prev.map(t => {
      if (t.id === contextMenu.tableId) {
        return {
          ...t,
          status: 'empty' as const,
          seatedWaiting: undefined,
          seatedAt: undefined,
        };
      }
      return t;
    }));

    setContextMenu(prev => ({ ...prev, visible: false }));
    showToast('테이블이 비워졌습니다.');
  };

  return (
    <div className="table-reservation-page">
      {/* 개발자 가이드 */}
      <DevGuide items={devGuideItems} />

      {/* Top Bar */}
      <div className="top-bar">
        <div className="top-bar-left">
          <div className="date-selector">
            <button className="date-btn today">T</button>
            <button className="date-btn" onClick={() => handleDateChange('prev')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="date-text">{selectedDate} {getDayOfWeek(selectedDate)}</span>
            <button className="date-btn" onClick={() => handleDateChange('next')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
            <button className="date-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
          <div className="time-range-selector">
            <span>All Day (00:00 ~ 23:59)</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>
        <div className="top-bar-right">
          <button className="icon-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>
          <button className="icon-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button className="icon-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
          </button>
          <button className="icon-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
          <button className="outline-btn">고객 조회</button>
          <button className="outline-btn">공지사항</button>
          <button className="outline-btn disabled">임시 저장 (0)</button>
          <button className="primary-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14m-7-7h14" />
            </svg>
            예약 생성
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Left Panel - Waiting List */}
        <div className="waiting-panel">
          <div className="waiting-tabs">
            <button
              className={`waiting-tab ${waitingTab === '외부채널예약' ? 'active' : ''}`}
              onClick={() => setWaitingTab('외부채널예약')}
            >
              외부채널예약 0
            </button>
            <button
              className={`waiting-tab ${waitingTab === '예약대기' ? 'active' : ''}`}
              onClick={() => setWaitingTab('예약대기')}
            >
              예약 대기 0
            </button>
            <button
              className={`waiting-tab ${waitingTab === '웨이팅' ? 'active' : ''}`}
              onClick={() => setWaitingTab('웨이팅')}
              data-guide="waiting-tab"
            >
              웨이팅 {waitingCount}
            </button>
            <button className="panel-collapse-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          </div>

          <div className="waiting-controls">
            <div className="waiting-filter-btns">
              <button
                className={`filter-toggle-btn ${waitingFilter === '대기' ? 'active' : ''}`}
                onClick={() => setWaitingFilter('대기')}
              >
                대기
              </button>
              <button
                className={`filter-toggle-btn ${waitingFilter === '취소' ? 'active' : ''}`}
                onClick={() => setWaitingFilter('취소')}
              >
                취소
              </button>
            </div>
            <span className="waiting-time-info">현재 대기 시간 : {currentWaitingTime} 분</span>
            <button className="add-btn" onClick={() => setIsWalkInModalOpen(true)} data-guide="walkin-add-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14m-7-7h14" />
              </svg>
              추가
            </button>
          </div>

          <div className="waiting-list">
            {filteredWaitingList.map((card, index) => {
              // 원격 웨이팅 카드 가이드를 위해 첫 번째 원격 카드(APP/KIOSK)에만 data-guide 적용
              const firstRemoteIndex = filteredWaitingList.findIndex(c => c.channel !== 'WALK_IN');
              const isFirstRemoteCard = index === firstRemoteIndex;

              return (
              <div
                key={card.id}
                className={`waiting-card ${card.status === 'CANCELLED' || card.status === 'NO_SHOW' ? 'cancelled' : ''} ${card.status === 'WAITING' || card.status === 'CALLED' ? 'draggable' : ''}`}
                draggable={card.status === 'WAITING' || card.status === 'CALLED'}
                onDragStart={(e) => handleDragStart(e, card)}
                onDragEnd={handleDragEnd}
                {...(isFirstRemoteCard ? { 'data-guide': 'waiting-card' } : {})}
              >
                <div className="waiting-card-header">
                  <div className="waiting-number-info">
                    <span className="waiting-number">{card.number}번</span>
                    {card.channel !== 'WALK_IN' && card.customerName ? (
                      <span className="waiting-contact">
                        ({card.customerName}{card.roomNumber ? ` / ${card.roomNumber}` : ''} / {card.contact})
                      </span>
                    ) : (
                      <span className="waiting-contact">({card.contact})</span>
                    )}
                  </div>
                  <div className="waiting-party">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    {formatPartySize(card.partySize, card.highChairCount)}
                  </div>
                </div>
                <div className="waiting-card-body">
                  <div className="waiting-time-detail">
                    <span className="registered-time">{card.registeredAt}</span>
                    <span className="waiting-duration text-danger">
                      +{card.waitingMinutes}분 대기 ({card.overtimeMinutes}분 초과)
                    </span>
                  </div>
                </div>
                <div className="waiting-card-actions">
                  <button
                    className="action-btn cancel"
                    onClick={() => {
                      if (window.confirm('대기를 취소하시겠습니까?')) {
                        handleCancel(card.id);
                      }
                    }}
                    disabled={card.status === 'CANCELLED' || card.status === 'NO_SHOW'}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <button
                    className="action-btn memo"
                    onClick={() => {
                      setSelectedWaiting(card);
                      // 목업 데이터
                      setNotificationHistory([
                        { no: 1, type: '알림톡', templateName: '웨이팅 등록 안내', status: '발송완료', sentAt: '2026-02-05 11:01:15' },
                        { no: 2, type: '알림톡', templateName: '순번 임박 알림', status: '발송완료', sentAt: '2026-02-05 11:10:22' },
                        { no: 3, type: '이메일', templateName: '웨이팅 호출 안내', status: '발송완료', sentAt: '2026-02-05 11:15:30' },
                      ]);
                      setIsNotificationHistoryOpen(true);
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                      <path d="M14 2v6h6" fill="none" stroke="white" strokeWidth="1.5" />
                    </svg>
                  </button>
                  <button
                    className={`action-btn call ${card.callCount >= 3 ? 'disabled' : ''}`}
                    onClick={() => handleCall(card.id)}
                    disabled={card.callCount >= 3 || card.status === 'CANCELLED' || card.status === 'NO_SHOW'}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                  </button>
                  <span className={`call-count ${card.callCount >= 3 ? 'maxed' : ''}`}>({card.callCount}/3)</span>
                </div>
              </div>
              );
            })}
            {filteredWaitingList.length === 0 && (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#999' }}>
                {waitingFilter === '대기' ? '대기 중인 고객이 없습니다' : '취소된 대기가 없습니다'}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Table View */}
        <div className="table-view-panel">
          <div className="table-layout">
            <div className="table-layout-header">
              <h3>테이블 레이아웃</h3>
              <span className="table-count">
                사용 중: {tables.filter(t => t.status === 'occupied').length} / {tables.length}
              </span>
            </div>
            <div className="table-grid">
              {tables.map((table) => (
                <div
                  key={table.id}
                  className={`table-item ${table.status} ${draggedWaiting ? 'droppable' : ''}`}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, table.id)}
                  onContextMenu={(e) => handleTableContextMenu(e, table.id)}
                >
                  <div className="table-name">{table.name}</div>
                  <div className="table-capacity">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    {table.capacity}
                  </div>
                  {table.status === 'occupied' && table.seatedWaiting && (
                    <div className="table-seated-info">
                      <span className="seated-number">{table.seatedWaiting.number}번</span>
                      <span className="seated-contact">{table.seatedWaiting.contact}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Panel - Reservation List */}
      <div className="reservation-panel">
        <div className="reservation-header">
          <div className="reservation-tabs">
            {(['예약리스트', '취소/노쇼리스트', 'TO-GO', '전체예약'] as ReservationTabType[]).map((tab) => (
              <button
                key={tab}
                className={`reservation-tab ${reservationTab === tab ? 'active' : ''}`}
                onClick={() => setReservationTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="reservation-summary">
            <span>전체 <strong>0</strong></span>
            <span>성인 <strong>0</strong></span>
            <span>어린이 <strong>0</strong></span>
            <span>유아 <strong>0</strong></span>
            <button className="icon-btn-sm">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4m0-4h.01" />
              </svg>
            </button>
            <button className="icon-btn-sm">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        <div className="reservation-filters">
          <div className="search-input-wrapper">
            <input type="text" placeholder="테이블번호, 고객명, 전화번호, 메모" />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </div>
          <select className="filter-select">
            <option>예약 채널 선택</option>
          </select>
          <select className="filter-select">
            <option>예약 상태 선택</option>
          </select>
          <select className="filter-select">
            <option>직접 상태 선택</option>
          </select>
          <button className="search-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            검색
          </button>
        </div>

        <div className="reservation-table-container">
          <table className="reservation-table">
            <thead>
              <tr>
                <th>예약상태 <span className="sort-icon">↕</span></th>
                <th>예약번호 <span className="sort-icon">↕</span></th>
                <th>테이블 번호 <span className="sort-icon">↕</span></th>
                <th>시작시간 <span className="sort-icon">↕</span></th>
                <th>예약채널 <span className="sort-icon">↕</span></th>
                <th>고객명 <span className="sort-icon">↕</span></th>
                <th>태그 <span className="sort-icon">↕</span></th>
                <th>커버수 <span className="sort-icon">↕</span></th>
                <th>성인 <span className="sort-icon">↕</span></th>
                <th>어린이 <span className="sort-icon">↕</span></th>
                <th>유아 <span className="sort-icon">↕</span></th>
                <th>케이크 <span className="sort-icon">↕</span></th>
                <th>유아의자 <span className="sort-icon">↕</span></th>
                <th>고객 전화번호 <span className="sort-icon">↕</span></th>
                <th>예약 생성일 <span className="sort-icon">↕</span></th>
                <th>고객요청 <span className="sort-icon">↕</span></th>
                <th>직원메모 <span className="sort-icon">↕</span></th>
                <th>기능</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={18} className="empty-message">
                  조회된 데이터가 존재하지 않습니다.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 워크인 등록 모달 (PRD B-2) */}
      <WalkInModal
        isOpen={isWalkInModalOpen}
        onClose={() => setIsWalkInModalOpen(false)}
        onSubmit={handleWalkInSubmit}
      />

      {/* 고객 상세 모달 (PRD B-3) */}
      <WaitingDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        waitingData={selectedWaiting}
        onCall={handleCall}
        onEnter={handleEnter}
        onCancel={handleCancel}
        onSaveMemo={handleSaveMemo}
      />

      {/* 알림톡/이메일 발송 내역 모달 */}
      {isNotificationHistoryOpen && (
        <div className="modal-overlay">
          <div className="modal notification-history-modal">
            <div className="modal-header">
              <h2 className="modal-title">웨이팅 알림톡/이메일 발송 내역</h2>
              <button className="modal-close" onClick={() => setIsNotificationHistoryOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <table className="notification-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>발송타입</th>
                    <th>템플릿명</th>
                    <th>발송상태</th>
                    <th>발송일자</th>
                  </tr>
                </thead>
                <tbody>
                  {notificationHistory.length > 0 ? (
                    notificationHistory.map((item) => (
                      <tr key={item.no}>
                        <td>{item.no}</td>
                        <td>{item.type}</td>
                        <td>{item.templateName}</td>
                        <td>{item.status}</td>
                        <td>{item.sentAt}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="empty-message">
                        발송 내역이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setIsNotificationHistoryOpen(false)}>
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast, index) => (
          <div key={index} className="toast">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <circle cx="12" cy="12" r="10" fill="#2563eb" />
              <path d="M8 12l3 3 5-6" stroke="white" strokeWidth="2" fill="none" />
            </svg>
            <span>{toast}</span>
            <button className="toast-close" onClick={() => removeToast(index)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Context Menu */}
      {contextMenu.visible && (
        <div
          ref={contextMenuRef}
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button className="context-menu-item" onClick={handleClearTable}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
            예약 취소
          </button>
        </div>
      )}
    </div>
  );
};

export default TableReservationManagement;
