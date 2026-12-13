import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { tripsApi, type TripDetail, type TripRole } from '../../lib/api'

interface SharePanelProps {
  tripId: string
  role: TripRole
  initial: TripDetail | null
}

const absolute = (path: string) => `${window.location.origin}${path}`

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Public read-only link, invite links for editors and the list of people in the trip. */
export default function SharePanel({ tripId, role, initial }: SharePanelProps) {
  const { t } = useTranslation()
  const [detail, setDetail] = useState<TripDetail | null>(initial)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open || (detail && detail.id === tripId)) return
    tripsApi
      .get(tripId)
      .then(setDetail)
      .catch(() => setError(true))
  }, [open, tripId, detail])

  const current = detail && detail.id === tripId ? detail : null
  const isOwner = role === 'owner'
  const shareUrl = current?.shareToken ? absolute(`/compartido/${current.shareToken}`) : null

  const doCopy = async (key: string, text: string) => {
    if (await copy(text)) {
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    }
  }

  const togglePublic = async () => {
    if (!current) return
    try {
      if (current.shareToken) {
        await tripsApi.unshare(tripId)
        setDetail({ ...current, shareToken: null })
      } else {
        const { token } = await tripsApi.share(tripId)
        setDetail({ ...current, shareToken: token })
      }
    } catch {
      setError(true)
    }
  }

  const createInvite = async () => {
    try {
      const { token } = await tripsApi.invite(tripId)
      setInviteUrl(absolute(`/invitacion/${token}`))
    } catch {
      setError(true)
    }
  }

  const removeMember = async (memberId: string) => {
    if (!current) return
    try {
      await tripsApi.removeMember(tripId, memberId)
      setDetail({ ...current, members: current.members.filter((member) => member.id !== memberId) })
    } catch {
      setError(true)
    }
  }

  return (
    <div className="share-panel">
      <button type="button" className="link-button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        {open ? t('share.hide') : t('share.show')}
      </button>
      {open && (
        <div className="share-body">
          {error && <p className="notice">{t('share.error')}</p>}
          {!current && !error && <p className="muted">{t('share.loading')}</p>}
          {current && (
            <>
              {isOwner && (
                <div className="share-block">
                  <label className="toggle">
                    <input type="checkbox" checked={Boolean(current.shareToken)} onChange={togglePublic} />
                    <span>{t('share.publicLink')}</span>
                  </label>
                  <p className="muted small">{t('share.publicHelp')}</p>
                  {shareUrl && (
                    <div className="copy-row">
                      <input readOnly value={shareUrl} aria-label={t('share.publicLink')} />
                      <button type="button" className="btn btn-ghost btn-small" onClick={() => doCopy('public', shareUrl)}>
                        {copied === 'public' ? t('share.copied') : t('share.copy')}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {isOwner && (
                <div className="share-block">
                  <p className="share-label">{t('share.inviteTitle')}</p>
                  <p className="muted small">{t('share.inviteHelp')}</p>
                  {inviteUrl ? (
                    <div className="copy-row">
                      <input readOnly value={inviteUrl} aria-label={t('share.inviteTitle')} />
                      <button type="button" className="btn btn-ghost btn-small" onClick={() => doCopy('invite', inviteUrl)}>
                        {copied === 'invite' ? t('share.copied') : t('share.copy')}
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-small" onClick={createInvite}>
                      {t('share.createInvite')}
                    </button>
                  )}
                </div>
              )}
              <div className="share-block">
                <p className="share-label">{t('share.people')}</p>
                <ul className="people">
                  <li>
                    {current.owner.name} <span className="muted">· {t('share.roles.owner')}</span>
                  </li>
                  {current.members.map((member) => (
                    <li key={member.id}>
                      {member.name} <span className="muted">· {t(`share.roles.${member.role}`)}</span>
                      {isOwner && (
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => removeMember(member.id)}
                          aria-label={t('share.remove', { name: member.name })}
                        >
                          ×
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
