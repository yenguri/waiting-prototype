import { useState } from 'react';

interface GuideSpec {
  summary: string;
  trigger: string;
  action: string;
  result: string;
  exception?: string;
  note?: string;
}

interface GuideItem {
  id: string;
  label: string;
  spec: GuideSpec;
  targetSelector: string;
}

interface DevGuideProps {
  items: GuideItem[];
}

const DevGuide = ({ items }: DevGuideProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedItem, setSelectedItem] = useState<GuideItem | null>(null);

  const handleItemClick = (item: GuideItem) => {
    // 이전 하이라이트 제거
    document.querySelectorAll('.dev-highlight').forEach(el => {
      el.classList.remove('dev-highlight');
    });

    // 선택 토글
    if (selectedItem?.id === item.id) {
      setSelectedItem(null);
      return;
    }

    setSelectedItem(item);

    // 새 하이라이트 추가
    const target = document.querySelector(item.targetSelector);
    if (target) {
      target.classList.add('dev-highlight');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // 3초 후 하이라이트 제거
      setTimeout(() => {
        target.classList.remove('dev-highlight');
      }, 3000);
    }
  };

  return (
    <div className={`dev-guide ${isExpanded ? 'expanded' : ''}`}>
      <div className="dev-guide-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="dev-guide-title">
          <span className="dev-badge">DEV</span>
          <span>기능 가이드</span>
        </div>
        <button className="dev-guide-toggle">
          {isExpanded ? '접기 ▲' : '펼치기 ▼'}
        </button>
      </div>

      {isExpanded && (
        <div className="dev-guide-content">
          <div className="dev-guide-chips">
            {items.map((item) => (
              <button
                key={item.id}
                className={`dev-guide-chip ${selectedItem?.id === item.id ? 'active' : ''}`}
                onClick={() => handleItemClick(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {selectedItem && (
            <div className="dev-guide-spec">
              <div className="spec-block">
                <div className="spec-label">개요</div>
                <div className="spec-content">{selectedItem.spec.summary}</div>
              </div>
              <div className="spec-block">
                <div className="spec-label">트리거</div>
                <div className="spec-content">{selectedItem.spec.trigger}</div>
              </div>
              <div className="spec-block">
                <div className="spec-label">동작</div>
                <div className="spec-content">{selectedItem.spec.action}</div>
              </div>
              <div className="spec-block">
                <div className="spec-label">결과</div>
                <div className="spec-content">{selectedItem.spec.result}</div>
              </div>
              {selectedItem.spec.exception && (
                <div className="spec-block exception">
                  <div className="spec-label">예외</div>
                  <div className="spec-content">{selectedItem.spec.exception}</div>
                </div>
              )}
              {selectedItem.spec.note && (
                <div className="spec-block note">
                  <div className="spec-label">참고</div>
                  <div className="spec-content">{selectedItem.spec.note}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DevGuide;
