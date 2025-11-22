"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from 'next/navigation'
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { otpSchema, otpVerificationSchema } from "@/lib/schemas"
import { authService } from "@/lib/auth-service"
import { useAuthStore } from "@/lib/auth-store"
import { useToast } from "@/hooks/use-toast"
import { Loader2 } from "lucide-react"
import { LoadingSpinner } from "@/components/ui/loading-spinner"

type OTPInput = { email: string }
type OTPVerificationInput = { otp: string }

export function LoginForm() {
  const router = useRouter()
  const { toast } = useToast()

  // ✅ Only use auth-store, no profile.store needed
  const { user, isLoading, isInitialized } = useAuthStore()

  const [isRedirecting, setIsRedirecting] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpEmail, setOtpEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
        redirectTimerRef.current = null
      }
    }
  }, [])

  // 🔹 Redirect logged-in users directly to dashboard
  useEffect(() => {
    if (isInitialized && user && !isRedirecting) {
      setIsRedirecting(true)
      redirectTimerRef.current = window.setTimeout(() => {
        router.push("/dashboard") // ✅ Always go to dashboard
        setIsRedirecting(false)
      }, 800)
    }
  }, [isInitialized, user, isRedirecting, router])

  // Forms
  const {
    register: registerOTP,
    handleSubmit: handleOTPSubmit,
    formState: { errors: otpErrors },
  } = useForm<OTPInput>({
    resolver: zodResolver(otpSchema),
  })

  const {
    register: registerOTPVerify,
    handleSubmit: handleOTPVerifySubmit,
    formState: { errors: otpVerifyErrors },
  } = useForm<OTPVerificationInput>({
    resolver: zodResolver(otpVerificationSchema),
  })

  const onOTPRequest = async (data: OTPInput) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authService.signInWithEmailOtp({ email: data.email })
      if (response.success) {
        setOtpEmail(data.email)
        setOtpSent(true)
        toast({
          title: "OTP Sent",
          description: response.message || "Check your email for the verification code",
        })
      } else {
        setError(response.error || "Failed to send OTP")
        toast({
          title: "Error",
          description: response.error || "Failed to send OTP",
          variant: "destructive",
        })
      }
    } catch {
      const errorMessage = "An unexpected error occurred"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const onOTPVerify = async (data: OTPVerificationInput) => {
    setIsSubmitting(true)
    setError(null)
    try {
      // ✅ Just call authService - AuthProvider handles state updates automatically
      const response = await authService.verifyEmailOtp({
        email: otpEmail,
        otp: data.otp,
      })

      if (response.success) {
        toast({
          title: "Success",
          description: "Login successful! Redirecting...",
        })

        // ✅ AuthProvider updates store, just redirect after short delay
        setIsRedirecting(true)
        redirectTimerRef.current = window.setTimeout(() => {
          router.push("/dashboard")
          setIsRedirecting(false)
        }, 1000)
      } else {
        setError(response.error || "Invalid OTP")
        toast({
          title: "Error",
          description: response.error || "Invalid OTP",
          variant: "destructive",
        })
      }
    } catch {
      const errorMessage = "An unexpected error occurred"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading || !isInitialized || isRedirecting) {
    const loadingMessage = isRedirecting ? "Redirecting..." : "Authenticating..."
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner title={loadingMessage} size="lg" />
      </div>
    )
  }

  if (user) return null

  return (
    <Card className="w-full max-w-md animate-in fade-in duration-500">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl">Welcome Back</CardTitle>
        <CardDescription>Sign in using OTP to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!otpSent ? (
          <form onSubmit={handleOTPSubmit(onOTPRequest)} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="otp-email" className="text-sm font-medium">
                Email Address
              </label>
              <Input
                id="otp-email"
                type="email"
                placeholder="john@example.com"
                {...registerOTP("email")}
                disabled={isSubmitting}
              />
              {otpErrors.email && (
                <p className="text-xs text-destructive">{otpErrors.email.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending OTP...
                </>
              ) : (
                "Send OTP"
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              We’ll send a 6-digit code to your email
            </p>
          </form>
        ) : (
          <form onSubmit={handleOTPVerifySubmit(onOTPVerify)} className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">OTP sent to {otpEmail}</p>
              <label htmlFor="otp-code" className="text-sm font-medium">
                Enter OTP Code
              </label>
              <Input
                id="otp-code"
                type="text"
                placeholder="000000"
                maxLength={6}
                {...registerOTPVerify("otp")}
                disabled={isSubmitting}
                className="text-center text-2xl tracking-widest"
              />
              {otpVerifyErrors.otp && (
                <p className="text-xs text-destructive">{otpVerifyErrors.otp.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify OTP"
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setOtpSent(false)
                setError(null)
              }}
              disabled={isSubmitting}
            >
              Back
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
