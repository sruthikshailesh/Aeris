import { useState } from 'react';
import { AnalyticsView } from '../analytics/AnalyticsView';
import { ExplorerView } from '../explorer/ExplorerView';

type ForecastTab = 'charts' | 'map';

export function ForecastView() {
  const [tab, setTab] = useState<ForecastTab>('charts');

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-md border border-line bg-surface p-0.5 text-sm"
          role="tablist"
          aria-label="Forecast views"
        >
          {([
            { id: 'charts', label: 'Charts & history' },
            { id: 'map', label: 'Radar & world map' },
          ] as const).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`rounded px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-surface-subtle text-ink'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'charts' ? <AnalyticsView /> : <ExplorerView />}
    </div>
  );
}
