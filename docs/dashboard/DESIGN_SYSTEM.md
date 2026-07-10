# Claude Intelligence Design System (CIDS)

**Version:** 1.0.0  
**Status:** Production Ready  
**Philosophy:** Less noise. More clarity.

---

## 🎯 Design Objectives

Transform Claude-Status from a technical dashboard into a premium, intelligent monitoring platform that users **want** to keep open during 8+ hour coding sessions.

### Core Principles

1. **Clarity** - Information hierarchy is crystal clear
2. **Precision** - Every pixel serves a purpose
3. **Focus** - Minimal distractions, maximum insight
4. **Trust** - Professional, reliable, stable
5. **Calm Intelligence** - Sophisticated without being overwhelming

---

## 🎨 Color System

### Foundation Colors

```typescript
// Primary Backgrounds
'deep-space': '#0B0F14',      // Primary background
'midnight': '#111827',         // Secondary background
'slate-dark': '#161F2B',       // Elevated surfaces
'slate-card': '#182231',       // Card surfaces

// Borders & Dividers
'border-subtle': '#263244',    // Primary borders
'border-muted': '#1E293B',     // Subtle dividers

// Text Hierarchy
'text-primary': '#F8FAFC',     // Primary text
'text-secondary': '#CBD5E1',   // Secondary text
'text-muted': '#94A3B8',       // Muted text
'text-disabled': '#64748B',    // Disabled text

// Accent System
'accent-primary': '#5EEAD4',   // Primary accent (use sparingly)
'accent-hover': '#2DD4BF',     // Hover state
'accent-subtle': '#14B8A6',    // Subtle accent

// Semantic Colors
'success': '#10B981',          // Success states
'success-bg': '#064E3B',       // Success background
'warning': '#F59E0B',          // Warning states
'warning-bg': '#78350F',       // Warning background
'danger': '#EF4444',           // Error/danger states
'danger-bg': '#7F1D1D',        // Danger background
'info': '#38BDF8',             // Info states
'info-bg': '#0C4A6E',          // Info background
```

### Usage Guidelines

**Primary Accent (#5EEAD4)**
- Use ONLY for:
  - Active navigation items
  - Selected states
  - Primary CTAs
  - Focus indicators
- Never use for:
  - Large backgrounds
  - Multiple elements simultaneously
  - Decorative purposes

**Semantic Colors**
- Success: Healthy states, completed actions
- Warning: Degraded performance, attention needed
- Danger: Critical errors, failed states
- Info: Neutral information, tips

---

## 📐 Spacing System

```typescript
// Base unit: 4px
spacing: {
  '0': '0',
  'px': '1px',
  '0.5': '2px',
  '1': '4px',
  '1.5': '6px',
  '2': '8px',
  '2.5': '10px',
  '3': '12px',
  '3.5': '14px',
  '4': '16px',
  '5': '20px',
  '6': '24px',
  '7': '28px',
  '8': '32px',
  '9': '36px',
  '10': '40px',
  '11': '44px',
  '12': '48px',
  '14': '56px',
  '16': '64px',
  '20': '80px',
  '24': '96px',
  '28': '112px',
  '32': '128px',
}
```

---

## 🔤 Typography

### Font Stack

```css
font-family: 
  'Inter', 
  -apple-system, 
  BlinkMacSystemFont, 
  'Segoe UI', 
  'Roboto', 
  'Helvetica Neue', 
  sans-serif;
```

### Type Scale

```typescript
fontSize: {
  'xs': ['0.75rem', { lineHeight: '1rem' }],      // 12px
  'sm': ['0.875rem', { lineHeight: '1.25rem' }],  // 14px
  'base': ['1rem', { lineHeight: '1.5rem' }],     // 16px
  'lg': ['1.125rem', { lineHeight: '1.75rem' }],  // 18px
  'xl': ['1.25rem', { lineHeight: '1.75rem' }],   // 20px
  '2xl': ['1.5rem', { lineHeight: '2rem' }],      // 24px
  '3xl': ['1.875rem', { lineHeight: '2.25rem' }], // 30px
  '4xl': ['2.25rem', { lineHeight: '2.5rem' }],   // 36px
  '5xl': ['3rem', { lineHeight: '1' }],           // 48px
}

fontWeight: {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
}
```

### Typography Hierarchy

```typescript
// Display - Hero sections
.text-display {
  font-size: 3rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
}

// Heading 1 - Page titles
.text-h1 {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 2.5rem;
  letter-spacing: -0.01em;
}

// Heading 2 - Section titles
.text-h2 {
  font-size: 1.875rem;
  font-weight: 600;
  line-height: 2.25rem;
}

// Heading 3 - Card titles
.text-h3 {
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.75rem;
}

// Body - Default text
.text-body {
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5rem;
}

// Caption - Small text
.text-caption {
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.25rem;
  color: var(--text-muted);
}
```

---

## 🎭 Shadows & Depth

```typescript
boxShadow: {
  'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
  'DEFAULT': '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px -1px rgba(0, 0, 0, 0.4)',
  'md': '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
  'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.4)',
  'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
  'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.3)',
  'none': 'none',
}
```

---

## 🔲 Border Radius

```typescript
borderRadius: {
  'none': '0',
  'sm': '0.25rem',    // 4px
  'DEFAULT': '0.5rem', // 8px
  'md': '0.625rem',    // 10px
  'lg': '0.75rem',     // 12px
  'xl': '1rem',        // 16px
  '2xl': '1.5rem',     // 24px
  'full': '9999px',
}
```

---

## 🎬 Animation & Transitions

```typescript
transitionDuration: {
  'fast': '150ms',
  'base': '200ms',
  'slow': '300ms',
  'slower': '500ms',
}

transitionTimingFunction: {
  'ease-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
  'ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
  'ease-in': 'cubic-bezier(0.4, 0, 1, 1)',
  'smooth': 'cubic-bezier(0.4, 0, 0.6, 1)',
}
```

### Animation Principles

1. **Subtle** - Animations should enhance, not distract
2. **Fast** - Keep transitions under 300ms
3. **Purposeful** - Every animation communicates state change
4. **Consistent** - Use same timing functions throughout

---

## 🎴 Component Patterns

### Card Design

```typescript
// Base Card
.card {
  background: var(--slate-card);
  border: 1px solid var(--border-subtle);
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.4);
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

.card:hover {
  border-color: var(--border-muted);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4);
}

// Elevated Card
.card-elevated {
  background: var(--slate-dark);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.4);
}
```

### Health Score Visualization

```typescript
// Health Score Ranges
0-49:   Critical  (danger color)
50-69:  Warning   (warning color)
70-89:  Good      (info color)
90-100: Excellent (success color)

// Visual Treatment
- Use subtle color transitions
- Avoid rainbow gradients
- Keep backgrounds muted
- Emphasize the score number
```

### Provider Status Cards

```typescript
// Status Indicators
Healthy:  Green dot + "Healthy" badge
Degraded: Yellow dot + "Degraded" badge
Down:     Red dot + "Down" badge

// Card Layout
┌─────────────────────────────────┐
│ [Icon] Provider Name    [Badge] │
│                                 │
│ Response Time  Uptime  Errors  │
│ 45ms          99.9%    0.01%   │
│                                 │
│ [Progress Bar]                  │
└─────────────────────────────────┘
```

---

## 📊 Chart Design

### Principles

1. **Minimal Gridlines** - Only show essential reference lines
2. **Smooth Curves** - Use bezier curves for line charts
3. **Clean Tooltips** - Simple, readable, contextual
4. **Muted Colors** - Charts should not dominate the page

### Color Palette for Charts

```typescript
chartColors: {
  primary: '#5EEAD4',
  secondary: '#38BDF8',
  tertiary: '#A78BFA',
  quaternary: '#FB923C',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
}
```

---

## 🎯 Empty States

### Design Pattern

```typescript
// Empty State Structure
┌─────────────────────────────────┐
│                                 │
│         [Large Icon]            │
│                                 │
│      Primary Message            │
│   Secondary description text    │
│                                 │
│      [Optional CTA Button]      │
│                                 │
└─────────────────────────────────┘
```

### Examples

```typescript
// No Providers
Icon: Server (48px, muted)
Primary: "No providers configured"
Secondary: "Add your first API provider to start monitoring"
CTA: "Add Provider"

// No Errors
Icon: CheckCircle (48px, success)
Primary: "No errors detected"
Secondary: "System is running smoothly"
CTA: None

// No Data
Icon: Activity (48px, muted)
Primary: "No activity yet"
Secondary: "Data will appear here once monitoring begins"
CTA: None
```

---

## 🎨 Layout System

### Dashboard Grid

```typescript
// Desktop (1440px+)
- Sidebar: 280px fixed
- Content: Fluid with max-width 1600px
- Padding: 32px
- Gap: 24px

// Tablet (768px - 1439px)
- Sidebar: Collapsible
- Content: Fluid
- Padding: 24px
- Gap: 16px

// Mobile (< 768px)
- Sidebar: Hidden (hamburger menu)
- Content: Full width
- Padding: 16px
- Gap: 12px
```

### Content Spacing

```typescript
// Section Spacing
- Between major sections: 48px
- Between cards: 24px
- Within cards: 16px
- Between form elements: 12px
```

---

## ♿ Accessibility

### WCAG AA+ Compliance

```typescript
// Contrast Ratios
Text on background: 7:1 (AAA)
Large text: 4.5:1 (AA)
UI components: 3:1 (AA)

// Focus States
- Visible focus ring: 2px solid accent
- Focus ring offset: 2px
- Never remove focus indicators
```

### Keyboard Navigation

```typescript
// Tab Order
1. Skip to main content
2. Navigation
3. Primary actions
4. Content
5. Secondary actions

// Keyboard Shortcuts
Cmd/Ctrl + K: Search
Cmd/Ctrl + /: Help
Esc: Close modals
```

---

## 🎭 Micro-interactions

### Hover States

```typescript
// Cards
- Border color lightens
- Shadow increases slightly
- Transition: 200ms

// Buttons
- Background lightens 10%
- Scale: 1.02
- Transition: 150ms

// Links
- Color shifts to accent
- Underline appears
- Transition: 150ms
```

### Loading States

```typescript
// Skeleton Loaders
- Use subtle pulse animation
- Match component shape
- Maintain layout stability

// Spinners
- Use only for full-page loads
- Size: 24px default
- Color: accent-primary
```

---

## 📱 Responsive Breakpoints

```typescript
screens: {
  'sm': '640px',
  'md': '768px',
  'lg': '1024px',
  'xl': '1280px',
  '2xl': '1536px',
  '3xl': '1920px',
}
```

---

## 🎨 Design Tokens Summary

```typescript
// Complete token structure for implementation
const designTokens = {
  colors: { /* See Color System */ },
  spacing: { /* See Spacing System */ },
  typography: { /* See Typography */ },
  shadows: { /* See Shadows & Depth */ },
  borderRadius: { /* See Border Radius */ },
  transitions: { /* See Animation */ },
}
```

---

## 🚀 Implementation Priority

### Phase 1: Foundation (Week 1)
- [ ] Implement new color system
- [ ] Update Tailwind config
- [ ] Create design tokens
- [ ] Update global styles

### Phase 2: Components (Week 2)
- [ ] Redesign Card component
- [ ] Redesign Button component
- [ ] Redesign Badge component
- [ ] Redesign Progress component
- [ ] Create new Chart components

### Phase 3: Dashboard (Week 3)
- [ ] Redesign layout structure
- [ ] Update Health Score Card
- [ ] Update Provider Status Card
- [ ] Update all metric cards
- [ ] Implement empty states

### Phase 4: Polish (Week 4)
- [ ] Add micro-interactions
- [ ] Implement loading states
- [ ] Add keyboard shortcuts
- [ ] Accessibility audit
- [ ] Performance optimization

---

## 📚 References

**Inspiration:**
- Vercel Dashboard
- Linear
- Stripe Dashboard
- Raycast
- GitHub Dark Mode
- Supabase Studio
- Warp Terminal
- Arc Browser

**Resources:**
- Tailwind CSS Documentation
- Radix UI Primitives
- Lucide Icons
- Inter Font Family

---

**Last Updated:** 2026-06-23  
**Version:** 1.0.0  
**Status:** Ready for Implementation
