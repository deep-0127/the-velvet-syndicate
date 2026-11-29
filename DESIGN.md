# THE VELVET SYNDICATE — Brand & Design System (`DESIGN.md`)

## 1. Product Vision & Target Markets
**The Velvet Syndicate** is an atmospheric, commercial-grade social deduction (Mafia) web platform designed for:
- **Party Organizers:** Running high-energy 10–20 person house parties, club nights, and corporate retreats with theatrical presentation and zero dead air.
- **Game Hosts & Moderators:** Running mistake-proof live rooms or single-device tabletop sessions with auto-balanced scripts, live seating rings, silent host scripts, and thrilling story hooks.
- **Large Social Groups & Players:** Joining effortlessly via QR code on their own phones with zero signup, experiencing spine-tingling secret role reveals, intense midnight actions, and high-stakes daytime trials.

## 2. Aesthetic Direction: "Private Members' Club Noir"
**Emotional Goal:** Intense tension, mistrust, elegance, and a chill down the spine. Never looks like a SaaS admin panel or generic dark-mode dashboard. Every screen feels like a physical artifact inside a candlelit underground parlor after midnight.

### Physical Material Metaphors
- **Obsidian Velvet & Drapery:** Deep pitch-black ground (`#070606`) framed by subtle blood-crimson (`#8F2426`) ambient spotlighting and faint film grain.
- **Aged Brass & Champagne Gold:** Crisp specular hairlines (`#E0C097` / `#F3DDBB`) reminiscent of embossed club keycards and engraved signet rings.
- **Melted Crimson Wax Seals:** Tactile hold-to-peek seals with radial pressure rings and dramatic faction-tinted reveals.
- **The Midnight Gazette:** Aged broadsheet crime-newspaper masthead (`#16120F` / `#F3DDBB` / `#C4363A`) with double-rule borders, datelines, and stark crime-scene headlines.
- **The Velvet Table (Seating Ring):** Overhead candlelit circular parlor table with glowing seat tokens and faction/status stamps.

## 3. Color System
- **Ground Obsidian:** `#070606` (page canvas)
- **Parlor Surface:** `#110E0D` (elevated containers)
- **Velvet Card:** `#181311` with `1px solid rgba(224, 192, 151, 0.22)` and `inset 0 1px 0 rgba(243, 221, 187, 0.12)`
- **Champagne Gold (Primary Ink / Brass Accent):** `#E0C097` / `#F3DDBB`
- **Antique Bronze (Secondary Ink):** `#A88B64`
- **Blood Crimson (Syndicate / Danger / Primary CTA):** `#8F2426` (hover `#B52D30`, glow `rgba(143, 36, 38, 0.45)`)
- **Midnight Sapphire (Town / Investigation):** `#3D6085` (tint `#9CC2E8`)
- **Parlor Emerald (Protection / Verified / Safe):** `#2D6A4F` (tint `#86D3AE`)

## 4. Typography
- **Display / Titles (`Cinzel`):** Chiseled, theatrical Roman-Noir capitals with generous tracking (`0.14em`–`0.22em`).
- **Editorial / Quotes / Gazette (`Cormorant Garamond`):** High-contrast italic serif for dramatic story hooks, taglines, and headlines.
- **UI Body (`Inter`):** Clean, effortless legibility on phones in dim lighting.
- **Dossier Codes / Timers (`JetBrains Mono`):** Tabular numerals for 4-letter Room Codes, round counters, and phase timers.

## 5. Mobile-First Interaction & Motion Craft
- **Touch Targets:** Minimum `44px–52px` tap height on all primary mobile controls; sticky bottom action bars on long Host/Player flows with `env(safe-area-inset-bottom)`.
- **Zero Clunky Dropdowns on Mobile:** Replace `<select>` dropdowns in Night Actions and Day Voting with tactile tap-to-select guest seat cards.
- **Native-Feeling Mobile Navigation:** Role Codex opens directly to the searchable Roles Directory on mobile with a sticky `← Roles` back button on detail view; desktop keeps side-by-side master-detail split.
- **Motion Physics:** Fast, responsive `ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`), `140ms–240ms` transitions, subtle `scale(0.97)` active press feedback, and breathing wax-seal pulse—respecting `prefers-reduced-motion`.
- **Phase-Driven Atmosphere:** Nightfall shifts ambient glows to blood-crimson; Dawn illuminates warm candlelit gold; Trial highlights brass-gavel urgency.
