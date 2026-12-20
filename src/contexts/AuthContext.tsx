import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AuthActionResult, AuthContextValue, UserProfile } from '../types/auth'

const AuthContext = createContext<AuthContextValue | null>(null)

function normalizeAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before logging in. Check your inbox for the verification link.'
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'An account with this email address already exists. Try logging in instead.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (lower.includes('password should be at least')) {
    return 'Password does not meet the minimum length requirement.'
  }
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false)

  // Strictly synchronous auth state listener — no async calls or DB queries inside.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, nextSession: Session | null) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false)
        setProfile(null)
      }

      if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'PASSWORD_RECOVERY'
      ) {
        setLoading(false)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  // Fetch profile in a separate effect keyed by user id, with stale-response protection.
  const currentUserId = session?.user?.id ?? null

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUserId) {
      setProfile(null)
      return
    }

    let cancelled = false

    supabase
      .from('profiles')
      .select('id, full_name, default_attendance_target, theme_preference')
      .eq('id', currentUserId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.warn('Could not load profile:', error.message)
          return
        }
        if (data) {
          setProfile({
            id: data.id,
            full_name: data.full_name,
            default_attendance_target: Number(data.default_attendance_target),
            theme_preference: data.theme_preference === 'light' ? 'light' : 'dark',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [currentUserId])

  const refreshProfile = useCallback(async () => {
    if (!supabase || !currentUserId) return
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, default_attendance_target, theme_preference')
      .eq('id', currentUserId)
      .maybeSingle()

    if (error) {
      console.warn('Could not refresh profile:', error.message)
      return
    }
    if (data) {
      setProfile({
        id: data.id,
        full_name: data.full_name,
        default_attendance_target: Number(data.default_attendance_target),
        theme_preference: data.theme_preference === 'light' ? 'light' : 'dark',
      })
    }
  }, [currentUserId])

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' }
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      })

      if (error) {
        // Trigger exceptions on auth.users may surface as generic DB errors; re-check the cap RPC.
        try {
          const { data: openData, error: rpcError } = await supabase.rpc('is_registration_open')
          if (!rpcError && openData === false) {
            return { error: 'Registration limit of 5 accounts reached.' }
          }
        } catch {
          // Fall through to normalized signup error
        }
        return { error: normalizeAuthError(error.message) }
      }

      // If email confirmation is enabled, Supabase returns a user without an active session.
      const needsEmailConfirmation = Boolean(data.user) && !data.session
      return { error: null, needsEmailConfirmation }
    },
    [],
  )

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' }
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        return { error: normalizeAuthError(error.message) }
      }

      return { error: null }
    },
    [],
  )

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      setSession(null)
      setUser(null)
      setProfile(null)
      setIsPasswordRecovery(false)
      return { error: null }
    }

    const { error } = await supabase.auth.signOut()
    if (error) {
      return { error: normalizeAuthError(error.message) }
    }
    return { error: null }
  }, [])

  const resetPasswordForEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' }
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/update-password`,
    })

    if (error) {
      return { error: normalizeAuthError(error.message) }
    }

    return { error: null }
  }, [])

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' }
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) {
      return { error: normalizeAuthError(error.message) }
    }

    setIsPasswordRecovery(false)
    return { error: null }
  }, [])

  const updateProfileName = useCallback(
    async (fullName: string): Promise<AuthActionResult> => {
      if (!supabase || !currentUserId) {
        return { error: 'You must be signed in to update your profile.' }
      }

      const trimmed = fullName.trim()
      if (trimmed.length < 2) {
        return { error: 'Enter a name with at least 2 characters.' }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: trimmed })
        .eq('id', currentUserId)
        .select('id, full_name, default_attendance_target, theme_preference')
        .single()

      if (error) {
        return { error: normalizeAuthError(error.message) }
      }

      if (data) {
        setProfile({
          id: data.id,
          full_name: data.full_name,
          default_attendance_target: Number(data.default_attendance_target),
          theme_preference: data.theme_preference === 'light' ? 'light' : 'dark',
        })
      }

      return { error: null }
    },
    [currentUserId],
  )

  const updateDefaultAttendanceTarget = useCallback(
    async (target: number): Promise<AuthActionResult> => {
      if (!supabase || !currentUserId) {
        return { error: 'You must be signed in to update attendance preferences.' }
      }

      const numericTarget = Number(target)
      if (!Number.isFinite(numericTarget) || numericTarget < 0 || numericTarget > 100) {
        return { error: 'Enter a percentage between 0 and 100.' }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ default_attendance_target: numericTarget })
        .eq('id', currentUserId)
        .select('id, full_name, default_attendance_target, theme_preference')
        .single()

      if (error) {
        return { error: normalizeAuthError(error.message) }
      }

      if (data) {
        setProfile({
          id: data.id,
          full_name: data.full_name,
          default_attendance_target: Number(data.default_attendance_target),
          theme_preference: data.theme_preference === 'light' ? 'light' : 'dark',
        })
      }

      return { error: null }
    },
    [currentUserId],
  )

  const deleteAccount = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase || !currentUserId) {
      return { error: 'You must be signed in to delete your account.' }
    }

    const { error } = await supabase.rpc('delete_own_account')
    if (error) {
      return { error: error.message || 'Could not delete account. Please try again.' }
    }

    // Clear local session after deletion; ignore session-missing errors since auth.users row is gone.
    try {
      await supabase.auth.signOut({ scope: 'local' })
    } catch {
      // Safe to ignore
    }

    setSession(null)
    setUser(null)
    setProfile(null)
    setIsPasswordRecovery(false)
    return { error: null }
  }, [currentUserId])

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      loading,
      isPasswordRecovery,
      isConfigured: isSupabaseConfigured,
      signUp,
      signIn,
      signOut,
      resetPasswordForEmail,
      updatePassword,
      updateProfileName,
      updateDefaultAttendanceTarget,
      deleteAccount,
      refreshProfile,
      clearPasswordRecovery,
    }),
    [
      user,
      session,
      profile,
      loading,
      isPasswordRecovery,
      signUp,
      signIn,
      signOut,
      resetPasswordForEmail,
      updatePassword,
      updateProfileName,
      updateDefaultAttendanceTarget,
      deleteAccount,
      refreshProfile,
      clearPasswordRecovery,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
