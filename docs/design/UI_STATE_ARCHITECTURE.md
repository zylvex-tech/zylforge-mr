# ZYLFORGE UI STATE ARCHITECTURE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Define UI state management strategy for ZylForge

---

## STATE MANAGEMENT PHILOSOPHY

**State Types:**
- Component state (local component state)
- Application state (global application state)
- Server state (data from backend)
- Form state (form input state)

**State Principles:**
- Single source of truth
- Predictable state updates
- Efficient state updates
- Type-safe state
- Debuggable state

**State Libraries:**
- Zustand (global application state)
- TanStack Query (server state)
- React state (component state)
- React Hook Form (form state)

---

## STATE CATEGORIES

### COMPONENT STATE

**Purpose:** Local component state that doesn't need to be shared

**Examples:**
- Modal open/close state
- Dropdown open/close state
- Tab active state
- Input focus state
- Hover state

**Implementation:**
- React useState hook
- React useReducer hook (for complex component state)

**Example:**
```typescript
const [isModalOpen, setIsModalOpen] = useState(false);
const [activeTab, setActiveTab] = useState('tab1');
```

---

### APPLICATION STATE

**Purpose:** Global application state shared across components

**Examples:**
- User session
- Theme preference
- Current project
- Navigation state
- Notification state
- Settings

**Implementation:**
- Zustand store
- Type-safe state
- Actions for state updates
- Selectors for state access

**Example:**
```typescript
interface AppState {
  user: User | null;
  theme: 'dark' | 'light';
  currentProject: Project | null;
  navigation: NavigationState;
  notifications: Notification[];
}

const useAppStore = create<AppState>((set) => ({
  user: null,
  theme: 'dark',
  currentProject: null,
  navigation: { activeDomain: 'workspace', activeScreen: 'workspace' },
  notifications: [],
  setUser: (user) => set({ user }),
  setTheme: (theme) => set({ theme }),
  setCurrentProject: (project) => set({ currentProject: project }),
  setNavigation: (navigation) => set({ navigation }),
  addNotification: (notification) => set((state) => ({ notifications: [...state.notifications, notification] })),
}));
```

---

## SERVER STATE

**Purpose:** Data from backend that needs caching, synchronization, and invalidation

**Examples:**
- Project data
- Geometry data
- User data
- Institution data
- Course data
- Assignment data

**Implementation:**
- TanStack Query (React Query)
- Automatic caching
- Automatic refetching
- Optimistic updates
- Error handling

**Example:**
```typescript
const { data: projects, isLoading, error } = useQuery({
  queryKey: ['projects'],
  queryFn: fetchProjects,
});

const { mutate: createProject } = useMutation({
  mutationFn: createProject,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  },
});
```

---

## FORM STATE

**Purpose:** Form input state with validation

**Examples:**
- Project creation form
- User registration form
- Course creation form
- Settings form

**Implementation:**
- React Hook Form
- Form validation
- Form submission
- Form reset

**Example:**
```typescript
const { register, handleSubmit, formState: { errors } } = useForm<ProjectFormData>({
  resolver: zodResolver(projectSchema),
});

const onSubmit = (data: ProjectFormData) => {
  createProject.mutate(data);
};
```

---

## STATE ARCHITECTURE

### GLOBAL STORES (ZUSTAND)

**App Store:**
- User session
- Theme preference
- Current project
- Navigation state
- Notification state
- Settings

**Geometry Store:**
- Selected geometry
- Geometry metadata
- Validation state
- Measurement state

**AI Store:**
- AI proposals
- AI history
- AI context
- AI settings

**Education Store:**
- Enrolled courses
- Current course
- Student progress
- Instructor courses

**Institution Store:**
- Institution data
- User roles
- Permissions
- License data

---

## STATE UPDATE PATTERNS

### OPTIMISTIC UPDATES

**Purpose:** Update UI immediately before server confirmation

**Example:**
```typescript
const { mutate: updateProject } = useMutation({
  mutationFn: updateProject,
  onMutate: async (newProject) => {
    await queryClient.cancelQueries({ queryKey: ['projects'] });
    const previousProjects = queryClient.getQueryData(['projects']);
    queryClient.setQueryData(['projects'], (old) => [...old, newProject]);
    return { previousProjects };
  },
  onError: (err, newProject, context) => {
    queryClient.setQueryData(['projects'], context.previousProjects);
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  },
});
```

### SERVER STATE INVALIDATION

**Purpose:** Invalidate cached data when it changes

**Example:**
```typescript
queryClient.invalidateQueries({ queryKey: ['projects'] });
queryClient.invalidateQueries({ queryKey: ['geometry', geometryId] });
queryClient.invalidateQueries({ queryKey: ['user', userId] });
```

### BACKGROUND REFETCHING

**Purpose:** Automatically refetch data in background

**Example:**
```typescript
useQuery({
  queryKey: ['projects'],
  queryFn: fetchProjects,
  refetchInterval: 60000, // Refetch every minute
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
});
```

---

## STATE PERSISTENCE

### LOCAL STORAGE

**Purpose:** Persist state across sessions

**Examples:**
- Theme preference
- User preferences
- Recent projects
- Command history

**Implementation:**
- Zustand persist middleware
- LocalStorage API

**Example:**
```typescript
const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      theme: 'dark',
      // ...
    }),
    {
      name: 'zylforge-app-storage',
    }
  )
);
```

### SESSION STORAGE

**Purpose:** Persist state for current session only

**Examples:**
- Temporary form data
- Session-specific settings

**Implementation:**
- SessionStorage API

---

## STATE SYNCHRONIZATION

### OFFLINE-FIRST SYNC

**Purpose:** Synchronize state when connection available

**Implementation:**
- Automerge CRDT (existing sync engine)
- Conflict resolution
- Patch generation and application

**Example:**
```typescript
const { mutate: syncProject } = useMutation({
  mutationFn: syncProject,
  onSuccess: (patch) => {
    applyPatch(patch);
  },
});
```

### REAL-TIME COLLABORATION

**Purpose:** Synchronize state across users in real-time

**Implementation:**
- WebSockets (future)
- Automerge CRDT (existing)
- Conflict resolution

**Example:**
```typescript
useEffect(() => {
  const ws = new WebSocket('wss://api.zylforge.com/collaboration');
  ws.onmessage = (event) => {
    const patch = JSON.parse(event.data);
    applyPatch(patch);
  };
  return () => ws.close();
}, []);
```

---

## STATE ERROR HANDLING

### ERROR BOUNDARIES

**Purpose:** Catch and handle errors in state updates

**Implementation:**
- React Error Boundary
- Zustand error handling
- TanStack Query error handling

**Example:**
```typescript
const { data, error, isLoading } = useQuery({
  queryKey: ['projects'],
  queryFn: fetchProjects,
  retry: 3,
  onError: (error) => {
    addNotification({ type: 'error', message: error.message });
  },
});
```

### ERROR RECOVERY

**Purpose:** Recover from errors gracefully

**Implementation:**
- Retry logic
- Fallback data
- User notification
- Recovery actions

**Example:**
```typescript
const { data, error, refetch } = useQuery({
  queryKey: ['projects'],
  queryFn: fetchProjects,
  retry: (failureCount, error) => {
    if (failureCount < 3) return true;
    return false;
  },
});
```

---

## STATE PERFORMANCE

### STATE OPTIMIZATION

**Purpose:** Optimize state updates for performance

**Strategies:**
- Selective subscriptions (Zustand selectors)
- Memoization (React useMemo, useCallback)
- Virtualization (react-window)
- Lazy loading

**Example:**
```typescript
// Selective subscription
const user = useAppStore((state) => state.user);
const theme = useAppStore((state) => state.theme);

// Memoization
const memoizedValue = useMemo(() => computeExpensiveValue(a, b), [a, b]);
```

### STATE DEBUGGING

**Purpose:** Debug state updates

**Tools:**
- Zustand devtools
- React DevTools
- TanStack Query devtools
- Console logging

**Example:**
```typescript
const useAppStore = create<AppState>()(
  devtools(
    (set) => ({
      // ...
    }),
    { name: 'ZylForgeAppStore' }
  )
);
```

---

## STATE TESTING

### STATE TESTING STRATEGIES

**Purpose:** Test state management logic

**Testing Tools:**
- Jest
- React Testing Library
- Zustand testing utilities
- TanStack Query testing utilities

**Example:**
```typescript
test('should update user', () => {
  const { result } = renderHook(() => useAppStore());
  act(() => {
    result.current.setUser({ id: '1', name: 'Test User' });
  });
  expect(result.current.user).toEqual({ id: '1', name: 'Test User' });
});
```

---

## NEXT STEPS

1. **Implement App Store:** Create Zustand store for application state
2. **Implement Geometry Store:** Create Zustand store for geometry state
3. **Implement AI Store:** Create Zustand store for AI state
4. **Implement Education Store:** Create Zustand store for education state
5. **Implement Institution Store:** Create Zustand store for institution state
6. **Implement Server State:** Set up TanStack Query for server state
7. **Implement Form State:** Set up React Hook Form for form state
8. **Implement State Persistence:** Set up Zustand persist middleware
9. **Implement State Synchronization:** Set up Automerge CRDT sync
10. **Implement State Error Handling:** Set up error boundaries and recovery

---

## CONCLUSION

The ZylForge UI state architecture is defined with state management strategy using Zustand for global application state, TanStack Query for server state, React state for component state, and React Hook Form for form state. State patterns include optimistic updates, server state invalidation, background refetching, state persistence, offline-first sync, real-time collaboration, error handling, performance optimization, and testing. All state is designed to be type-safe, predictable, efficient, and debuggable.
