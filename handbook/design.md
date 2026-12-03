<!-- This page names the generic patterns it advises against. -->
# Design: the student's, not the agent's

The look of the website belongs to the student, as much as the idea does. Coding agents produce
interfaces that all look alike, and a class full of projects made with agents can end up with the same
site twenty times. Nothing in this repository is a design to start from: the test page in `site/` and
the examples in `handbook/examples/` are unstyled on purpose, and the look of AI Showcase belongs
to that project.

## How the agent gets the design from the student

Before writing any CSS, collect the student's design inputs in `wiki/design.md`. Ask for whatever they
can give:

- Pictures: screenshots of websites, posters, book pages, exhibition graphics, apps, objects, their own
  sketches or earlier work. Photos of paper sketches are fine. Save them in `raw/design/` and describe
  each one in a line: what to take from it (the grid, the type, the colours, the mood).
- Words: three to five words for how it should feel, and words for what it should not be.
- Constraints: who sees it, on which device, in which setting (a phone on the street, a projector in a
  gallery, a laptop in a seminar), in which languages.
- Typography: a typeface they like, or what they like about one. Free web fonts come from Google Fonts
  or Fontsource; system fonts need no download.
- Colour: from their pictures, from their subject (the palette of a painting, a city's signage), or
  none at all.
- Interaction: what should happen when someone arrives, while the model works, when the result appears.

Then:

1. Write back in two or three sentences what you understood, and ask whether it is right.
2. Make two or three quick directions that differ from each other (layout, type, colour), each on its
   own page or behind a switch, with real content from the project, not placeholder text. Take
   screenshots at phone and laptop width and show them to the student.
3. Build the chosen direction. Keep colours, type sizes and spacing as CSS custom properties in one
   place (`:root { --text: ...; }`), so the student can change them without searching the code.
4. Show the result at phone and laptop width, ask what to change, repeat. Record decisions in
   `wiki/design.md`.

If the student has no ideas yet, ask questions about the content instead of suggesting a style: what
the most important thing on the page is, what someone should remember, what the project's material
(paintings, maps, sounds, archives) looks like. The design can come from the material.

## Generic patterns to avoid unless the student asks for them

Agents fall back on these when nobody gave them a direction. Each is fine as a deliberate choice; as a
default, it makes the project look like every other AI-made page.

- A "hero" section with a large centred headline, a subheading and a "Get started" button
- Purple, blue or teal gradients; gradient text; glowing neon on dark backgrounds
- Glass effects (blurred translucent panels), soft drop shadows on every box
- Rows of three "feature cards" with an icon, a title and a sentence each
- Emoji or sparkle icons as decoration, a "Powered by AI" badge
- Everything centred, everything in rounded rectangles, the same large border radius on every element
- Inter or the system font for everything because nobody chose one
- Animations on scroll, fade-ins on every element
- Placeholder content: "Lorem ipsum", "Your title here", invented testimonials or statistics
- Copying the structure of the test page or of AI Showcase

## What stays fixed whatever the style

These are about whether people can use the site, not about taste:

- Text contrast at least 4.5 to 1 (large text 3 to 1); check colour pairs with a contrast checker.
- Visible focus outline for keyboard users, buttons that look like buttons, targets of at least 24 by
  24 pixels (44 on phones).
- Works at 320 pixels wide and in landscape; no text in pictures without the same text in the page.
- Respects `prefers-reduced-motion`.

`website.md` lists the parts every AI page needs (input, progress, result, limits, credits). Their
arrangement and look are the student's to decide.
