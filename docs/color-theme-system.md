# Wordcy Color Theme System

This document defines the color theme system used throughout Wordcy. The design follows a warm amber/orange palette with cream paper-like backgrounds, creating a cozy reading atmosphere.

## Color Palette Overview

### Primary Colors

| Color Token | Tailwind Class | Hex Value | Usage |
|-------------|----------------|-----------|-------|
| Amber 500 | `amber-500` | `#f59e0b` | Logo gradient start, primary accents |
| Amber 600 | `amber-600` | `#d97706` | Primary buttons, action states |
| Orange 500 | `orange-500` | `#f97316` | Logo gradient end, secondary accents |
| Orange 600 | `orange-600` | `#ea580c` | Secondary buttons, hover states |

### Neutral Colors

**IMPORTANT**: Always use `gray` for neutral colors. Never use `slate`, `zinc`, or `neutral`.

| Color Token | Tailwind Class | Usage |
|-------------|----------------|-------|
| Gray 50 | `gray-50` | Light mode page backgrounds |
| Gray 100 | `gray-100` | Light mode hover states, subtle backgrounds |
| Gray 200 | `gray-200` | Light mode borders |
| Gray 400 | `gray-400` | Muted text, icons |
| Gray 500 | `gray-500` | Secondary text |
| Gray 600 | `gray-600` | Light mode secondary text |
| Gray 700 | `gray-700` | Dark mode borders |
| Gray 800 | `gray-800` | Dark mode card backgrounds |
| Gray 900 | `gray-900` | Dark mode page backgrounds, light mode primary text |

### Background Colors

| Context | Light Mode | Dark Mode |
|---------|------------|-----------|
| Page background | `bg-gray-50` | `bg-gray-900` |
| Main layout gradient | `from-gray-50 via-amber-50/30 to-orange-50/20` | `from-gray-900 via-gray-800 to-gray-900` |
| Landing page gradient | `from-amber-50 via-yellow-50 to-orange-50` | `from-gray-900 via-gray-800 to-gray-900` |
| Card background | `bg-white` or `bg-white/80` | `bg-gray-800` or `bg-gray-800/80` |
| Quote card header | `from-amber-200 to-orange-100` | `from-gray-700 to-gray-600` |

### Text Colors

| Context | Light Mode | Dark Mode |
|---------|------------|-----------|
| Primary text | `text-gray-900` | `text-white` |
| Secondary text | `text-gray-600` | `text-gray-400` |
| Muted text | `text-gray-500` | `text-gray-500` |
| Link text | `text-amber-600` | `text-amber-400` |
| Active nav text | `text-amber-700` | `text-amber-300` |

---

## Component Color Patterns

### Buttons

#### Primary Action Button
```jsx
className="bg-gradient-to-r from-amber-600 to-orange-600 text-white
           hover:from-amber-700 hover:to-orange-700
           shadow-lg shadow-amber-500/25"
```

#### Secondary/Outline Button
```jsx
className="border border-amber-600 text-amber-600
           hover:bg-amber-50 dark:hover:bg-amber-900/20"
```

#### Ghost Button
```jsx
className="text-amber-600 dark:text-amber-400
           hover:text-amber-700 dark:hover:text-amber-300
           hover:bg-amber-50 dark:hover:bg-amber-900/20"
```

### Logo/Branding
```jsx
className="bg-gradient-to-r from-amber-500 to-orange-500
           shadow-lg shadow-amber-500/25"
```

### Form Elements

#### Input Focus State
```jsx
className="focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
```

#### Checkbox/Radio Active
```jsx
className="accent-amber-600"
```

### Navigation

#### Active Nav Item
```jsx
className="bg-amber-50 dark:bg-amber-900/30
           text-amber-700 dark:text-amber-400"
```

#### Active Indicator (underline/dot)
```jsx
className="bg-amber-500"
```

#### Nav Link Hover
```jsx
className="hover:bg-gray-100 dark:hover:bg-gray-800"
```

### Stats Cards

Use varied gradients for visual distinction while staying in the amber/orange family:

```jsx
// Card 1: Primary amber
className="bg-gradient-to-r from-amber-500 to-amber-600 shadow-amber-500/25"

// Card 2: Orange
className="bg-gradient-to-r from-orange-500 to-orange-600 shadow-orange-500/25"

// Card 3: Amber to orange blend
className="bg-gradient-to-r from-amber-600 to-orange-600 shadow-amber-500/25"
```

### Quote Cards

#### Card Header Gradient
```jsx
className="bg-gradient-to-r from-amber-200 to-orange-100 dark:from-gray-700 dark:to-gray-600"
```

#### Card Border Accent
```jsx
className="border-l-4 border-amber-200 dark:border-amber-800"
```

### Default Book Cover (Fallback)
```jsx
className="bg-gradient-to-br from-amber-300 via-amber-200 to-orange-100 dark:from-gray-600 dark:via-gray-500 dark:to-gray-600 text-gray-800 dark:text-gray-200"
```

### Loading States

#### Spinner
```jsx
className="border-amber-200 dark:border-amber-800 border-t-amber-600"
```

#### Skeleton
```jsx
className="bg-amber-100 dark:bg-amber-900/20 animate-pulse"
```

### Interactive States

#### Save Button (Bookmark)
```jsx
// Default
className="text-gray-400 hover:text-amber-500"

// Saved/Active
className="text-amber-500"
```

#### Like Button (Heart)
```jsx
// Default
className="text-gray-400 hover:text-red-500"

// Liked/Active
className="text-red-500"
```

### Tabs

#### Active Tab
```jsx
className="border-b-2 border-amber-500 text-amber-600 dark:text-amber-400"
```

#### Inactive Tab
```jsx
className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
```

### Badges/Tags

#### Primary Badge
```jsx
className="bg-amber-100 dark:bg-amber-900/30
           text-amber-700 dark:text-amber-300"
```

#### Source Badge (e.g., "from Explore")
```jsx
className="text-amber-600 dark:text-amber-400"
```

---

## Color Migration Reference

When updating legacy colors, use this mapping:

| Old Color | New Color | Usage Context |
|-----------|-----------|---------------|
| `slate-*` | `gray-*` | All neutral colors (backgrounds, text, borders) |
| `blue-500/600` | `amber-500/600` | Primary actions, links |
| `purple-500/600` | `amber-600/orange-600` | Accents, tertiary elements |
| `emerald-500/600` | `orange-500/600` | Secondary stats, success states |
| `indigo-*` | `amber-*` | Focus rings, active states |

**Note**: The `slate` to `gray` migration was completed. All components now use `gray` for consistency.

---

## Dark Mode Guidelines

1. **Backgrounds**: Shift from warm tones to neutral grays (`gray-800`, `gray-900`)
2. **Text**: Use amber-400 instead of amber-600 for better contrast
3. **Gradients**: Quote card headers use `from-gray-700 to-gray-600` in dark mode for better visual consistency
4. **Shadows**: Reduce shadow opacity or use darker variants
5. **Borders**: Use `gray-700` instead of `gray-200`

### Dark Mode Color Swaps

| Element | Light | Dark |
|---------|-------|------|
| Primary text link | `text-amber-600` | `text-amber-400` |
| Active nav background | `bg-amber-50` | `bg-amber-900/30` |
| Stats number | `text-amber-600` | `text-amber-400` |
| Border accent | `border-amber-200` | `border-amber-800` |
| Muted badge bg | `bg-amber-100` | `bg-amber-900/30` |

---

## Accessibility Notes

1. **Contrast Ratios**: Amber-600 on white passes WCAG AA for large text
2. **Focus Indicators**: Always use visible `focus:ring-2 focus:ring-amber-500`
3. **Color-only Information**: Never rely solely on color; use icons/text alongside
4. **Dark Mode**: Test all color combinations for sufficient contrast

---

## Future: Configurable Theme System

For implementing user-selectable color themes, consider:

### Theme Structure
```javascript
const themes = {
  amber: {
    primary: { 500: '#f59e0b', 600: '#d97706' },
    secondary: { 500: '#f97316', 600: '#ea580c' },
    accent: { light: '#fef3c7', medium: '#fde68a' },
  },
  ocean: {
    primary: { 500: '#0ea5e9', 600: '#0284c7' },
    secondary: { 500: '#06b6d4', 600: '#0891b2' },
    accent: { light: '#e0f2fe', medium: '#bae6fd' },
  },
  forest: {
    primary: { 500: '#22c55e', 600: '#16a34a' },
    secondary: { 500: '#10b981', 600: '#059669' },
    accent: { light: '#dcfce7', medium: '#bbf7d0' },
  },
  // ... more themes
}
```

### CSS Custom Properties Approach
```css
:root {
  --color-primary-500: theme('colors.amber.500');
  --color-primary-600: theme('colors.amber.600');
  --color-secondary-500: theme('colors.orange.500');
  --color-secondary-600: theme('colors.orange.600');
}

[data-theme="ocean"] {
  --color-primary-500: theme('colors.sky.500');
  --color-primary-600: theme('colors.sky.600');
  /* ... */
}
```

### Implementation Steps
1. Define CSS custom properties for all theme colors
2. Create theme context provider
3. Store user preference in profile settings
4. Apply theme class/attribute to root element
5. Update Tailwind config to use CSS variables

---

## Quick Reference Cheatsheet

```
Logo:           from-amber-500 to-orange-500
Primary Button: from-amber-600 to-orange-600
Secondary Btn:  border-amber-600 text-amber-600
Links:          text-amber-600 (light) / text-amber-400 (dark)
Focus Ring:     focus:ring-amber-500
Active State:   bg-amber-50 text-amber-700
Quote Header:   from-amber-200 to-orange-100 (light) / from-gray-700 to-gray-600 (dark)
Book Fallback:  from-amber-300 via-amber-200 to-orange-100 (light) / from-gray-600 via-gray-500 to-gray-600 (dark)
Loading:        border-t-amber-600
Stats:          amber-600, orange-600 (varied)
```
