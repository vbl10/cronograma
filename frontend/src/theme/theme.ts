import type { ThemeConfig } from 'antd'

export const appTheme: ThemeConfig = {
  token: {
    colorPrimary: '#1677ff',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    borderRadius: 10,
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      siderBg: '#ffffff',
    },
  },
}

export const calendarStatusColors = {
  completed: '#52c41a',
  overdue: '#ff4d4f',
  current: '#faad14',
  future: '#dfdfdf',
} as const

export const progressColor = (percentage: number): string => {
  const hue = Math.round(120 * Math.min(100, Math.max(0, percentage)) / 100)
  return `hsl(${hue} 70% 45%)`
}

