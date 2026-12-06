# AI Landing Zones Explorer

An interactive, static web app for exploring AI, agent and AI gateway landing zone architectures on **Azure** and **AWS**. Each architecture is drawn as SVG with nested groups, numbered request flows, a details panel per service, a Well-Architected style review and rough cost estimates. There is no build step and no npm dependency.

## Features

- Eight architectures: four for Azure and four for AWS (see [Zone ids](#zone-ids)).
- Board view with nested groups (management group, subscription, region, VNet, subnet on Azure; organization, OU, account, VPC on AWS), orthogonal connectors and numbered flow steps.
- Click a node for its description, why it matters, controls, Well-Architected pillars, IaC reference and docs link.
- Layer toggles, node removal, dev / prod / enterprise scale, light and dark theme, and a review tab that scores the visible design.
- Design checklist page with a live score and Markdown download.
- Azure vs AWS comparison page that maps a zone to its counterpart.
- Export to SVG, PNG, JSON, draw.io, Markdown and print.
- Shareable URLs: the full board state lives in the query string.

## Run locally

```
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000/. ES modules need an HTTP server, so opening the files directly from disk will not work.

## Validate and test

Requires Node 22 or newer.

```
node scripts/validate.mjs
node --test
```

`scripts/validate.mjs` checks the zone data (unique ids, valid edges and steps, known catalog entries, controls and counterparts). `node --test` runs the engine, layout, routing, URL state and render tests in `tests/`.

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Landing page and zone picker |
| `board.html` | Interactive architecture board |
| `checklist.html` | Design checklist with live score |
| `compare.html` | Azure vs AWS mapping |
| `reference.html` | Generated archify-azure and archify-aws diagrams, each opens full screen in a new tab |
| `about.html` | References and disclaimer |

## Reference diagrams

`site/reference/azure/` and `site/reference/aws/` hold the generated outputs (self-contained interactive `.html` viewer plus `.svg`) copied unchanged from [archify-azure](https://github.com/akashtalole/archify-azure) and [archify-aws](https://github.com/akashtalole/archify-aws) (MIT). `reference.html` lists them as cards. Each card opens the viewer with `target="_blank"`, so it can be used full screen in a new tab. The catalog lives in `site/js/data/reference.js`, and `node scripts/validate.mjs` checks that every entry has both files. To add one, copy the `.html` and `.svg` into the matching folder and add an entry.

## Zone ids

| Cloud | `zone` id | Short alias | Architecture |
| --- | --- | --- | --- |
| azure | `ai-lz-standalone` | `standalone` | AI Landing Zone (standalone) |
| azure | `ai-lz-hub` | `hub` | AI Landing Zone with platform hub |
| azure | `agent-lz` | `agent` | Agent Landing Zone |
| azure | `ai-gateway-lz` | `gateway` | AI Gateway Landing Zone |
| aws | `aws-control-tower-lz` | `control-tower` | Multi-account landing zone for AI |
| aws | `aws-genai-workload` | `genai` | GenAI workload account (Bedrock) |
| aws | `aws-agentic-lz` | `agentcore` | Agentic AI landing zone (AgentCore) |
| aws | `aws-ai-gateway` | `aws-gateway` | AI gateway pattern |

## URL parameters

`board.html` reads all of these. `checklist.html` and `compare.html` read `zone`. `index.html` reads `cloud`. Unknown or invalid values fall back to defaults.

| Parameter | Values | Default | Meaning |
| --- | --- | --- | --- |
| `cloud` | `azure`, `aws` | `azure` | Picks the first zone of that cloud when `zone` is absent |
| `zone` | a zone id or alias from the table above | `ai-lz-standalone` | Architecture to show |
| `hide` | comma list of layers: `identity`, `network`, `data`, `ai`, `agents`, `security`, `observability`, `governance` | none | Hidden layers |
| `rm` | comma list of node ids in the zone | none | Removed nodes |
| `sel` | a node id | none | Selected node, opens the details panel |
| `scale` | `dev`, `prod`, `enterprise` | `prod` | Cost estimate scale |
| `theme` | `light`, `dark` | `light` | Board theme |
| `step` | 1 to the number of flow steps | none | Highlights one numbered flow step |
| `review` | `1` | off | Opens the review tab |

Examples:

```
board.html?zone=aws-agentic-lz
board.html?zone=agentcore&theme=dark&scale=enterprise
board.html?cloud=azure&zone=agent-lz&hide=observability,governance&step=2
```

## Data model

Zones live in `site/js/data/azure.js` and `site/js/data/aws.js`. Shared pieces are in `site/js/data/common.js` (layers, pillars, scales, review checks, Azure to AWS equivalents).

- **Catalog**: a map of service key to `{ label, layer, concept, cost, controls, pillars, iac, doc, desc, why }`. `cost` is a rough monthly USD figure at prod scale. `controls` feed the review. `concept` links equivalent services across clouds.
- **Zone**: `{ id, cloud, name, tagline, summary, root, edges, steps }`.
- **Group**: `{ id, label, kind, groups?, nodes? }`. Groups nest to model the cloud hierarchy.
- **Node**: a catalog entry used with `N(key, overrides)`, which sets `id` to the key unless you override it.
- **Edge**: `E(id, from, to, label, layer)` connects two node ids. **Step**: `{ n, edge, text }` numbers an edge in the request flow.

## Add a zone or node

1. To add a service, add an `S(...)` entry to the catalog in `azure.js` or `aws.js`. If it has an equivalent on the other cloud, give both the same `concept` and add it to `EQUIVALENTS` in `common.js`.
2. To use it, place `N('key')` inside a group of a zone. Use the `id` override when the same service appears twice.
3. To add a zone, define a zone object, add it to the exported zone list for its cloud, and map it in `COUNTERPARTS` in `site/js/engine.js`. Optionally add a short alias in `ZONE_ALIASES`.
4. Run `node scripts/validate.mjs && node --test`.

## Deployment

`.github/workflows/pages.yml` validates, tests and deploys `site/` to GitHub Pages on every push to `main`. Enable Pages with the "GitHub Actions" source in the repository settings.

## Estimates disclaimer

Costs are rough, order-of-magnitude heuristics for comparing designs. They are not quotes and ignore token usage, discounts and region differences. Use the Azure Pricing Calculator or AWS Pricing Calculator for real numbers.

## References

- [CloudAI-Stack-Selector](https://github.com/akashtalole/CloudAI-Stack-Selector): board and URL state model this project follows
- [archify-azure](https://github.com/akashtalole/archify-azure): nested groups, callouts and review style
- [Azure/AI-Landing-Zones](https://github.com/Azure/AI-Landing-Zones) and its [documentation site](https://azure.github.io/AI-Landing-Zones/)
- [AWS Prescriptive Guidance: landing zone](https://docs.aws.amazon.com/prescriptive-guidance/latest/strategy-migration/aws-landing-zone.html)
- [AWS Control Tower](https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html)
- [Landing Zone Accelerator on AWS](https://aws.amazon.com/solutions/implementations/landing-zone-accelerator-on-aws/)
- [Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html)

## Disclaimer

Independent research project. Not affiliated with, endorsed by or sponsored by Microsoft or Amazon Web Services. No vendor icon packs are bundled.

## License

Apache 2.0, see [LICENSE](LICENSE).
