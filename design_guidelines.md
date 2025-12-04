# CX Scanner Design Guidelines

## Design Approach

**Selected Approach:** Design System-Based (Material Design)
**Justification:** Security monitoring tools require clarity, real-time feedback, and professional credibility. Material Design excels at information-dense interfaces with strong visual hierarchy and motion principles for state changes.

**Core Principles:**
1. **Clarity First:** Scan status and results must be immediately comprehensible
2. **Responsive Feedback:** Real-time progress demands smooth, non-distracting updates
3. **Professional Trust:** Security tools require authoritative, stable visual language
4. **Efficient Workflows:** Minimize clicks between upload → scan → results → action

---

## Typography

**Font Family:** Inter via Google Fonts (exceptional readability for data)

**Hierarchy:**
- **Page Titles:** 32px, Semi-bold (Dashboard, Scan History, Quarantine)
- **Section Headers:** 24px, Medium (Active Scans, Recent Results)
- **Card Titles:** 18px, Medium (File names, scan result cards)
- **Body Text:** 16px, Regular (Descriptions, metadata)
- **Data/Metrics:** 14px, Regular (Timestamps, file sizes, status labels)
- **Monospace Data:** JetBrains Mono 14px (File paths, hash values, technical details)

---

## Layout System

**Spacing Units:** Tailwind scale of **4, 6, 8, 12, 16** (p-4, m-6, gap-8, etc.)

**Grid Structure:**
- **Dashboard Layout:** Sidebar (280px fixed) + Main content (flex-1)
- **Sidebar:** Logo, navigation, scan statistics summary
- **Main Area:** Max-width container (max-w-7xl) with px-8 py-6 padding
- **Card Grids:** 2-column on desktop (md:grid-cols-2), single column mobile

**Responsive Breakpoints:**
- Mobile: Collapsible drawer sidebar
- Tablet: Permanent sidebar, single-column cards
- Desktop: Full layout with multi-column grids

---

## Component Library

### Navigation & Layout

**Sidebar Navigation:**
- Vertical list with icon + label pattern
- Active state: Highlighted background panel, bold text
- Items: Dashboard, New Scan, Scan History, Quarantine, Settings
- Bottom section: Real-time scan count badge, system status indicator

**Top Bar:**
- Breadcrumb navigation (Dashboard > Scan Results > details)
- Search input for filtering scans
- User profile dropdown
- System health indicator dot

### File Upload Zone

**Drag & Drop Area:**
- Large centered zone (min-height: 400px) with dashed border
- Upload icon (cloud upload) centered, 64px size
- Primary text: "Drop files to scan" (20px)
- Secondary: "or click to browse" (14px, muted)
- Active drag state: Solid border, slightly elevated appearance
- File list below after upload: Small cards with name, size, remove button

### Progress Indicators

**Active Scan Card (Hero Component):**
- Full-width card with elevated shadow
- Top section: Current file name (18px bold) + scan engine indicator
- Progress bar: Full-width, 8px height, animated fill
- Metrics row: Files scanned (X/Y), Threats found, Elapsed time, Scan speed
- Bottom: Pause/Cancel buttons (right-aligned, ghost style)

**Circular Progress (Individual Files):**
- 48px diameter for file list items
- Percentage in center (14px bold)
- Status icon on completion (checkmark or warning)

### Results Dashboard

**Scan Summary Cards (3-column grid on desktop):**
- Icon + metric pattern: Total Scans, Threats Detected, Clean Files
- Large metric number (40px bold)
- Label below (14px muted)
- Trend indicator (up/down arrow with percentage)

**Scan Results Table:**
- Alternating row treatment for readability
- Columns: File Name, Size, Status Badge, Threat Type, Actions
- Status badges: Chip-style with appropriate semantic states
- Action buttons: View Details, Quarantine, Download Report (icon-only)
- Sortable headers with arrow indicators
- Pagination footer: Items per page, page numbers, prev/next

### Quarantine View

**Quarantine Cards:**
- Grid layout (2 columns desktop)
- Card header: File name + quarantine date
- Body: Threat description, detection engine, risk level badge
- Footer actions: Review, Restore, Delete (destructive button style)
- Visual treatment: Slightly muted/desaturated to indicate isolated state

### Scan History

**Filter Bar:**
- Horizontal layout with: Date range picker, Status dropdown, Engine filter, Search
- Clear filters button (text link style)
- Export button (CSV/JSON) - secondary button

**History List:**
- Chronological cards with condensed info
- Each card: Timestamp, File count, Threat summary, View Details link
- Expandable sections for detailed results

---

## UI Patterns

**Buttons:**
- **Primary:** Upload, Start Scan - filled style, 40px height
- **Secondary:** Cancel, View Details - outlined style
- **Destructive:** Delete, Remove - filled with warning treatment
- **Icon Buttons:** 40px square, ghost style for tables/cards

**Badges:**
- **Status Indicators:** Rounded-full, px-3 py-1, uppercase 12px text
- States: Scanning (animated pulse), Clean, Threat, Quarantined, Error

**Cards:**
- Standard elevation with rounded corners (rounded-lg)
- Padding: p-6 for standard cards, p-4 for compact
- Header + Body + Footer structure with dividers

**Empty States:**
- Centered illustration placeholder (SVG icon, 120px)
- Primary message (20px)
- Action button below (Start First Scan)

---

## Animations

**Use Sparingly:**
- Progress bar fills: Smooth linear transition
- Status changes: Brief fade transitions (200ms)
- Card appearance: Subtle slide-up on load (300ms stagger)
- Real-time updates: Gentle highlight flash on new results
- **Avoid:** Page transitions, hover effects on data displays

---

## Key Interactions

**Real-Time Updates:**
- WebSocket connection indicator in top bar
- New scan results: Slide in from top with brief highlight
- Progress updates: Smooth bar fill without jank
- Notification toasts: Top-right corner, auto-dismiss after 5s

**Scan Workflow:**
1. Upload files → See file list with pending status
2. Click "Start Scan" → Transition to progress view
3. Real-time updates → Progress bar + file-by-file status
4. Completion → Automatic redirect to results with summary

---

## Accessibility

- All interactive elements: min 40px touch target
- Focus indicators: 2px outline on all focusable elements
- Status conveyed via text labels, not just visual treatment
- ARIA labels for progress bars and status indicators
- Keyboard navigation: Tab order, escape to close modals