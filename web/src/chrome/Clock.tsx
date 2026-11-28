import { useEffect, useMemo, useState } from 'react'
import './chrome.css'
import './Clock.css'

const MINUTE = 60_000

/** Wall-clock time in `tz`, e.g. "14:32 IST". Re-renders on the minute boundary, not every second. */
export default function Clock({ tz = 'Asia/Kolkata', label = 'IST' }: { tz?: string; label?: string }) {
  const fmt = useMemo(
    () => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    [tz],
  )
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    const arm = () => {
      // Re-aim at the next boundary each time so timer lateness never accumulates.
      id = setTimeout(() => {
        setNow(Date.now())
        arm()
      }, MINUTE - (Date.now() % MINUTE))
    }
    arm()
    return () => clearTimeout(id)
  }, [])

  return (
    <time className="clock" dateTime={new Date(now - (now % MINUTE)).toISOString()}>
      {`${fmt.format(now)} ${label}`}
    </time>
  )
}
