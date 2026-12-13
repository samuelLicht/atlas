import { useTranslation } from 'react-i18next'
import type { DayRoute } from '../../hooks/useDayRoutes'
import { dayColor, formatDistance, formatDuration } from '../../lib/itinerary'
import { useItinerary } from '../../state/itineraryContext'

interface DayListProps {
  routes: DayRoute[]
  onStopClick?: (placeId: string) => void
}

export default function DayList({ routes, onStopClick }: DayListProps) {
  const { t, i18n } = useTranslation()
  const { itinerary, activeDay, setActiveDay, removeStop, moveStop, moveStopToDay, removeDay } = useItinerary()

  return (
    <ol className="day-list">
      {itinerary.days.map((day, dayIndex) => {
        const route = routes[dayIndex]
        const isActive = dayIndex === activeDay
        return (
          <li
            key={day.key}
            className={`day${isActive ? ' day--active' : ''}`}
            style={{ '--day-color': dayColor(dayIndex) } as React.CSSProperties}
          >
            <div className="day-header">
              <button type="button" className="day-title" onClick={() => setActiveDay(dayIndex)} aria-pressed={isActive}>
                <span className="day-dot" />
                {t('plan.day', { number: dayIndex + 1 })}
              </button>
              {route && (route.distanceMeters > 0 || route.loading) && (
                <span className="day-summary">
                  {route.loading
                    ? t('plan.routeLoading')
                    : `${formatDistance(route.distanceMeters, i18n.language)} · ${formatDuration(route.durationSeconds)}`}
                </span>
              )}
              {itinerary.days.length > 1 && (
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => removeDay(dayIndex)}
                  aria-label={t('plan.removeDay', { number: dayIndex + 1 })}
                  title={t('plan.removeDay', { number: dayIndex + 1 })}
                >
                  ×
                </button>
              )}
            </div>
            {day.stops.length === 0 ? (
              <p className="muted day-empty">{isActive ? t('plan.emptyActiveDay') : t('plan.emptyDay')}</p>
            ) : (
              <ol className="stop-list">
                {day.stops.map((stop, stopIndex) => (
                  <li key={stop.key} className="stop">
                    <span className="stop-number">{stopIndex + 1}</span>
                    <button type="button" className="stop-name" onClick={() => onStopClick?.(stop.placeId)}>
                      <span>{stop.name}</span>
                      {stop.subtitle && <small>{stop.subtitle}</small>}
                    </button>
                    <div className="stop-actions">
                      <button
                        type="button"
                        className="icon-button"
                        disabled={stopIndex === 0}
                        onClick={() => moveStop(dayIndex, stop.key, -1)}
                        aria-label={t('plan.moveUp', { name: stop.name })}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        disabled={stopIndex === day.stops.length - 1}
                        onClick={() => moveStop(dayIndex, stop.key, 1)}
                        aria-label={t('plan.moveDown', { name: stop.name })}
                      >
                        ↓
                      </button>
                      {itinerary.days.length > 1 && (
                        <select
                          className="stop-day-select"
                          value={dayIndex}
                          onChange={(event) => moveStopToDay(dayIndex, stop.key, Number(event.target.value))}
                          aria-label={t('plan.moveToDay', { name: stop.name })}
                        >
                          {itinerary.days.map((target, targetIndex) => (
                            <option key={target.key} value={targetIndex}>
                              {t('plan.dayShort', { number: targetIndex + 1 })}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => removeStop(dayIndex, stop.key)}
                        aria-label={t('plan.removeStop', { name: stop.name })}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </li>
        )
      })}
    </ol>
  )
}
