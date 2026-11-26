# Urgent tag and deadline — UI proposal

Status: working local preview for approval, 26 November 2026. Database integration and release are pending the user's UI approval.

Preview: http://127.0.0.1:8775/urgent-preview.html

## Product contract

- A fixed system tag named **Urgent** is first in the card's label selector, before workspace-created labels. An applied Urgent tag also appears first on board cards. Existing custom-label order is preserved.
- Urgent has a dedicated red treatment and a restrained shadow in every direction: zero horizontal/vertical offset, a small blur, and low opacity. Its shadow does not pulse or animate.
- Selecting Urgent opens the deadline popover. The card becomes urgent only after a valid deadline is confirmed. The tag and deadline are one operation.
- Clicking an applied Urgent tag edits its deadline. It does not toggle the tag off. A separate **Urgent entfernen** action removes the urgent state and its associated deadline together.
- “End of this week” means **Friday**, confirmed by the user. Every shortcut displays its actual date. On Saturday/Sunday, the Friday shortcut reads **Nächster Freitag** and targets the following Friday. On Friday, it targets that day.
- A deadline is a calendar day in Europe/Vienna, inclusive through the end of that day. No arbitrary time or notification preference is added to this interaction.

## Main interaction

1. Click the red Urgent control at the start of the label row.
2. A 344 px contextual popover opens. Heading: “Deadline festlegen”; prompt: “Bis wann muss die Karte fertig sein?” Focus starts on the first quick choice.
3. Select **Heute**, **Morgen**, **Ende der Woche**, type a date, or open the custom calendar.
4. The selected date appears in the input and in a quiet “Fr., 27. Nov. · bis Tagesende” readout.
5. Click **Urgent setzen**. The popover closes, focus returns to the tag, and the red tag includes a compact date such as “Morgen”.
6. The board card shows the red tag first and a subdued deadline line below its description. A missed deadline uses the explicit word “Überfällig”; completed cards keep their historical deadline without an overdue alarm.

## Popover composition and visual specification

| Element | Specification |
| --- | --- |
| Anchor | Urgent tag; 10 px offset; collision-aware positioning with 16 px viewport inset |
| Surface | White, 17 px corners, fine neutral border, small soft elevation using existing SIMPL tones |
| Width | 344 px; constrained to viewport width minus 32 px |
| Typography | Existing Atlassian Sans; 13 px medium heading; 10–11 px controls; 9–10 px date/support text |
| Header | Calendar icon in a soft red 31 px square, title/prompt, quiet close control |
| Quick choices | Three equal-width buttons; label plus exact date; one highlighted choice even when Tomorrow and Friday are the same date |
| Date input | Custom styled text input with TT.MM.JJJJ placeholder and a calendar button; no OS date popup |
| Footer | Quiet cancel/remove on the left; clear red apply button on the right; always reachable |
| Tag, unselected | Pale red surface, red text, thin red border, low-opacity shadow in all directions |
| Tag, applied | Solid red with white text and a discreet date separator; same placement as the unselected control |
| Motion | Approximately 140–160 ms opacity/2 px reveal, with reduced-motion support; no decorative looping motion |
| Focus | Subtle but visible focus treatment; focus returns to the originating control |
| Scrolling | Scrollbar chrome hidden; scrolling remains available in genuinely constrained windows |

The surrounding card editor, comments, attachments and board retain their existing components. The preview reuses the real card editor and board, with illustrative seed cards.

## Calendar refinement after visual review

An expanding calendar underneath the input made the popover unnecessarily tall and hid the selectable dates. The revised calendar **replaces** the quick-choice/input view within the same popover.

- The full Monday-first month grid remains visible in a compact surface.
- The header has a back action to return to typed date entry.
- Month navigation and an explicit current-day indicator are provided; past days are disabled.
- Arrow keys move by day/week, Home/End move within the week, Page Up/Down change month, and Enter selects.
- Selecting a calendar day returns to the compact confirmation view and focuses the apply button. It still requires confirmation.

## States and edge cases

| State | Behaviour |
| --- | --- |
| No date | Urgent is not applied; apply button disabled |
| Shortcut selected | Draft date and quiet summary update; card remains unchanged until confirmation |
| Duplicate shortcut date | Only the shortcut actually chosen is highlighted |
| Invalid typed date | Inline, specific validation; impossible dates do not roll into another month |
| Past typed date | Inline request for a deadline from today onward; apply disabled |
| Existing overdue deadline | Retained for context; editing requires a valid replacement date or explicit removal |
| Unchanged edit | Save remains disabled; no unnecessary update |
| Escape / close / outside dismissal | Discard the draft, preserve the original tag/deadline, keep the card editor open |
| New card | Urgency and deadline are part of the unsaved card draft; canceling creation discards both |
| Existing card | Confirming updates both values together; the local preview immediately reflects this on the card |
| Urgent filter | Filters urgent cards directly; it never asks for a deadline because it is a filter, not a card edit |
| Calendar at a month/year boundary | Monday-first 42-cell layout; direct date entry handles distant dates |
| Midnight / daylight-saving changes | Calculate dates using Vienna calendar days, not a fixed 24-hour shortcut |
| Narrow/short window | Viewport-constrained popover, collision handling, preserved scrolling and access to footer |

## What the local preview does

- Applies, edits and removes Urgent in React state only.
- Renders the tag and deadline in the actual editor and board components.
- Provides the Urgent filter first, before the sample custom labels.
- Supports creating a sample card with an urgent deadline.
- Uses clearly identified sample cards. Reload/reset restores the preview. It makes no production writes.

## Integration after UI approval

1. Inspect the existing database/API contract. The frontend already has an optional `Card.due_at`; validate its schema and semantics before introducing another deadline field.
2. Add a stable, protected Urgent system identity, distinct from user-created label names. Prevent renaming/deletion through the label-management API and render it first without reordering custom labels.
3. Make urgency and its required deadline an atomic, validated server operation, for both new and existing cards. Apply normal workspace membership/access rules. Define how clearing Urgent interacts with any pre-existing independent due date before migration.
4. Preserve current cards, labels, activity history and workspace access. Avoid matching/backfilling historical custom labels solely by the display name “Urgent”.
5. Add persistence, safe optimistic updates, rollback/error handling, realtime synchronization, and activity history for deadline changes.
6. Verify timezone/date roundtrips, late deadlines, date edits/removal, all relevant roles, and new-card creation against the real API/database.
7. Release and verify the approved implementation. No database migration, remote push or production deployment is part of this UI-preview stage.

## Review checklist

- Fixed position and exact Urgent styling.
- Initial popup size and the three shortcut choices.
- Friday interpretation and all-day Vienna deadline.
- Calendar selection, explicit apply, cancel and removal flow.
- Card preview showing Urgent before the other labels and the visible deadline.


## Approved final release behavior

Urgent is a sidebar filter in both Web and macOS, not a combined board column. Cards keep their actual project/status column and rise within it by deadline, with stable activation order for equal dates. The Mac large widget includes the same filter. Project label filters use stable IDs across all statuses, including Compass, Inkognito, Rechnungstool and the renamed PULSE / MEGA label. Existing archived project identities and card history are retained.

The custom calendar stays in the same popover as the quick actions; all six week rows fit above the footer at the standard desktop viewport. Friday is the workweek shortcut. The canonical deadline is inclusive in Europe/Vienna. Async save errors keep the selection open for retry.
