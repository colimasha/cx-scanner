# CX Scanner

A professional file scanning engine with ClamAV integration simulation, custom rule engine, and real-time progress tracking.

## Overview

CX Scanner is a web-based file security analysis tool that allows users to upload and scan files for potential threats. It features:

- **File Scanning**: Upload multiple files for security analysis
- **ClamAV Integration**: Simulated ClamAV virus/malware detection
- **Custom Rules**: Define custom scanning rules for file types, sizes, names, and content patterns
- **Real-time Progress**: WebSocket-powered live progress tracking during scans
- **Quarantine Management**: Isolate and manage detected threats
- **Scan History**: View and export past scan results

## Architecture

### Frontend (React + TypeScript)
- **Framework**: React with Vite
- **Styling**: Tailwind CSS with Shadcn/UI components
- **Routing**: Wouter
- **State Management**: TanStack Query for server state
- **Real-time Updates**: WebSocket client for scan progress

### Backend (Node.js + Express)
- **API**: Express.js REST API
- **WebSocket**: WS library for real-time communication
- **Storage**: In-memory storage (MemStorage)
- **File Upload**: Multer for multipart form handling

### Key Files

```
shared/
  schema.ts          # Shared TypeScript types and Zod schemas

server/
  routes.ts          # API endpoints and WebSocket server
  storage.ts         # In-memory data storage
  scanner.ts         # Scanning engine with ClamAV simulation

client/src/
  App.tsx            # Main app with routing and layout
  pages/
    dashboard.tsx    # Main dashboard with stats
    new-scan.tsx     # File upload and scan initiation
    scan-history.tsx # Past scans list
    quarantine.tsx   # Quarantined files management
    settings.tsx     # Custom rules configuration
    scan-details.tsx # Individual scan results
  components/
    app-sidebar.tsx       # Navigation sidebar
    file-dropzone.tsx     # Drag-and-drop file upload
    scan-progress-card.tsx # Real-time progress display
    scan-results-table.tsx # Scan results table
    stats-cards.tsx       # Dashboard statistics
    theme-provider.tsx    # Dark/light mode support
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/stats | Dashboard statistics |
| GET | /api/scans | All scans |
| GET | /api/scans/recent | Recent scans (limit 5) |
| GET | /api/scans/:id | Single scan details |
| POST | /api/scans | Create new scan (multipart) |
| POST | /api/scans/:id/cancel | Cancel active scan |
| GET | /api/rules | Custom rules list |
| POST | /api/rules | Create custom rule |
| PATCH | /api/rules/:id | Update rule |
| DELETE | /api/rules/:id | Delete rule |
| GET | /api/quarantine | Quarantined files |
| DELETE | /api/quarantine/:id | Delete from quarantine |
| POST | /api/quarantine/:id/restore | Restore from quarantine |

## WebSocket Messages

The WebSocket server at `/ws` sends the following message types:

- `scan_started`: Scan has been initiated
- `scan_progress`: File scanning progress update
- `file_complete`: Individual file scan completed
- `scan_complete`: Entire scan finished

## Running the Application

The application runs on port 5000 with:
```bash
npm run dev
```

## Default Custom Rules

The scanner comes with 3 pre-configured rules:
1. **Block Executable Files**: Quarantines .exe, .dll, .bat, .cmd, .msi, .scr
2. **Large File Warning**: Flags files >50MB
3. **Script Files Check**: Flags .js, .vbs, .ps1, .sh files

## Theme Support

The app supports light and dark modes, persisted to localStorage under `cx-scanner-theme`.
