export type ProjectId = 'agents' | 'meetassist' | 'resolve' | 'uomi' | 'migration' | 'aarcs' | 'robotarm'

type YearMonth = `${number}-${number}`

/** A looping clip in both formats (webm first, mp4 as the fallback) with its still and a description. */
export type VideoAsset = { webm: string; mp4: string; poster: string; label: string }

/** The showreel: the landscape cut, an optional portrait cut for portrait screens, and its running time as shown (m:ss). */
export type Reel = VideoAsset & { duration: string; portrait?: Omit<VideoAsset, 'label'> }

export type Project = {
  id: ProjectId
  title: string
  kicker: string
  summary: string
  story: string
  built: string[]
  stack: string[]
  links?: { label: string; href: string }[]
  video?: VideoAsset
  images?: { src: string; alt: string }[]
  nda?: boolean
}

export type Role = {
  org: string
  title: string
  start: YearMonth
  end: YearMonth | 'present'
  summary: string
}

export type Passage = {
  id: string
  text: string
  target: ProjectId | 'about' | 'earlier'
}

export type Content = {
  person: {
    name: 'Prem B'
    title: 'AI Engineer'
    positioning: string
    location: 'Chennai, India'
    email: 'prem112004@gmail.com'
    links: { github: string; linkedin: string }
    resume: '/resume/Prem_B_Resume.pdf'
    bio: string[]
  }
  /** The showreel, with its 9:16 cut for portrait screens. Unset until it exists: the intro's Play reel and the reel band before Contact render only when it is set. */
  reel?: Reel
  roles: Role[]
  projects: Project[]
  publication: { title: string; venue: string; date: string; summary: string }
  education: { degree: string; school: string; start: string; end: string; score: string }[]
  skills: Record<string, string[]>
  languages: string[]
  /** Display lines for chapters that are not a single project. */
  chapters: {
    search: { kicker: string; title: string; lede: string }
    earlier: { title: string }
    about: { title: string }
    contact: { title: string }
  }
  /** The MeetAssist chapter's opt-in microphone demo. */
  mic: {
    cta: string
    stop: string
    asking: string
    listening: string
    blocked: string
    unavailable: string
    /** Between the state, speech/silence and the segment count in the detail line. */
    sep: string
    speech: string
    silence: string
    segment: string
    segments: string
    /** The unit after a segment's length in the list ("1.4 s"). */
    seconds: string
    caption: string
  }
  passages: Passage[]
}
