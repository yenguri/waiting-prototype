const Header = () => {
  return (
    <header className="header">
      <div className="header-left">
        <button className="hamburger-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="logo">
          <svg className="logo-icon" viewBox="0 0 32 32" fill="none">
            <path d="M16 4L6 9L16 14L26 9L16 4Z" fill="#C9A227"/>
            <path d="M16 14L6 9V19L16 24V14Z" fill="#B8922A"/>
            <path d="M16 14V24L26 19V9L16 14Z" fill="#D4AF37"/>
          </svg>
          <span>PARNAS</span>
        </div>

        <div className="outlet-selector">
          <span>Westin Club Check-in</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>

      <div className="header-right">
        <div className="user-info">
          <div className="user-name">홍길동</div>
          <div className="user-last-login">최근 접속 2026-02-05 10:08:10</div>
        </div>
        <div className="user-avatar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="1.5">
            <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <button className="hamburger-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#ccc">
            <circle cx="12" cy="5" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="19" r="1.5" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Header;
