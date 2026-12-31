# World Tokens

[Project page](https://world-tokens.github.io/) · [Paper](https://openreview.net/forum?id=tEwr6dq6X9) · [GitHub](https://github.com/Autonomous-Agent-Team/WorldTokens) · [Hugging Face](https://huggingface.co/redherring21/WorldTokens) · [ModelScope](https://modelscope.cn/models/redherringcn/WorldTokens)

**World Tokens: Enhancing Embodied Policies with Training-Time World Modeling**

Qu Tang, Benhui Zhuang, Bo Yuan, Xue Yu, Longteng Guo, Junlan Feng

The site uses plain HTML, CSS and JavaScript. GitHub Pages serves the root of the main branch. No build step or external asset server is required. To preview the video controls locally, use a static server with HTTP range support, such as `npx serve .`.

## Contents

- `index.html` contains the text, architecture diagram and BibTeX entry.
- `site.js` contains the benchmark data and paired video controls.
- `assets/demos/` contains example R1 Pro trials from the four fruit tasks. Filenames use the policy, fruit and optional wrist suffix. Each poster shows the first frame of its own video. The player starts both separate trials at 3× and holds the final frame of each recording. The trials share an instruction but object positions and orientations can vary. Percentages refer to all 24 trials per fruit and policy.
- `assets/attention/` contains selected attention maps for the same five task stages, rendered on a common square-root color scale. The model without video supervision keeps the adapter. This comparison differs from the action-only baseline in the benchmark charts.
- `assets/design/` includes the illustrative hero graphic, mark and social preview. The hero arm is a generated illustration. The videos show the physical robot.
- `assets/fonts/` includes Geist, Geist Mono and Newsreader with their OFL notices.

The LIBERO-Plus evaluation, the matched SIMPLER-WidowX baseline and RoboTwin 2.0 experiments supplement the first arXiv version. RoboTwin gains compare separate video co-training variants against standard World Tokens.

## R1 Pro recording selection

The head and wrist cameras for each trial share a recording ID. All examples are from the July 22 session. The web encodes preserve the original frame count, dimensions and frame rate.

| Task | World Tokens | Action-only baseline |
| --- | --- | --- |
| Mango | `165314_381` | `165636_434` |
| Lemon | `162029_531` | `162403_625` |
| Banana | `164303_676` | `164057_177` |
| Strawberry | `163556_757` | `163707_741` |
