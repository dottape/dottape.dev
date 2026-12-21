# Design

## Source of truth
Use the original drawing in ../docs/public/cassette.svg, the shared ../docs/src/styles/blueprint.css and the draft status in ../../README.md.
## Brand
DotTape Blueprint. Show the real object, dimensions and code.
## Product goals
Help visitors build a working player, read and test API calls and register an application.
## Personas and jobs
A first-time author checks a file. An integrator tries a request. A returning owner rotates a key. A moderator reviews production access.
## Information architecture
Guides and playground are public. My apps holds sign-in, credentials and review. Keep the same page across language changes.
## Design principles
Put the next practical action beside the concept. Use the same names as the code.
## Visual language
Paper, ink and a single oxide accent. Use Blueprint type, hairline dividers, large tightly tracked headings, numbered sections and monospaced identifiers.
## Components
Shared brand and theme switch, guide navigation, operation index, request form and app console.
## Accessibility
Native controls, keyboard focus, a skip link, labeled fields and live feedback. Keep text readable without JavaScript.
## Responsive behavior
Stack the drawing, navigation and content on phones. Scroll long code locally.
## Interaction states
Show anonymous, loading, empty, pending, approved, rejected and disabled states explicitly. Display new keys once.
## Content voice
Direct instructions in English, Italian, French and Spanish. State the environment before a user shares data.
## Implementation constraints
Astro and Fumadocs build public files offline. Keep sessions, private registrations and keys out of static output.
## Open questions
Revisit scope selection when the API supports permissions beyond profile.
