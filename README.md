# World Tokens

[Project page](https://world-tokens.github.io/) · [Paper](https://arxiv.org/abs/2608.09730)

**World Tokens: Enhancing Embodied Policies with Training-Time World Modeling**

Qu Tang, Benhui Zhuang, Bo Yuan, Xue Yu, Longteng Guo, Junlan Feng

The site uses plain HTML, CSS and JavaScript. GitHub Pages serves the root of the main branch. No build step or external asset server is required. To preview the video controls locally, use a static server with HTTP range support, such as `npx serve .`.

## Contents

- `index.html` contains the text, architecture diagram and BibTeX entry.
- `site.js` contains the benchmark data, attention steps and paired video controls.
- `assets/demos/` contains example R1 Pro trials from the four fruit tasks. Filenames use the policy, fruit and optional wrist suffix. Clips retain their native timing. The player defaults to 3× and holds the final frame of the shorter trial. The last second of the lemon wrist recording for World Tokens was removed after task completion.
- `assets/attention/` contains selected attention maps for the same five task stages, rendered on a common square-root color scale. The model without video supervision keeps the adapter. This comparison differs from the action-only baseline in the benchmark charts.
- `assets/design/` includes the illustrative hero graphic, mark and social preview. The hero arm is a generated illustration. The videos show the physical robot.
- `assets/fonts/` includes Geist, Geist Mono and Newsreader with their OFL notices.

The LIBERO-Plus evaluation and the matched SIMPLER-WidowX baseline supplement the first arXiv version.
