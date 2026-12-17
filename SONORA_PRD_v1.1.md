# SONORA — Product Requirements Document (PRD)

**Product:** SONORA — Custom Music Player  
**Tagline:** Your Personal Music Space  
**Document:** Product Requirements Document  
**Version:** 1.1  
**Status:** Updated  
**Date:** December 2026

---

## 1. Product Overview

### 1.1 Product Description

SONORA is a web-based personal music player that allows users to discover and play music through YouTube's official APIs and embedded player. Users can organize music references into personal playlists, save favorites, view listening history, manage a playback queue, and personalize their listening space.

SONORA is designed as an independent music-player experience with its own visual identity and user library. It is not intended to copy Spotify or YouTube Music.

### 1.2 Product Vision

To provide a personal, organized, and enjoyable music space where users can discover music and manage their listening experience through a clean and expressive interface.

### 1.3 Product Mission

- Make music discovery and playback easy through YouTube integration.
- Help users organize songs into personal playlists and favorites.
- Provide a consistent listening experience across desktop and mobile.
- Give users control over their personal music library and preferences.
- Maintain compliance with YouTube's platform and player requirements.

### 1.4 Target Users

| User | Needs |
|---|---|
| Casual listeners | Search and play music easily |
| Music enthusiasts | Organize playlists and favorites |
| Returning users | Access recently played music and history |
| Administrators | Monitor users and aggregate application usage |

### 1.5 Product Value

- A personal music library independent of YouTube playlists.
- Custom playlists, favorites, queue, and listening history.
- A focused interface with a distinct Charcoal + Burnt Orange identity.
- Music discovery using YouTube's searchable video catalog.
- Responsive access from desktop, tablet, and mobile devices.

---

## 2. Problem Statement

Users who discover music through video platforms may want a separate space to organize the music they enjoy. Their listening references can become scattered across searches, browser history, and platform playlists.

SONORA addresses this by providing a dedicated interface for music discovery, personal organization, and playback while using YouTube's official embedded player as the playback source.

### 2.1 Product Goals

1. Provide a simple music search and discovery experience.
2. Allow users to create and manage personal playlists.
3. Make favorites and listening history accessible.
4. Provide persistent playback controls and queue management.
5. Deliver a polished, responsive dark interface.
6. Protect user data and follow YouTube API and player policies.

### 2.2 Success Metrics

| Metric | Measurement |
|---|---|
| Search success | Searches that result in a selected playable item |
| Playback engagement | Number of playback sessions per active user |
| Playlist adoption | Users who create at least one playlist |
| Return usage | Users returning to use the application |
| Playback reliability | Successful player initialization and playback events |
| Application performance | Page load and API response times |
| Error rate | Failed API requests and application errors |

Targets should be set after a baseline is established during testing.

---

## 3. Scope

### 3.1 In Scope

- User registration, login, logout, and profile management.
- Home dashboard and music discovery.
- YouTube music/video search and metadata display.
- Playback using the official YouTube IFrame Player API.
- Play, pause, seek, volume, next, previous, shuffle, and repeat controls where supported by the application logic.
- Playback queue management.
- Playlist creation, editing, deletion, and song organization.
- Favorites and listening history.
- Search history and user settings.
- Responsive interface.
- Admin dashboard and aggregate usage monitoring.
- Error, loading, empty, and unavailable-content states.

### 3.2 Out of Scope

- Downloading or extracting audio from YouTube.
- Converting YouTube videos into MP3 or other audio files.
- Hiding YouTube advertisements, branding, or required player controls.
- Bypassing embedding restrictions or playback restrictions.
- Hosting or distributing copyrighted music files.
- Guaranteed lyrics for every song.
- Guaranteed audio visualization from YouTube playback audio.
- Crossfade for YouTube embedded playback unless a compliant and technically supported mechanism becomes available.
- Social networking features such as public profiles, comments, and collaborative playlists in the initial release.

---

## 4. User Roles and Permissions

### 4.1 User

A standard user can:

- Register, log in, and log out.
- Edit profile and preferences.
- Search and discover music.
- Play supported YouTube embeds.
- Manage queue.
- Create and manage personal playlists.
- Add and remove favorites.
- View listening and search history.
- Manage application settings.

### 4.2 Administrator

An administrator can:

- Access the admin dashboard.
- View and manage user accounts.
- View aggregate application usage.
- Manage application-level categories or curated collections, if enabled.
- Monitor API usage and application errors.
- Review operational logs.

Administrators should not have access to private user content unless an explicit, documented administrative need and permission model is implemented.

---

## 5. Functional Requirements

Priority definitions:

- **High:** Required for the first usable release.
- **Medium:** Important enhancement that can follow core implementation.
- **Low:** Optional or future enhancement.

### 5.1 Authentication and Account

| ID | Requirement | Description | Priority |
|---|---|---|---|
| AUTH-01 | Register | Users can create an account | High |
| AUTH-02 | Login | Users can authenticate securely | High |
| AUTH-03 | Logout | Users can end their session | High |
| AUTH-04 | Password recovery | Users can request password reset | Medium |
| AUTH-05 | Profile | Users can view and edit profile information | Medium |
| AUTH-06 | Session handling | Sessions are managed securely | High |
| AUTH-07 | Authorization | Protected resources require appropriate permissions | High |

### 5.2 Home Dashboard

The home page provides quick access to music and personal activity.

Requirements:

- Personalized greeting.
- Recently played items.
- User playlists.
- Favorite music shortcut.
- Curated or popular music section, where available.
- Recommended or featured music section, where available.
- Quick navigation to Search, Explore, and Library.
- Loading, empty, and error states.

### 5.3 Search and Explore

Users can search YouTube content through the backend integration.

| ID | Requirement | Description | Priority |
|---|---|---|---|
| SRCH-01 | Search music | Search by song title, artist, or keyword | High |
| SRCH-02 | Search results | Display relevant video metadata | High |
| SRCH-03 | Suggestions | Show search suggestions where implemented | Medium |
| SRCH-04 | Search history | Store and display a user's recent searches | Medium |
| SRCH-05 | Filters | Filter supported result types or categories | Medium |
| SRCH-06 | Result selection | Open a selected result in the player | High |

Search results should show available metadata such as title, channel/artist name, thumbnail, and duration when returned by the API.

Search must not imply that every result is an officially released song. Results are YouTube videos and must be presented accurately.

### 5.4 Music Player

Playback is provided through the official YouTube IFrame Player API.

Core requirements:

- Play and pause.
- Seek within the current video when supported.
- Volume control and mute.
- Display current playback progress and duration when available.
- Next and previous queue item.
- Shuffle queue.
- Repeat modes, implemented by SONORA's queue logic.
- Display current title, channel, and thumbnail.
- Player loading, buffering, ended, and error states.
- Persistent player layout across application pages.
- Compact player presentation where appropriate.

**Important YouTube constraints:**

- Use the official YouTube embedded player and supported APIs.
- Do not extract, download, or separately stream YouTube audio.
- Do not hide or obscure required YouTube player branding, advertisements, or controls.
- Do not cover the player with custom UI in a way that interferes with required player elements.
- Respect video embedding availability, geographic restrictions, age restrictions, and playback errors.
- Respect YouTube autoplay and user-gesture restrictions.
- The embedded player must remain visible and comply with YouTube requirements. Confirm current YouTube minimum player dimensions and display requirements before release; the IFrame Player API documentation specifies a minimum player size of 200 × 200 pixels.
- Custom SONORA controls may coordinate with the IFrame API where permitted, but must not misrepresent or replace required YouTube controls.

### 5.5 Queue Management

Users can:

- Add a search result or library item to the queue.
- View the current queue.
- Remove an item from the queue.
- Reorder queued items.
- Play a selected queued item.
- Clear the queue.
- Enable shuffle and repeat behavior.

Queue persistence across sessions is optional and should be defined during implementation.

### 5.6 Playlists

| ID | Requirement | Description | Priority |
|---|---|---|---|
| PL-01 | Create playlist | Create a named personal playlist | High |
| PL-02 | Edit playlist | Change playlist name and description | High |
| PL-03 | Delete playlist | Delete a user's playlist | High |
| PL-04 | Add item | Add a YouTube video reference to a playlist | High |
| PL-05 | Remove item | Remove an item from a playlist | High |
| PL-06 | Reorder items | Change playlist item order | Medium |
| PL-07 | Playlist cover | Use a selected or generated collage from available thumbnails, subject to policy | Low |
| PL-08 | Play playlist | Add playlist items to playback queue | High |

Playlists store YouTube video IDs and permitted metadata references, not copied audio files.

### 5.7 Favorites

- Add a music item to favorites.
- Remove an item from favorites.
- View the favorites collection.
- Play a favorite item.
- Prevent duplicate favorites for the same user and video ID.

### 5.8 Listening History

- Record playback events according to a defined threshold or event policy.
- Display recently played items.
- Allow users to remove history entries.
- Allow users to clear their history.
- Store timestamps and references to YouTube video IDs.
- Handle unavailable or deleted videos gracefully.

The application should define whether a history record is created on playback start or after a minimum listening duration. This rule should be consistent.

### 5.9 Lyrics

Lyrics may be displayed only when obtained from a source that grants appropriate rights or through a licensed provider. Lyrics availability is not guaranteed. Do not scrape or reproduce copyrighted lyrics without permission.

### 5.10 Visualization

An audio visualizer is optional and subject to technical and policy limitations. The application must not assume that audio from the YouTube embedded player can be accessed through the Web Audio API. A visual animation that responds to playback state may be used instead, provided it is not presented as an actual audio waveform analysis.

### 5.11 Sleep Timer

- Allow users to choose a timer duration.
- Stop or pause playback when the timer expires, subject to supported player controls.
- Allow users to cancel or reset the timer.

### 5.12 Keyboard Shortcuts

Potential shortcuts:

| Shortcut | Action |
|---|---|
| Space | Play / Pause when focus is not in a text input |
| Left Arrow | Seek backward when supported |
| Right Arrow | Seek forward when supported |
| M | Mute / Unmute |
| N | Next queue item |
| P | Previous queue item |

Shortcuts must not interfere with normal browser or assistive-technology behavior. Provide a way to discover shortcuts.

### 5.13 Settings

- Edit profile information.
- Manage account preferences.
- Configure playback preferences.
- Configure keyboard shortcuts where supported.
- Theme setting may be included, but the initial visual direction is Deep Dark.
- Manage privacy preferences and clear personal history.

### 5.14 Listening Statistics

Potential user statistics:

- Most played items.
- Recently played items.
- Number of playback sessions.
- Favorite artists/channels based on available metadata.
- Listening activity by day or month.

Statistics should be described as estimates based on events recorded by SONORA, not as authoritative YouTube listening statistics.

### 5.15 Recommendations

Initial recommendations may use simple rules such as recently played items, favorites, or curated collections. Advanced personalized recommendations are a future enhancement and must be transparent about their data basis.

### 5.16 Admin Dashboard

Admin dashboard capabilities:

- View total registered users.
- View active users over a selected period.
- View aggregate search and playback event counts.
- Monitor YouTube API quota usage where available.
- Review application errors and service status.
- Manage user accounts and roles.
- Manage curated collections or categories if enabled.

Do not expose private user data unnecessarily. Apply role-based access control and audit administrative actions.

---

## 6. User Flows

### 6.1 Registration and Login

1. User opens SONORA.
2. User selects Register or Login.
3. User submits required credentials.
4. Backend validates the request.
5. Backend creates or authenticates the account.
6. User is redirected to Home.

### 6.2 Search and Playback

1. User opens Search or Explore.
2. User enters a song title, artist, or keyword.
3. Frontend requests search results from the backend.
4. Backend calls the YouTube Data API.
5. Results are returned and displayed.
6. User selects a result.
7. SONORA loads the corresponding YouTube embedded player.
8. Playback state is displayed and relevant user activity is recorded.

### 6.3 Playlist Creation

1. User opens Library.
2. User selects Create Playlist.
3. User enters a playlist name and optional description.
4. Backend stores the playlist.
5. User adds items from search results or existing views.
6. Playlist appears in the user's library.

### 6.4 Add to Favorites

1. User selects the favorite action on a music item.
2. Frontend sends the item reference to the backend.
3. Backend validates and stores the favorite.
4. UI updates the favorite state.

### 6.5 Admin Workflow

1. Administrator logs in.
2. Backend verifies administrator permissions.
3. Administrator opens the dashboard.
4. Aggregate metrics and operational information are displayed.
5. Administrative changes are validated and logged.

---

## 7. UI/UX and Design System

### 7.1 Design Direction

| Attribute | Specification |
|---|---|
| Product identity | SONORA |
| Tagline | Your Personal Music Space |
| Design style | Dark Premium |
| Primary palette | Charcoal + Burnt Orange |
| Accent intensity | Subtle |
| Background | Deep Dark |
| Layout | Sidebar + Bottom Music Player |
| Visual language | Minimal, editorial, warm, expressive |
| Motion | Smooth and restrained |

The interface should feel premium and focused. Album artwork is the primary visual content; orange is reserved for selected interactive elements and emphasis.

### 7.2 Color Palette

#### Brand colors

| Token | HEX | Usage |
|---|---|---|
| `color-brand` | `#EA580C` | Primary accent |
| `color-brand-hover` | `#FB923C` | Hover and highlight |
| `color-brand-muted` | `#7C2D12` | Subtle accent surface |

#### Background and surfaces

| Token | HEX | Usage |
|---|---|---|
| `color-background` | `#111111` | Main background |
| `color-background-secondary` | `#151515` | Secondary background |
| `color-surface` | `#1C1C1C` | Cards and panels |
| `color-surface-elevated` | `#242424` | Modal and dropdown |
| `color-surface-hover` | `#303030` | Hover state |

#### Text and borders

| Token | HEX | Usage |
|---|---|---|
| `color-text-primary` | `#F5F5F5` | Main text |
| `color-text-secondary` | `#A3A3A3` | Supporting text |
| `color-text-muted` | `#737373` | Muted labels |
| `color-border` | `#303030` | Borders and dividers |

#### Status colors

| Token | HEX | Usage |
|---|---|---|
| `color-success` | `#34D399` | Success |
| `color-warning` | `#FBBF24` | Warning |
| `color-error` | `#F87171` | Error |

Color usage is intentionally restrained. A suggested visual balance is approximately 65% deep-dark backgrounds, 25% charcoal surfaces, and 10% accent and other emphasis combined. This is a design guideline, not a strict rendering constraint.

### 7.3 Typography

Primary font: **Manrope**.  
Fallback: **Inter**, then system sans-serif.

| Token | Size | Weight | Usage |
|---|---:|---:|---|
| Display | 36px | 700 | Hero heading |
| H1 | 30px | 700 | Page title |
| H2 | 24px | 600 | Section title |
| H3 | 18px | 600 | Card title |
| Body | 14px | 400 | General content |
| Small | 12px | 400 | Metadata |
| Caption | 11px | 400 | Supporting labels |

Use approximately 1.5 line-height for body text. Avoid excessive bold text and maintain readable contrast.

### 7.4 Spacing Tokens

Base spacing unit: 4px.

| Token | Value |
|---|---:|
| `space-1` | 4px |
| `space-2` | 8px |
| `space-3` | 12px |
| `space-4` | 16px |
| `space-5` | 20px |
| `space-6` | 24px |
| `space-8` | 32px |
| `space-10` | 40px |
| `space-12` | 48px |

### 7.5 Radius Tokens

| Token | Value |
|---|---:|
| `radius-sm` | 6px |
| `radius-md` | 10px |
| `radius-lg` | 14px |
| `radius-xl` | 20px |
| `radius-full` | 999px |

### 7.6 Layout Tokens

| Token | Value |
|---|---:|
| `sidebar-width` | 240px |
| `right-panel-width` | 320px, optional |
| `player-height` | 88px |
| Main content | Flexible |
| Main content bottom offset | At least player height plus spacing |

### 7.7 Motion Tokens

| Token | Value |
|---|---|
| `transition-fast` | 150ms ease |
| `transition-normal` | 250ms ease |
| `transition-slow` | 350ms ease |

Motion should support feedback and orientation rather than distract from music discovery.

### 7.8 Component Styling

| Component | Specification |
|---|---|
| Sidebar | Deep-dark background |
| Active navigation | Subtle orange icon/indicator and clear text contrast |
| Primary button | Burnt orange background with readable light text |
| Secondary button | Charcoal surface and subtle border |
| Input | Dark surface, visible focus state |
| Music card | Charcoal surface |
| Bottom player | Secondary dark background |
| Modal | Elevated dark surface |
| Tooltip | Elevated charcoal |
| Progress indicator | Burnt orange |
| Favorite active state | Orange or another accessible selected indicator |
| Focus state | Clearly visible and keyboard accessible |

Do not use orange for every icon, card, or heading. Preserve the subtle accent intensity.

### 7.9 Layout and Navigation

#### Desktop

- Left sidebar: approximately 240px.
- Main content: flexible width.
- Optional queue panel: approximately 320px.
- Bottom player: full application width, approximately 88px high.
- Main content must not be obscured by the bottom player.

#### Mobile

- Sidebar changes to bottom navigation or a compact navigation drawer.
- Player changes to a compact player presentation.
- Queue opens as a separate panel or sheet.
- Content uses responsive grids.
- Embedded YouTube player must remain visible and meet current YouTube display requirements.

### 7.10 Main Pages

#### Home

- Personalized greeting.
- Recently played.
- Featured or curated content.
- Personal playlists.
- Quick links to Favorites and Library.

#### Explore

- Search input.
- Search suggestions, if available.
- Search results with thumbnail and metadata.
- Optional filters.

#### Now Playing

- Current YouTube embedded player.
- Current item metadata.
- SONORA playback and queue controls where supported.
- Queue panel.
- Related or next items where available.

The embedded player must not be hidden behind artwork or replaced by a custom audio-only player.

#### Library

- User playlists.
- Favorites.
- Listening history.
- Search history where useful.

#### Profile and Settings

- Profile details.
- Playback preferences.
- Privacy and history controls.
- Keyboard shortcut reference.

#### Admin Dashboard

- User metrics.
- Aggregate usage.
- API quota and error monitoring.
- User and role management.

---

## 8. Technical Architecture

### 8.1 Recommended Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Backend | Laravel REST API |
| Database | MySQL |
| Music search | YouTube Data API v3 |
| Playback | YouTube IFrame Player API |
| Optional animation | Framer Motion |
| Version control | Git |
| Deployment | Web server / cloud hosting |

### 8.2 High-Level Architecture

```text
User
  |
  v
React + Vite Frontend
  |                         \
  | REST API                 \ YouTube IFrame Player API
  v                           v
Laravel Backend              Embedded YouTube Player
  |
  +---- MySQL Database
  |
  +---- YouTube Data API v3
```

### 8.3 Responsibilities

**Frontend**
- Render pages and components.
- Manage UI state and player interaction.
- Call Laravel endpoints.
- Load and control the official YouTube embedded player.
- Provide responsive and accessible interaction.

**Backend**
- Authenticate users.
- Authorize access to personal data.
- Call YouTube Data API for search and metadata.
- Store user-owned playlists, favorites, history, and settings.
- Validate input and apply rate limits.
- Provide admin endpoints and aggregate analytics.

**Database**
- Store user accounts and application-owned records.
- Store YouTube video IDs and permitted metadata references.
- Enforce ownership and relational integrity.

### 8.4 YouTube API Integration

#### YouTube Data API v3

Potential endpoints and resources:

- `search.list` for searching videos.
- `videos.list` for retrieving video metadata and embeddability-related details where available.

Example search parameters:

```text
part=snippet
q={search_keyword}
type=video
videoEmbeddable=true
maxResults=20
key={API_KEY}
```

Use the API documentation to validate available parameters and response fields. Do not assume that every search result can be played.

#### YouTube IFrame Player API

Use the official IFrame Player API to embed and control playback. Handle player lifecycle events, including ready, state change, and error.

The application should gracefully handle:
- Video unavailable.
- Embedding disabled.
- Age or geographic restrictions.
- Network failure.
- Player initialization failure.
- Autoplay blocked by browser policy.

#### API Key Security

- Keep server-side API credentials in environment variables.
- Never expose private API keys in public source code.
- Restrict API keys in Google Cloud Console where possible.
- Monitor quota usage.
- Apply backend request validation and rate limiting.
- Do not commit `.env` files to source control.

#### Compliance

SONORA must follow current YouTube API Services Terms, Developer Policies, and embedded-player requirements. Review the official documentation before release because platform requirements may change.

Official references:
- YouTube Data API: https://developers.google.com/youtube/v3
- YouTube IFrame Player API: https://developers.google.com/youtube/iframe_api_reference
- YouTube API Services Terms: https://developers.google.com/youtube/terms/api-services-terms-of-service
- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies

---

## 9. Database Design

The following is a proposed logical schema. Exact column types, indexes, foreign keys, and deletion rules should be finalized during implementation.

### 9.1 `users`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | User identifier |
| name | VARCHAR | Display name |
| email | VARCHAR, unique | Login email |
| password | VARCHAR | Hashed password |
| role | VARCHAR | User or admin |
| avatar | VARCHAR, nullable | Avatar reference |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

### 9.2 `songs`

Stores YouTube video references and permitted metadata, not downloaded audio.

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Internal identifier |
| youtube_video_id | VARCHAR, unique | YouTube video ID |
| title | VARCHAR | Video title |
| channel_title | VARCHAR | Channel name |
| thumbnail_url | TEXT | Thumbnail reference |
| duration | VARCHAR, nullable | Duration if available |
| metadata_updated_at | TIMESTAMP, nullable | Metadata refresh time |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

Store and refresh YouTube metadata in accordance with current API policies and caching requirements.

### 9.3 `playlists`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Playlist identifier |
| user_id | BIGINT, FK | Owner |
| name | VARCHAR | Playlist name |
| description | TEXT, nullable | Description |
| cover_url | TEXT, nullable | Optional cover reference |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

### 9.4 `playlist_songs`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Row identifier |
| playlist_id | BIGINT, FK | Playlist |
| song_id | BIGINT, FK | Song reference |
| position | INT | Item order |
| added_at | TIMESTAMP | Addition time |

### 9.5 `favorites`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Row identifier |
| user_id | BIGINT, FK | User |
| song_id | BIGINT, FK | Song |
| created_at | TIMESTAMP | Favorite time |

Add a unique constraint on `(user_id, song_id)`.

### 9.6 `listening_history`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Row identifier |
| user_id | BIGINT, FK | User |
| song_id | BIGINT, FK | Song |
| played_at | TIMESTAMP | Playback event time |
| listened_seconds | INT, nullable | Recorded listening duration, if measured reliably |

### 9.7 `search_history`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Row identifier |
| user_id | BIGINT, FK | User |
| keyword | VARCHAR | Search query |
| searched_at | TIMESTAMP | Search time |

### 9.8 `user_settings`

| Field | Type | Description |
|---|---|---|
| id | BIGINT, PK | Row identifier |
| user_id | BIGINT, FK, unique | User |
| settings_json | JSON | User preferences |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

### 9.9 Optional Tables

- `genres`: application-managed genre categories.
- `artists`: optional normalized artist/channel references.
- `lyrics`: only if licensed or otherwise authorized.
- `admin_logs`: administrative action audit trail.
- `api_usage_logs`: API usage and operational monitoring.
- `curated_collections`: admin-managed featured content.

---

## 10. REST API Design

Illustrative endpoint structure:

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/register` | Register |
| POST | `/api/login` | Login |
| POST | `/api/logout` | Logout |
| POST | `/api/password/forgot` | Request password reset |
| GET | `/api/user` | Current user |
| PUT | `/api/user/profile` | Update profile |

### Search and Songs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/search` | Search YouTube content |
| GET | `/api/songs/{id}` | Get stored song reference |
| GET | `/api/search/history` | Search history |
| DELETE | `/api/search/history` | Clear search history |

### Playlists

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/playlists` | List user's playlists |
| POST | `/api/playlists` | Create playlist |
| GET | `/api/playlists/{id}` | Playlist detail |
| PUT | `/api/playlists/{id}` | Update playlist |
| DELETE | `/api/playlists/{id}` | Delete playlist |
| POST | `/api/playlists/{id}/songs` | Add song |
| DELETE | `/api/playlists/{id}/songs/{songId}` | Remove song |
| PUT | `/api/playlists/{id}/reorder` | Reorder songs |

### Favorites and History

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/favorites` | List favorites |
| POST | `/api/favorites` | Add favorite |
| DELETE | `/api/favorites/{songId}` | Remove favorite |
| GET | `/api/history` | Listening history |
| POST | `/api/history` | Record playback event |
| DELETE | `/api/history/{id}` | Remove history entry |
| DELETE | `/api/history` | Clear history |

### Settings and Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/settings` | Get settings |
| PUT | `/api/settings` | Update settings |
| GET | `/api/admin/overview` | Aggregate dashboard |
| GET | `/api/admin/users` | List users |
| PUT | `/api/admin/users/{id}` | Update user or role |
| GET | `/api/admin/api-usage` | API usage monitoring |

All endpoints must validate input, enforce authorization, and return consistent error responses.

---

## 11. Non-Functional Requirements

### 11.1 Performance

- Optimize page rendering and asset loading.
- Use pagination or incremental loading for long lists.
- Avoid unnecessary YouTube API requests.
- Cache only permitted metadata and respect current YouTube caching policies.
- Provide loading indicators for network operations.

### 11.2 Security

- Hash passwords using Laravel's supported secure hashing.
- Validate and sanitize user input.
- Use authorization policies for user-owned resources.
- Protect against SQL injection, XSS, CSRF, and common web vulnerabilities.
- Use HTTPS in production.
- Store secrets in environment variables.
- Apply API rate limiting.
- Log security-relevant administrative actions.

### 11.3 Privacy

- Store only data required for application functionality.
- Allow users to clear personal history.
- Restrict administrator access to personal records.
- Explain what activity data is stored.
- Define data retention and account deletion behavior.

### 11.4 Compatibility

- Support current versions of major desktop browsers.
- Support modern mobile browsers.
- Test embedded YouTube playback on supported devices.

### 11.5 Accessibility

- Maintain readable text contrast.
- Provide visible keyboard focus.
- Use semantic HTML.
- Label icon-only controls for assistive technologies.
- Avoid relying on color alone to communicate state.
- Respect reduced-motion preferences.

### 11.6 Reliability

- Handle API failures and rate limits gracefully.
- Provide meaningful error messages.
- Prevent duplicate playlist and favorite records.
- Preserve user-owned records through reliable database operations and backups.

---

## 12. Business Rules

1. Each user can access and modify only their own playlists, favorites, history, and settings.
2. Administrators have elevated access only to explicitly authorized administrative functions.
3. A favorite is unique per user and song reference.
4. A playlist item must reference an existing song record.
5. YouTube video IDs are used as external content references.
6. SONORA does not download or extract YouTube audio.
7. Playback availability depends on YouTube video and embed restrictions.
8. Metadata refresh and caching must follow current YouTube policies.
9. A deleted or unavailable YouTube video must be shown as unavailable without breaking the user's playlist.
10. Search and playback events must follow the application's documented privacy and history rules.

---

## 13. Testing Requirements

### 13.1 Functional Testing

- Registration and login.
- Authentication and authorization.
- Search and result selection.
- Player initialization and playback controls.
- Queue add, remove, reorder, and clear.
- Playlist CRUD and item management.
- Favorites add and remove.
- Listening history creation and deletion.
- Settings persistence.
- Admin permissions and dashboard access.

### 13.2 Integration Testing

- Laravel to MySQL.
- Laravel to YouTube Data API.
- Frontend to Laravel REST API.
- Frontend to YouTube IFrame Player API.

### 13.3 UI/UX Testing

- Design token consistency.
- Responsive desktop, tablet, and mobile layouts.
- Hover, active, disabled, loading, and focus states.
- Text contrast and keyboard navigation.
- Bottom player does not obscure page content.
- Embedded player remains visible and compliant.

### 13.4 Security Testing

- Authentication and authorization checks.
- User data ownership checks.
- Input validation.
- Rate limiting.
- Secret and API key exposure checks.
- Common web vulnerability checks.

### 13.5 Acceptance Criteria

- Users can register and log in.
- Users can search YouTube content and see relevant metadata.
- Supported videos can play through the official embedded player.
- Users can create and manage playlists.
- Users can manage favorites and listening history.
- Queue controls work as specified.
- Personal data is protected by ownership checks.
- Admin-only pages are inaccessible to standard users.
- UI follows the approved SONORA design system.
- Application works on supported desktop and mobile browsers.
- YouTube integration follows current platform requirements.

---

## 14. Development Roadmap

Indicative 12-week roadmap. Actual duration depends on team size, API approval/setup, and implementation complexity.

| Phase | Weeks | Activities |
|---|---|---|
| Planning and Design | 1–2 | Confirm requirements, user flows, design system, wireframes |
| Frontend Foundation | 3–4 | React setup, routing, layout, reusable components |
| Backend Foundation | 5–6 | Laravel setup, authentication, database, REST API |
| Music Integration | 7–8 | YouTube Data API search and IFrame Player API |
| Personal Library | 9 | Playlists, favorites, history, queue |
| Admin and Settings | 10 | Admin dashboard, preferences, monitoring |
| Testing and Refinement | 11 | Functional, integration, responsive, and security testing |
| Deployment | 12 | Production setup, documentation, release checks |

### 14.1 Suggested Implementation Order

1. Project setup and repository structure.
2. Database migrations and authentication.
3. Main layout and design tokens.
4. Home and Search pages.
5. YouTube Data API integration.
6. Embedded player integration and compliant playback UI.
7. Queue management.
8. Playlist management.
9. Favorites and listening history.
10. Settings and admin dashboard.
11. Testing, security review, and deployment.

---

## 15. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| YouTube API quota limits | Search may become unavailable | Monitor quota, cache only as permitted, optimize requests |
| Video embedding disabled | Selected content cannot play | Display clear unavailable state and allow another result |
| YouTube policy changes | Integration may need updates | Review official policies before release and periodically |
| Autoplay restrictions | Playback may not start automatically | Require user interaction when necessary |
| API key exposure | Unauthorized API usage | Keep credentials server-side and restrict keys |
| Inconsistent metadata | Search results may vary | Validate response fields and handle missing metadata |
| Mobile player constraints | Playback UI may not fit | Test player dimensions and responsive layout |
| Copyright and licensing | Legal and platform risk | Use official embeds and licensed sources for additional content |

---

## 16. Deployment Architecture

Proposed production structure:

```text
Browser
  |
  | HTTPS
  v
Web Server / Reverse Proxy
  |
  +---- React Frontend (built assets)
  |
  +---- Laravel API
           |
           +---- MySQL Database
           |
           +---- YouTube Data API

Browser
  |
  +---- Official YouTube Embedded Player
```

Deployment requirements:

- HTTPS enabled.
- Production environment variables configured securely.
- Database backups scheduled.
- Application logs and error monitoring enabled.
- API quota monitoring enabled.
- Frontend and backend deployment processes documented.
- CORS, session, and cookie settings configured for the production domain.

---

## 17. Future Development

Potential future features:

- Smarter personalized recommendations.
- SONORA Wrapped or annual listening recap.
- Public or shareable playlists, subject to privacy controls.
- Collaborative playlists.
- Progressive Web App support.
- More detailed listening analytics.
- Licensed lyrics integration.
- Additional playback sources with appropriate licensing and APIs.

These features are not required for the initial release.

---

## 18. Design Tokens — Implementation Reference

The following CSS variables are the canonical design-token reference for the current SONORA design direction.

```css
:root {
  /* Brand */
  --color-brand: #EA580C;
  --color-brand-hover: #FB923C;
  --color-brand-muted: #7C2D12;

  /* Background */
  --color-background: #111111;
  --color-background-secondary: #151515;

  /* Surfaces */
  --color-surface: #1C1C1C;
  --color-surface-elevated: #242424;
  --color-surface-hover: #303030;

  /* Text */
  --color-text-primary: #F5F5F5;
  --color-text-secondary: #A3A3A3;
  --color-text-muted: #737373;

  /* Border */
  --color-border: #303030;

  /* Status */
  --color-success: #34D399;
  --color-warning: #FBBF24;
  --color-error: #F87171;

  /* Typography */
  --font-primary: "Manrope", sans-serif;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 20px;
  --radius-full: 999px;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Layout */
  --sidebar-width: 240px;
  --player-height: 88px;

  /* Motion */
  --transition-fast: 150ms ease;
  --transition-normal: 250ms ease;
  --transition-slow: 350ms ease;
}
```

### 18.1 Tailwind CSS Configuration Example

The following is an example for projects using a JavaScript-based Tailwind configuration. Adapt it if the project uses a newer CSS-first configuration.

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#EA580C",
          hover: "#FB923C",
          muted: "#7C2D12",
        },
        dark: {
          DEFAULT: "#111111",
          secondary: "#151515",
          surface: "#1C1C1C",
          elevated: "#242424",
          hover: "#303030",
        },
        text: {
          primary: "#F5F5F5",
          secondary: "#A3A3A3",
          muted: "#737373",
        },
        status: {
          success: "#34D399",
          warning: "#FBBF24",
          error: "#F87171",
        },
      },
      fontFamily: {
        sans: ["Manrope", "sans-serif"],
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "20px",
      },
      transitionDuration: {
        fast: "150ms",
        normal: "250ms",
        slow: "350ms",
      },
    },
  },
  plugins: [],
};
```

---

## 19. Final Product Definition

SONORA is a web-based personal music player that combines YouTube-based music discovery and embedded playback with user-owned playlists, favorites, listening history, and queue management.

The approved visual direction for version 1.1 is:

- **Brand:** SONORA
- **Tagline:** Your Personal Music Space
- **Style:** Dark Premium
- **Palette:** Charcoal + Burnt Orange
- **Accent intensity:** Subtle
- **Background:** Deep Dark
- **Layout:** Sidebar + Bottom Music Player
- **Frontend:** React + Vite
- **Backend:** Laravel REST API
- **Database:** MySQL
- **Music search:** YouTube Data API v3
- **Playback:** YouTube IFrame Player API

Version 1.1 updates the visual design system while retaining the previously defined product scope, functionality, architecture, database direction, and roadmap. YouTube integration remains subject to current official API terms and embedded-player requirements.
