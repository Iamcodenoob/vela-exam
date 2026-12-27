# Vela

**Live site** — [https://iamcodenoob.github.io/vela-exam/](https://iamcodenoob.github.io/vela-exam/)

An independent, browser-based exam simulator. All assets are local, including Mozilla PDF.js and its worker. The vendor folder contains its licenses. No build or account required.

## Publish on GitHub Pages

1. Put the contents of this folder at the root of your repository. Keep the vendor folder intact. Do not commit your exam papers or answer keys.
2. In repository Settings → Pages, choose Deploy from a branch, then main and / (root). Save.
3. Open the published HTTPS address in a modern browser. Import your own papers using the page.

For local use, run `python -m http.server 8765 --bind 127.0.0.1` from this folder and open http://127.0.0.1:8765/. Opening index.html directly from disk will block JavaScript modules in most browsers.

## October 2026 question bank

Import your own 1,130-page typeset PDF once. Vela recognises a saved copy on the next visit. The default is 20 random questions from Paper 1 in 75 minutes. Single sessions can also use Paper 2. Two-paper sessions use the two main sections in order.

Paper 1 has 246 graded questions (206 P1, one P2 and 39 A). Paper 2 has 200 (43 P1, 121 P2 and 36 A). Select **Categories** to search all 553 entries by ID or skill, including 82 Paper 1 and 25 Paper 2 Notebook entries.

These are editorial assignments based on the [UAT-UK paper descriptions](https://esat-tmua.ac.uk/about-the-tests/tmua-test/). Direct calculations, modelling and graph problems go in Paper 1. Implications, counterexamples, proof checks and deductions go in Paper 2. For example, P1-251 tests necessity and sufficiency, while P2-104 asks for a discriminant calculation. Historical attempts keep their printed IDs, original papers and scores. The progress and performance breakdowns use the current classification.

 Notes lists excluded entries by ID and reason. Question positions for custom selections refer to the filtered section. After submitting, select a question in the results table to see the correct choice and worked solution. Keep the PDF in your library to retain solution previews.

Notebook lets you work through the other 107 questions on paper without a timer. Reveal the supplied solution when ready. Notebook completion is saved separately. Some source questions are incomplete or have conflicting answers, so check the warning above each question. Dark mode applies to the dashboard only. The exam has its own colour settings.

Random papers use unseen questions first. Each section tracks its own round using the submitted papers in this browser, counting only questions with a selected answer. Reset progress starts both paper counters over without removing results. If fewer questions remain than you requested, those appear first, followed by the start of another round. A question never appears twice in the same paper. Deleting a result recalculates progress from the remaining history. Original order, Shuffle all and Custom selection allow deliberate repeats.

## Other paper setup

- Drop in a PDF. Large banks default to a random selection of 20 without replacement. Select a section if available. For a fully marked random paper, enable the answer key filter.
- For two papers, choose Two papers and set up each independently. Each timer is in minutes. The two-minute break begins when paper 1 ends and can be skipped.
- Custom selection uses positions in the current section, such as `1-4, 9, 12`. Check pages uses PDF page numbers instead. There, `2, 3, 4-6, 7` makes four questions with the third spanning three pages.
- Detection recognises numbered Question headings and P1-, P2- and A- bank identifiers. Check the page list before starting. Scans without text need manual page selection. Multiple questions on one page need separate pages before import.
- Mark scheme reads common numbered answer pairs and labelled solutions. Check all detected answers. Enter single letters A–H in source order or a dash for unknown. Image-only keys and mathematical answers without a letter need manual entry. An unkeyed question is excluded from the score. Changes apply to future attempts.

## Sitting a paper

Use A–H to answer, arrow keys to navigate, Alt+F to flag and V for the navigator. Click an answer again to clear it or right-click an option to strike it through. Aligned vertical choices can be selected on the page. Other layouts use a letter row. Full page restores margins and the letter row.

Choose Pause in the exam toolbar to hide the question and freeze both timers. Use Resume exam to continue. Choose Back to main menu to save a paused session in this browser. Under New session, choose Resume paper to continue later. You can keep multiple papers paused. Pausing survives a reload. Without pausing, the exam clock continues while the tab is hidden or closed. Time stays with the current question across tab switches, reloads and revisits. Navigator and submission confirmation time are separate. Pauses and breaks are excluded. Displayed seconds are rounded together to match the total. Older results show any unaccounted time separately. Reload the same address to resume. Use one tab at a time.

Library files and results use IndexedDB. Active sessions use localStorage. These are specific to the browser profile and site address. Clearing site data removes them. The sample session is excluded from history.

## History and question sources

History lists submitted October bank questions by submission time. Filter by original P1, P2 or A identifier, search an ID or select Mistakes or Skipped. Selecting an ID opens the question and its worked solution. Repeated attempts have separate rows. Deleting a result removes its entries from History.

In Single paper mode the Paper 1 and Paper 2 presets include A questions classified by topic. Choose P1 only or P2 only for the original sections. A only draws from all 75 additional questions. P1 + all A and P2 + all A include the full A set. All mixed combines all 446 graded questions. The same saved attempts contribute to each applicable pool.

## Retries and review PDFs

History shows timing bars for the displayed page of attempts. Mistakes and Skipped show the latest unresolved outcome per source ID. A correct answer in a later submitted paper clears that ID, while earlier answers stay in Answered. Removing results recalculates the list.

Use Retry mistakes & skipped on the dashboard or History to practise across all saved October bank sessions. In results, Retry missed questions limits the pool to that paper. Choose mistakes, skips or both, a question count and optional timer.

Export PDF on each results page uses PDF-lib (license included in vendor) to generate a local file. Choose all, missed, flagged or individual questions. Each question is rendered as an image to preserve diagrams and mathematical notation. The header contains selectable answer and timing text. Worked solutions are optional for the October bank. Only share materials you have permission to share.

The Paper 1 and Paper 2 counters use skills across all three PDF sections. P1 only and P2 only track printed IDs separately. History offers both filters. For example, an answer to an A question assigned to Paper 2 advances Paper 2 and A only, while P2 only stays unchanged. Random samples reserve questions in paused sessions and use skipped questions after unseen ones. If paused sessions block the end of a round, reduce the sample size or finish those sessions first.
