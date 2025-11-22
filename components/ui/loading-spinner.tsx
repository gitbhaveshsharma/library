"use client"
import { Spinner } from "./spinner"
import { cn } from "@/lib/utils"

type SizeKey = "sm" | "md" | "lg"

export interface LoadingSpinnerProps {
    title?: string
    caption?: string
    /** 'sm' | 'md' | 'lg' or a raw number (px) for custom sizing */
    size?: SizeKey | number
    /** Additional class for the outer container */
    className?: string
    /** Additional class for the spinner icon */
    spinnerClassName?: string
    /** Render inline (horizontal) vs stacked */
    inline?: boolean
    /** When false, nothing will be rendered */
    show?: boolean
    /** ARIA label override */
    ariaLabel?: string
}

const sizeToClass = (size?: SizeKey | number) => {
    if (typeof size === "number") return undefined
    switch (size) {
        case "sm":
            return "size-4"
        case "lg":
            return "size-8"
        case "md":
        default:
            return "size-6"
    }
}

/**
 * LoadingSpinner
 * Reusable loading UI that composes the project's small `Spinner` icon and
 * shows an optional title and caption. Designed to be accessible and
 * easy to style via Tailwind/utility classes.
 */
export default function LoadingSpinner({
    title,
    caption,
    size = "md",
    className,
    spinnerClassName,
    inline = false,
    show = true,
    ariaLabel,
}: LoadingSpinnerProps) {
    if (!show) return null

    const sizeClass = sizeToClass(size)

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={ariaLabel ?? title ?? "Loading"}
            className={cn(inline ? "inline-flex items-center gap-3" : "flex items-center gap-3", className)}
        >
            <Spinner className={cn(sizeClass ?? undefined, "animate-spin", spinnerClassName)} />

            {(title || caption) && (
                <div className={cn(inline ? "flex flex-col" : "flex flex-col")}>
                    {title && <span className="text-sm font-medium">{title}</span>}
                    {caption && <span className="text-xs text-muted-foreground">{caption}</span>}
                </div>
            )}
        </div>
    )
}

export { LoadingSpinner }
