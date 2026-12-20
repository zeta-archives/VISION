import type { Session, User } from '@supabase/supabase-js'

export type UserProfile = {
  id: string
  full_name: string
  default_attendance_target: number
  theme_preference: 'dark' | 'light'
}

export type AuthActionResult = {
  error: string | null
  needsEmailConfirmation?: boolean
}

export type AuthContextValue = {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  isPasswordRecovery: boolean
  isConfigured: boolean
  signUp: (fullName: string, email: string, password: string) => Promise<AuthActionResult>
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signOut: () => Promise<AuthActionResult>
  resetPasswordForEmail: (email: string) => Promise<AuthActionResult>
  updatePassword: (newPassword: string) => Promise<AuthActionResult>
  updateProfileName: (fullName: string) => Promise<AuthActionResult>
  updateDefaultAttendanceTarget: (target: number) => Promise<AuthActionResult>
  deleteAccount: () => Promise<AuthActionResult>
  refreshProfile: () => Promise<void>
  clearPasswordRecovery: () => void
}
