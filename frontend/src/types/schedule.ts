export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface StudyInterval {
  id: string
  start: string
  end: string
}

export interface StudySubject {
  id: string
  name: string
  weight: number
}

export interface ScheduleConfig {
  id: string
  name: string
  startDate: string
  endDate: string
  blockDurationMinutes: number
  intervals: Partial<Record<Weekday, StudyInterval[]>>
  subjects: StudySubject[]
  sessions: StudySession[]
  createdAt: string
  updatedAt: string
}

export interface StudySession {
  id: string
  date: string
  subjectId: string
  subjectName: string
  start: string
  end: string
  minutes: number
  completed: boolean
}

export interface PersistedSchedules {
  version: 1
  schedules: ScheduleConfig[]
}

