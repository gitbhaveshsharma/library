# Profile System Documentation

## Overview

This document describes the new profile management system implemented for the Library Management System. The system follows a clean architecture pattern with layers for types, repositories, services, stores, and utilities.

## Architecture

```
lib/
├── types/
│   └── profile.types.ts          # Type definitions
├── repositories/
│   └── profile.repository.ts      # Database operations with caching
├── services/
│   └── profile.service.ts         # Business logic layer
├── store/
│   └── profile.store.ts           # Zustand state management
└── utils/
    └── profile.utils.ts           # Helper functions
```

## Components

### 1. Types (`lib/types/profile.types.ts`)

Defines the core data structures:

- **Profile**: Main profile interface matching database schema
- **UserRole**: Type union for roles ('SA' | 'A' | 'M' | 'S')
- **ProfileCreateInput**: Input type for creating profiles
- **ProfileUpdateInput**: Input type for updating profiles
- **ProfileWithLibrary**: Extended profile with library data (for Admins)
- **ProfileWithBranch**: Extended profile with branch data (for Managers)
- **ROLE_LABELS**: Human-readable role names
- **ROLE_HIERARCHY**: Numeric hierarchy for role comparison

### 2. Repository (`lib/repositories/profile.repository.ts`)

Handles all database operations with built-in caching:

**Key Features:**
- 5-minute cache TTL (configurable)
- Automatic cache invalidation on updates
- Support for role-specific queries

**Main Methods:**
```typescript
getById(id: string, useCache?: boolean): Promise<Profile | null>
getByEmail(email: string): Promise<Profile | null>
getWithLibrary(id: string): Promise<ProfileWithLibrary | null>
getWithBranch(id: string): Promise<ProfileWithBranch | null>
create(input: ProfileCreateInput): Promise<Profile>
update(id: string, input: ProfileUpdateInput): Promise<Profile>
delete(id: string): Promise<void>
completeOnboarding(id: string): Promise<Profile>
updateAvatar(id: string, avatarUrl: string): Promise<Profile>
setActiveStatus(id: string, isActive: boolean): Promise<Profile>
getByRole(role: string): Promise<Profile[]>
invalidateCache(id: string): void
clearCache(): void
```

### 3. Service (`lib/services/profile.service.ts`)

Business logic layer with validation:

**Key Features:**
- Input validation
- Email uniqueness checking
- Profile completeness validation
- Standardized response format

**Main Methods:**
```typescript
getCurrentProfile(userId: string): Promise<ServiceResponse<Profile>>
getProfileWithRoleData(userId: string, role: UserRole): Promise<ServiceResponse>
updateProfile(userId: string, updates: ProfileUpdateInput): Promise<ServiceResponse>
completeOnboarding(userId: string): Promise<ServiceResponse>
updateAvatar(userId: string, avatarUrl: string): Promise<ServiceResponse>
deactivateProfile(userId: string): Promise<ServiceResponse>
activateProfile(userId: string): Promise<ServiceResponse>
getProfilesByRole(role: UserRole): Promise<ServiceResponse<Profile[]>>
needsOnboarding(userId: string): Promise<boolean>
validateProfileCompleteness(profile: Profile): { isComplete: boolean; missingFields: string[] }
invalidateCache(userId: string): void
clearAllCache(): void
```

### 4. Store (`lib/store/profile.store.ts`)

Zustand-based state management with caching:

**Key Features:**
- 5-minute cache TTL
- Automatic cache validation
- Integration with auth store
- Optimistic updates

**State:**
```typescript
currentProfile: Profile | null
isLoading: boolean
error: string | null
lastFetched: number | null
cacheValid: boolean
```

**Actions:**
```typescript
loadCurrentProfile(): Promise<void>
updateCurrentProfile(updates: ProfileUpdateInput): Promise<boolean>
completeOnboarding(): Promise<boolean>
updateAvatar(avatarUrl: string): Promise<boolean>
setCurrentProfile(profile: Profile | null): void
clearCurrentProfile(): void
invalidateCache(): void
setLoading(loading: boolean): void
setError(error: string | null): void
```

**Usage:**
```typescript
import { useProfileStore } from '@/lib/store/profile.store'

function MyComponent() {
  const { currentProfile, loadCurrentProfile, isLoading } = useProfileStore()
  
  useEffect(() => {
    loadCurrentProfile()
  }, [])
  
  return <div>{currentProfile?.full_name}</div>
}
```

### 5. Utils (`lib/utils/profile.utils.ts`)

Helper functions for common operations:

**Key Functions:**
```typescript
getInitials(fullName: string): string
getDisplayName(profile: Profile | null): string
getRoleLabel(role: UserRole): string
getRoleColorClass(role: UserRole): string
hasRole(userRole: UserRole, requiredRole: UserRole): boolean
isAdmin(role: UserRole): boolean
isManager(role: UserRole): boolean
isSuperAdmin(role: UserRole): boolean
formatProfile(profile: Profile): FormattedProfile
isValidEmail(email: string): boolean
isValidPhone(phone: string): boolean
sanitizeName(name: string): string
getProfileCompletionPercentage(profile: Profile): number
isProfileComplete(profile: Profile): boolean
getMissingFields(profile: Profile): string[]
stringToColor(str: string): string
timeAgo(dateString: string): string
getAvatarUrl(profile: Profile | null): string | undefined
profileNeedsAttention(profile: Profile): { needsAttention: boolean; reasons: string[] }
```

## Database Schema

The profile system uses the `profiles` table from the database:

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT CHECK (role IN ('SA', 'A', 'M', 'S')) NOT NULL DEFAULT 'S',
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## User Roles

- **SA** (Super Admin): Full system access
- **A** (Admin): Library owner, can manage branches and managers
- **M** (Manager): Branch manager, can manage students in their branch
- **S** (Student): Regular user, can check in/out of library

## Default Role for Web Signups

**Important Update**: The `handle_new_user` database function has been updated in migration `005_update_user_role_default.sql`:

- **Previous**: Default role was `'S'` (Student) for all new signups
- **Updated**: Default role is now `'A'` (Admin) for web signups
- When a user signs up via the website, they automatically become an Admin with a library

## Authentication Integration

The profile system integrates with the existing authentication system:

### Login Flow

1. User enters email in login form
2. OTP is sent via Supabase Auth
3. User enters OTP to verify
4. `authService.verifyEmailOtp()` validates OTP
5. On success, `loadCurrentProfile()` is called from profile store
6. Profile is cached and user is redirected to dashboard

### Updated Login Form

The `login-form.tsx` has been updated to:
- Use `authService` for OTP operations
- Use `useAuthStore` for authentication state
- Use `useProfileStore` for profile management
- Show loading states and error messages
- Automatically load profile after login
- Redirect authenticated users

## Caching Strategy

The system implements a multi-level caching strategy:

### Repository Level (5 minutes TTL)
- In-memory Map-based cache
- Automatic invalidation on updates
- Cache key: Profile ID
- Benefits: Reduces database queries

### Store Level (5 minutes TTL)
- Zustand persistent state
- Timestamp-based validation
- Automatic refresh on expiry
- Benefits: Consistent UI state across components

## Usage Examples

### Basic Usage

```typescript
import { useProfileStore } from '@/lib/store/profile.store'

function ProfileCard() {
  const { currentProfile, isLoading, loadCurrentProfile } = useProfileStore()
  
  useEffect(() => {
    loadCurrentProfile()
  }, [])
  
  if (isLoading) return <div>Loading...</div>
  if (!currentProfile) return <div>No profile</div>
  
  return <div>{currentProfile.full_name}</div>
}
```

### Update Profile

```typescript
import { useProfileStore } from '@/lib/store/profile.store'

function EditProfile() {
  const { updateCurrentProfile } = useProfileStore()
  
  const handleUpdate = async () => {
    const success = await updateCurrentProfile({
      full_name: 'New Name',
      phone: '+1234567890'
    })
    
    if (success) {
      // Profile updated successfully
    }
  }
  
  return <button onClick={handleUpdate}>Update</button>
}
```

### Role-Based Access

```typescript
import { useProfileStore, getProfileRole } from '@/lib/store/profile.store'
import { isAdmin, hasRole } from '@/lib/utils/profile.utils'

function AdminOnlyFeature() {
  const role = getProfileRole()
  
  if (!isAdmin(role)) {
    return <div>Access denied</div>
  }
  
  return <div>Admin content</div>
}
```

### Direct Service Usage

```typescript
import { profileService } from '@/lib/services/profile.service'

async function updateUserAvatar(userId: string, url: string) {
  const response = await profileService.updateAvatar(userId, url)
  
  if (response.success) {
    console.log('Avatar updated:', response.data)
  } else {
    console.error('Error:', response.error)
  }
}
```

## Best Practices

1. **Always use the store in components**: Don't call service/repository directly
2. **Check cache validity**: Store automatically handles cache validation
3. **Handle loading states**: Always show loading indicators
4. **Handle errors**: Display user-friendly error messages
5. **Invalidate cache on mutations**: Store handles this automatically
6. **Use utility functions**: Import from `profile.utils.ts` for common operations
7. **Type safety**: Always use TypeScript types from `profile.types.ts`

## Testing Checklist

- [ ] User can sign up with email OTP
- [ ] New users get 'A' (Admin) role by default
- [ ] Profile is created automatically on signup
- [ ] Library is created automatically for Admin users
- [ ] Profile loads after login
- [ ] Profile updates work correctly
- [ ] Cache invalidates on updates
- [ ] Cache expires after TTL
- [ ] Role-based access works
- [ ] Avatar upload works
- [ ] Onboarding completion works
- [ ] Profile validation works

## Future Enhancements

- [ ] Add profile picture upload to cloud storage
- [ ] Add profile change history/audit log
- [ ] Add bulk profile operations
- [ ] Add profile export functionality
- [ ] Add profile search and filtering
- [ ] Add profile analytics
- [ ] Add profile notifications preferences
- [ ] Add profile privacy settings
- [ ] Add profile verification badges
- [ ] Add social profile links

## Troubleshooting

### Profile not loading
- Check authentication state with `useAuthStore`
- Verify user ID is present
- Check browser console for errors
- Clear cache with `clearCache()` method

### Cache not invalidating
- Ensure update operations call repository methods
- Check cache TTL settings
- Manually invalidate with `invalidateCache(id)`

### Type errors
- Ensure imports from `@/lib/types/profile.types`
- Check TypeScript version compatibility
- Rebuild TypeScript declarations

## Migration Notes

To apply the database changes:

1. Run the new migration:
   ```sql
   -- Apply 005_update_user_role_default.sql to your Supabase database
   ```

2. Verify the function updated:
   ```sql
   -- Check the function definition
   SELECT prosrc FROM pg_proc WHERE proname = 'handle_new_user';
   ```

3. Test with a new signup to confirm role is 'A'

## Support

For issues or questions:
1. Check this documentation first
2. Review code comments in source files
3. Check TypeScript types for available methods
4. Review error messages in console
