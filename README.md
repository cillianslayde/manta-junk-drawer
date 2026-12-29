# Manta — Junk Drawer (Mobile-First PWA v3)

Fixed the narrow-viewport layout bugs from v2 so the app actually fits cleanly on phones (`360px-430px`) with zero horizontal overflow, thumb-reachable controls, a full-screen mobile editor sheet, and desktop dockable panels.

## Key Mobile Fixes in v3
- **Single-row compact topbar on phones:** Search collapses into a toggleable bar on `<= 768px`, keeping `+ Note`, `+ List`, `+ Board`, and menu buttons from clipping off-screen.
- **No crammed `flex-wrap` whiteboard bar:** Mobile whiteboard uses a compact two-row control dock so tools, color, size, undo, clear, and save/cancel all fit inside the viewport.
- **Full-screen mobile editor/inspector sheet:** Tapping an item or creating one opens a clean full-height mobile editor with a sticky `Done / Save` header and `Close` button.
- **Touch-friendly targets & `100dvh` safe areas:** Minimum `40px-44px` tap targets on mobile nav, drawers, and action buttons.
