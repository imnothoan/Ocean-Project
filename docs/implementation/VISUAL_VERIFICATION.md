# Visual verification

The iPhone 11 album links 116 product screens and five recorded logo states to the author’s Figma frames. The matrix records how the simulator reached each screen and where its original PNG can be found. [iPhone 11 album](PHONE_REVIEW.pdf) · [Frame matrix](SCREEN_CHECKS.csv) · [Verification by build](VERIFICATION.md)

The browser screenshots from 27 November 2026 are available in the [Expo Web album](VISUAL_REVIEW.pdf).

## Earlier baseline

Figma mood board node `59:2155` was inspected through design context. The extracted design tokens are recorded in `src/theme/tokens.ts`.

Community Feed frame `101:2769` now has matching 393x852 evidence files:

- `visual-evidence/community-feed-figma-101-2769.png`
- `visual-evidence/community-feed-implemented-393x852.png`

The captures are available for direct comparison, but the screen remains `IMPLEMENTED` rather than `VISUALLY_VERIFIED` until the remaining spacing, typography, and interaction differences are reviewed on a device runtime.

Verified screen count at the earlier baseline: **0**. The saved mood board and home screenshots are not the same frame and must not be treated as a visual pass.
