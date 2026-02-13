import { useState } from 'react'
import Header from './components/Header'
import WaitingManagement from './pages/WaitingManagement'
import TableReservationManagement from './pages/TableReservationManagement'
import type { WaitingCard } from './types/waiting'

type TabType = '테이블예약관리' | '웨이팅관리';

// 공통 웨이팅 목업 데이터
const initialWaitingData: WaitingCard[] = [
  {
    id: 1,
    number: 1,
    customerName: '',
    contact: '010-1234-5678',
    phoneNumber: '010-1234-5678',
    partySize: { adult: 2, child: 0, infant: 0 },
    registeredAt: '2026-02-05 13:05:00',
    waitingMinutes: 102,
    overtimeMinutes: 0,
    callCount: 0,
    status: 'WAITING',
    channel: 'WALK_IN',
    requests: [],
    staffMemo: '',
    statusHistory: [
      { status: 'WAITING', changedAt: '2026-02-05 13:05:00', changedBy: '시스템' },
    ],
  },
  {
    id: 2,
    number: 2,
    customerName: '김예인',
    contact: 'yein@dowhat.io',
    email: 'yein@dowhat.io',
    phoneNumber: '',
    partySize: { adult: 1, child: 0, infant: 0 },
    registeredAt: '2026-02-05 11:01:13',
    waitingMinutes: 125,
    overtimeMinutes: 105,
    callCount: 0,
    status: 'WAITING',
    channel: 'APP',
    roomNumber: '1205',
    requests: [],
    staffMemo: '',
    statusHistory: [
      { status: 'WAITING', changedAt: '2026-02-05 11:01:13', changedBy: '시스템' },
    ],
  },
  {
    id: 3,
    number: 3,
    customerName: '',
    contact: '010-9999-3333',
    phoneNumber: '010-9999-3333',
    partySize: { adult: 3, child: 1, infant: 0 },
    registeredAt: '2026-02-05 11:00:00',
    waitingMinutes: 5,
    overtimeMinutes: 0,
    callCount: 0,
    status: 'CANCELLED',
    channel: 'KIOSK',
    requests: [],
    staffMemo: '',
    statusHistory: [
      { status: 'WAITING', changedAt: '2026-02-05 11:00:00', changedBy: '시스템' },
      { status: 'CANCELLED', changedAt: '2026-02-05 11:05:32', changedBy: '관리자' },
    ],
  },
];

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('테이블예약관리');
  const [waitingList, setWaitingList] = useState<WaitingCard[]>(initialWaitingData);

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      <Header />

      {/* Tab Bar */}
      <div className="tab-bar">
        <div
          className={`tab-item ${activeTab === '테이블예약관리' ? '' : 'inactive'}`}
          onClick={() => setActiveTab('테이블예약관리')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          <span>테이블 예약 관리</span>
          <button className="tab-close" onClick={(e) => e.stopPropagation()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div
          className={`tab-item ${activeTab === '웨이팅관리' ? '' : 'inactive'}`}
          onClick={() => setActiveTab('웨이팅관리')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <span>웨이팅 관리</span>
          <button className="tab-close" onClick={(e) => e.stopPropagation()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Page Content */}
      {activeTab === '테이블예약관리' ? (
        <TableReservationManagement
          waitingList={waitingList}
          setWaitingList={setWaitingList}
        />
      ) : (
        <WaitingManagement
          waitingList={waitingList}
          setWaitingList={setWaitingList}
        />
      )}
    </div>
  )
}

export default App
