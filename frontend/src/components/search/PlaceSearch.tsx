import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { placesApi, type PlaceSummary } from '../../lib/api'
import type { LngLat } from '../../lib/geo'

interface PlaceSearchProps {
  onSelect: (place: PlaceSummary) => void
  /** Results near this point rank higher. */
  bias?: LngLat | null
  placeholder?: string
  autoFocus?: boolean
}

/** The answer for one query; while the shown query has no answer yet, the list is loading. */
type SearchAnswer = { query: string; results: PlaceSummary[] | null }

/** Search box with autocomplete for countries, cities, towns and points of interest. */
export default function PlaceSearch({ onSelect, bias, placeholder, autoFocus }: PlaceSearchProps) {
  const { t, i18n } = useTranslation()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<SearchAnswer | null>(null)
  const [highlight, setHighlight] = useState(0)
  const [open, setOpen] = useState(false)
  const debounced = useDebouncedValue(query.trim(), 300)
  const biasLat = bias ? Math.round(bias.lat) : undefined
  const biasLng = bias ? Math.round(bias.lng) : undefined

  useEffect(() => {
    if (debounced.length < 2) return
    const controller = new AbortController()
    const biasPoint = biasLat !== undefined && biasLng !== undefined ? { lat: biasLat, lng: biasLng } : undefined
    placesApi
      .search(debounced, i18n.language, biasPoint, controller.signal)
      .then((results) => {
        setAnswer({ query: debounced, results })
        setHighlight(0)
      })
      .catch(() => {
        if (!controller.signal.aborted) setAnswer({ query: debounced, results: null })
      })
    return () => controller.abort()
  }, [debounced, i18n.language, biasLat, biasLng])

  const current = answer && answer.query === debounced ? answer : null
  const status = !current ? 'loading' : current.results ? 'done' : 'error'
  const results = debounced.length >= 2 && current?.results ? current.results : []
  const showList = open && debounced.length >= 2

  const choose = (place: PlaceSummary) => {
    onSelect(place)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlight((index) => (index + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight((index) => (index - 1 + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(results[highlight])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="place-search">
      <input
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label={placeholder ?? t('search.placeholder')}
        placeholder={placeholder ?? t('search.placeholder')}
        value={query}
        autoFocus={autoFocus}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul id={listId} role="listbox" className="place-search-results">
          {status === 'loading' && <li className="place-search-status">{t('search.loading')}</li>}
          {status === 'error' && <li className="place-search-status">{t('search.error')}</li>}
          {status === 'done' && !results.length && <li className="place-search-status">{t('search.empty')}</li>}
          {results.map((place, index) => (
            <li
              key={place.id}
              role="option"
              aria-selected={index === highlight}
              className={index === highlight ? 'is-active' : undefined}
              onMouseDown={(event) => {
                event.preventDefault()
                choose(place)
              }}
              onMouseEnter={() => setHighlight(index)}
            >
              <span>{place.name}</span>
              <small>
                {t(`place.kind.${place.kind}`, { defaultValue: t('place.kind.place') })}
                {place.subtitle ? ` · ${place.subtitle}` : ''}
              </small>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
