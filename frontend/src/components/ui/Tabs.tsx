import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  tamilLabel?: string;
  content: ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  defaultTabId?: string;
  activeTabId?: string;
  onTabChange?: (tabId: string) => void;
  surface?: 'dark' | 'light';
  className?: string;
}

export function Tabs({
  tabs,
  defaultTabId,
  activeTabId,
  onTabChange,
  surface = 'light',
  className = '',
}: TabsProps) {
  const baseId = useId();
  const [internalId, setInternalId] = useState(defaultTabId || tabs[0]?.id || '');
  const currentId = activeTabId !== undefined ? activeTabId : internalId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isDark = surface === 'dark';

  function selectTab(nextId: string) {
    if (activeTabId === undefined) {
      setInternalId(nextId);
    }
    onTabChange?.(nextId);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length === 0) return;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const target = tabs[nextIndex];
      if (target) {
        selectTab(target.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  }

  const activeTab = tabs.find((t) => t.id === currentId) || tabs[0];

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-orientation="horizontal"
        className={cn(
          'inline-flex flex-wrap gap-1 rounded-lg border p-1',
          isDark ? 'border-[#B9A16A]/30 bg-[#10271D]' : 'border-[#242923]/15 bg-[#F3EBD8]'
        )}
      >
        {tabs.map((tab, index) => {
          const isSelected = tab.id === activeTab?.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'cursor-pointer rounded-md px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-colors duration-150',
                isSelected
                  ? isDark
                    ? 'bg-[#183629] text-[#B9A16A]'
                    : 'bg-[#183629] text-[#FAF7EF]'
                  : isDark
                    ? 'text-[#FAF7EF]/70 hover:text-[#FAF7EF]'
                    : 'text-[#242923]/75 hover:text-[#10271D]'
              )}
            >
              {tab.tamilLabel && (
                <span className="font-tamil mr-1.5 text-[11px] font-medium opacity-80">
                  {tab.tamilLabel}
                </span>
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab && (
        <div
          id={`${baseId}-panel-${activeTab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          tabIndex={0}
          className="mt-5"
        >
          {activeTab.content}
        </div>
      )}
    </div>
  );
}
