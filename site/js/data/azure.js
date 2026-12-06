// Azure AI landing zone catalog. Modeled on Azure/AI-Landing-Zones (azure.github.io/AI-Landing-Zones).
import { useNode } from './common.js';

const AVM = 'Azure Verified Modules (Bicep / Terraform)';
const AILZ_BICEP = 'Azure/AI-Landing-Zones (Bicep)';
const AILZ_TF = 'Azure/AI-Landing-Zones (Terraform)';

const S = (id, label, layer, concept, cost, controls, pillars, iac, doc, desc, why) => [
  id,
  { label, layer, concept, cost, controls, pillars, iac, doc, desc, why },
];

export const AZURE_CATALOG = Object.fromEntries([
  S('users', 'Users and client apps', 'network', 'users', 0, [], ['security'], '-', 'https://learn.microsoft.com/azure/architecture/ai-ml/', 'Employees, customers or upstream applications calling the AI workload.', 'Defines the trust boundary: everything from here is untrusted until authenticated.'),
  S('onprem', 'On-premises / other clouds', 'network', 'hybrid', 0, [], ['reliability'], '-', 'https://learn.microsoft.com/azure/architecture/networking/guide/network-level-segmentation', 'Corporate network or other clouds reaching private AI endpoints.', 'Private AI endpoints are reached over ExpressRoute or VPN, never the public internet.'),
  S('entra', 'Microsoft Entra ID', 'identity', 'identity', 60, ['sso-mfa'], ['security'], 'Entra configuration (portal / Graph / Terraform azuread)', 'https://learn.microsoft.com/entra/fundamentals/whatis', 'Tenant identity provider for users, groups, service principals and conditional access.', 'Central SSO and MFA. Foundry, Search and Cosmos DB use Entra RBAC instead of API keys.'),
  S('agentid', 'Microsoft Entra Agent ID', 'identity', 'agent-identity', 20, ['agent-identity'], ['security', 'responsible'], 'Entra Agent ID (preview) + Foundry project identity', 'https://learn.microsoft.com/entra/agent-id/identity-platform/what-is-agent-id', 'Distinct, governable identity for each AI agent, with scoped delegated or app permissions.', 'Lets you apply conditional access, least privilege and lifecycle to agents like any other principal.'),
  S('mgmt', 'Management groups and policy', 'governance', 'policy', 0, ['policy-guardrails'], ['security', 'operations'], 'Azure Policy via ALZ accelerator / AVM ptn/alz', 'https://learn.microsoft.com/azure/governance/policy/overview', 'Azure Policy initiatives assigned at the Landing Zones management group: deny public network access, require private endpoints, enforce diagnostics and approved regions.', 'Guardrails apply to every AI subscription automatically instead of per-team review.'),
  S('costmgmt', 'Cost Management and budgets', 'governance', 'cost', 0, ['cost-governance'], ['cost'], 'Microsoft.Consumption/budgets (AVM)', 'https://learn.microsoft.com/azure/cost-management-billing/', 'Budgets, anomaly alerts and tag-based chargeback for token and compute spend.', 'AI spend is usage driven and can spike. Budgets and tags give early warning and attribution.'),
  S('avm', 'IaC: AI Landing Zone modules', 'governance', 'landing-zone-automation', 0, ['iac'], ['operations'], AILZ_BICEP + ' / ' + AILZ_TF + ' built on ' + AVM, 'https://azure.github.io/AI-Landing-Zones/', 'Reference implementation of the AI landing zone as Bicep or Terraform, composed of Azure Verified Modules. Also available with azd for the full agent application.', 'Repeatable, reviewable deployments with consistent defaults across the 15 supported regions.'),
  S('defender', 'Defender for Cloud', 'security', 'threat-protection', 400, ['threat-protection', 'cspm'], ['security'], 'Microsoft.Security/pricings (AVM)', 'https://learn.microsoft.com/azure/defender-for-cloud/ai-threat-protection', 'CSPM plus AI threat protection for Foundry and Azure OpenAI: jailbreak, credential theft and data exfiltration alerts.', 'Detects prompt injection and anomalous model usage that network controls cannot see.'),
  S('purview', 'Microsoft Purview', 'governance', 'data-governance', 400, ['data-governance'], ['responsible', 'security'], 'Microsoft.Purview/accounts', 'https://learn.microsoft.com/purview/ai-microsoft-purview', 'Data map, sensitivity labels, DLP and AI interaction auditing across data sources feeding the AI workload.', 'Know what sensitive data is indexed or sent to models and prove it for audit.'),
  S('appgw', 'Application Gateway + WAF v2', 'network', 'waf', 330, ['waf'], ['security', 'reliability'], 'avm/res/network/application-gateway', 'https://learn.microsoft.com/azure/application-gateway/overview', 'Layer 7 load balancer with OWASP and bot rule sets, TLS termination, in its own subnet.', 'Single hardened public entry. Everything behind it stays private.'),
  S('ddos', 'DDoS Protection', 'network', 'ddos', 2944, ['ddos'], ['security', 'reliability'], 'avm/res/network/ddos-protection-plan', 'https://learn.microsoft.com/azure/ddos-protection/ddos-protection-overview', 'Network DDoS protection plan attached to the public IP of the gateway.', 'Protects the public entry point from volumetric attacks. Often shared at platform level.'),
  S('firewall', 'Azure Firewall', 'network', 'firewall', 1100, ['egress-control'], ['security'], 'avm/res/network/azure-firewall', 'https://learn.microsoft.com/azure/firewall/overview', 'Central egress with FQDN rules and threat intelligence. Spokes use user defined routes to 0.0.0.0/0 via the firewall.', 'Prevents agents and apps from calling arbitrary internet endpoints (exfiltration, tool abuse).'),
  S('bastion', 'Azure Bastion', 'network', 'bastion', 140, ['secure-admin'], ['security', 'operations'], 'avm/res/network/bastion-host', 'https://learn.microsoft.com/azure/bastion/bastion-overview', 'Browser or native client RDP/SSH to the jumpbox over TLS with no public IP on the VM.', 'Removes management ports from the internet.'),
  S('jumpbox', 'Jumpbox VM', 'network', null, 70, [], ['operations'], AILZ_BICEP + ' (optional)', 'https://learn.microsoft.com/azure/architecture/guide/technology-choices/compute-decision-tree', 'Admin VM inside the VNet used to reach private endpoints for data plane tasks, e.g. seeding Search indexes.', 'Needed because PaaS public access is disabled. Can be dropped when using private CI agents.'),
  S('apim', 'API Management (AI gateway)', 'network', 'api-gateway', 2800, ['ai-gateway', 'token-limits', 'model-failover'], ['security', 'cost', 'reliability', 'performance'], 'avm/res/api-management/service; Azure-Samples/AI-Gateway', 'https://learn.microsoft.com/azure/api-management/genai-gateway-capabilities', 'Premium or v2 APIM in its own subnet exposing Foundry models behind llm-token-limit, llm-emit-token-metric, backend pools and managed identity auth.', 'One place for quotas, chargeback, failover and policy for all model traffic.'),
  S('peering', 'VNet peering to hub', 'network', 'hub-network', 5, [], ['reliability'], 'avm/res/network/virtual-network (peerings)', 'https://learn.microsoft.com/azure/architecture/networking/architecture/hub-spoke', 'Peering from the AI spoke VNet to the connectivity hub, with UDRs forcing egress through the firewall.', 'Reuses shared firewall, DNS and hybrid connectivity from the platform landing zone.'),
  S('hybridgw', 'ExpressRoute / VPN gateway', 'network', 'hybrid', 400, [], ['reliability'], 'avm/ptn/network/hub-networking', 'https://learn.microsoft.com/azure/expressroute/expressroute-introduction', 'Private hybrid connectivity from on-premises to the hub.', 'Lets internal users and data sources reach private AI endpoints.'),
  S('privdns', 'Private DNS zones', 'network', 'private-dns', 10, [], ['reliability', 'security'], 'avm/res/network/private-dns-zone', 'https://learn.microsoft.com/azure/private-link/private-endpoint-dns', 'privatelink zones for cognitiveservices, openai, search, documents, vaultcore, blob and azurecr, linked to the VNets.', 'Without correct private DNS, private endpoints fail name resolution.'),
  S('pe', 'Private endpoints', 'network', 'private-endpoint', 60, ['private-endpoints'], ['security'], 'avm/res/network/private-endpoint', 'https://learn.microsoft.com/azure/private-link/private-endpoint-overview', 'One private endpoint per PaaS resource in a dedicated subnet: Foundry, AI Search, Cosmos DB, Storage, Key Vault, ACR, App Configuration.', 'Public network access is disabled on every dependency. Traffic stays on the Microsoft backbone.'),
  S('foundry', 'Microsoft Foundry account', 'ai', 'model-platform', 1500, ['content-safety', 'managed-identity'], ['security', 'responsible', 'performance'], 'avm/ptn/ai-ml/ai-foundry (Bicep/TF)', 'https://learn.microsoft.com/azure/ai-foundry/what-is-azure-ai-foundry', 'Foundry resource (Azure AI Services) hosting model deployments such as GPT and embeddings, with content filters and Entra-only auth.', 'The model plane. Capacity, region and quota decisions start here.'),
  S('project', 'Foundry project', 'ai', 'model-platform', 0, ['managed-identity'], ['operations', 'security'], 'avm/ptn/ai-ml/ai-foundry (project + connections)', 'https://learn.microsoft.com/azure/ai-foundry/how-to/create-projects', 'Project scope with connections to Search, Cosmos DB and Storage, plus its own managed identity and RBAC.', 'Project isolation gives teams separate data, agents and access.'),
  S('agentsvc', 'Foundry Agent Service', 'agents', 'agent-service', 300, ['managed-identity'], ['operations', 'performance'], 'Foundry project capability host (Standard Agent Setup, BYO storage)', 'https://learn.microsoft.com/azure/ai-foundry/agents/overview', 'Managed agent runtime with threads, tools, file search and MCP tool calling. Standard setup uses your own Cosmos DB, Storage and AI Search in a delegated agent subnet.', 'Customer-owned state and VNet injection satisfy data residency and isolation requirements.'),
  S('search', 'Azure AI Search', 'data', 'vector-search', 750, ['retrieval', 'zone-redundancy', 'private-endpoints'], ['performance', 'reliability'], 'avm/res/search/search-service', 'https://learn.microsoft.com/azure/search/search-what-is-azure-search', 'Hybrid vector and keyword retrieval with semantic ranking, indexed from Storage or Cosmos DB.', 'Grounds responses in enterprise data (RAG) with document-level security.'),
  S('cosmos', 'Azure Cosmos DB', 'data', 'nosql', 300, ['backup', 'zone-redundancy'], ['reliability'], 'avm/res/document-db/database-account', 'https://learn.microsoft.com/azure/cosmos-db/introduction', 'Conversation history, agent thread state and app metadata with Entra RBAC and continuous backup.', 'Low latency state with zone redundancy and point-in-time restore.'),
  S('storage', 'Azure Storage', 'data', 'object-storage', 40, ['backup'], ['reliability', 'security'], 'avm/res/storage/storage-account', 'https://learn.microsoft.com/azure/storage/blobs/storage-blobs-introduction', 'Documents, uploaded files and agent file artifacts in Blob Storage with soft delete and shared key access disabled.', 'Source of truth for RAG content and ingestion.'),
  S('keyvault', 'Azure Key Vault', 'security', 'secrets', 5, ['key-management'], ['security'], 'avm/res/key-vault/vault', 'https://learn.microsoft.com/azure/key-vault/general/overview', 'Secrets, certificates and customer-managed keys with RBAC, purge protection and private endpoint.', 'Keeps third party tool credentials and CMKs out of code and config.'),
  S('acr', 'Azure Container Registry', 'agents', 'registry', 170, [], ['security', 'operations'], 'avm/res/container-registry/registry', 'https://learn.microsoft.com/azure/container-registry/container-registry-intro', 'Premium registry with private endpoint holding agent and app images.', 'Private image pulls for Container Apps with managed identity.'),
  S('appconfig', 'Azure App Configuration', 'governance', 'app-config', 36, [], ['operations'], 'avm/res/app-configuration/configuration-store', 'https://learn.microsoft.com/azure/azure-app-configuration/overview', 'Feature flags, model names and prompt settings with Key Vault references.', 'Change model or prompt configuration without redeploying.'),
  S('aca', 'Azure Container Apps', 'agents', 'container-platform', 400, ['managed-identity', 'zone-redundancy'], ['reliability', 'operations'], 'avm/res/app/managed-environment', 'https://learn.microsoft.com/azure/container-apps/overview', 'Workload-profile environment in the agent subnet running the chat or agent app, scale-to-zero and Dapr optional.', 'Serverless containers with VNet integration and managed identity.'),
  S('maf', 'Agent app (Microsoft Agent Framework)', 'agents', 'agent-framework', 0, ['managed-identity'], ['operations'], 'azd template: Azure-Samples (Bicep or Terraform)', 'https://learn.microsoft.com/agent-framework/overview/agent-framework-overview', 'Agent orchestration code built with Microsoft Agent Framework, deployed as a container app. Calls Foundry Agent Service and tools.', 'Open source SDK with OpenTelemetry tracing built in.'),
  S('mcp', 'Tool / MCP servers', 'agents', 'tool-gateway', 60, [], ['security', 'operations'], 'Container Apps jobs/apps or Azure Functions', 'https://learn.microsoft.com/azure/api-management/mcp-server-overview', 'Internal tools and Model Context Protocol servers the agent invokes: line of business APIs, search and code tools.', 'Each tool is a distinct blast radius. Keep them private and individually authorized.'),
  S('mcpgw', 'API Management MCP gateway', 'network', 'tool-gateway', 700, ['tool-gateway', 'ai-gateway'], ['security'], 'avm/res/api-management/service (v2)', 'https://learn.microsoft.com/azure/api-management/export-rest-mcp-server', 'APIM exposing REST APIs as MCP servers with OAuth validation, rate limits and audit.', 'Governed, observable tool access for agents.'),
  S('contentsafety', 'Content Safety and Prompt Shields', 'security', 'content-safety', 100, ['content-safety'], ['responsible', 'security'], 'Foundry RAI policies (Microsoft.CognitiveServices/accounts/raiPolicies)', 'https://learn.microsoft.com/azure/ai-services/content-safety/overview', 'Input and output filters, jailbreak and indirect prompt injection detection, groundedness detection.', 'Blocks harmful content and prompt attacks on the model plane.'),
  S('eval', 'Foundry evaluations and red teaming', 'ai', 'evaluation', 50, ['evaluation'], ['responsible', 'operations'], 'azure-ai-evaluation SDK in CI', 'https://learn.microsoft.com/azure/ai-foundry/concepts/evaluation-approach-gen-ai', 'Quality, safety and agent-specific evaluators, AI red teaming agent, run in CI and in production sampling.', 'Regression gate for prompts, models and agents.'),
  S('redis', 'Azure Managed Redis', 'data', 'cache', 400, ['semantic-cache'], ['performance', 'cost'], 'avm/res/cache/redis-enterprise', 'https://learn.microsoft.com/azure/redis/overview', 'Semantic cache for the AI gateway (azure-openai-semantic-cache policies) using vector search.', 'Cuts tokens and latency for repeated questions.'),
  S('eventhub', 'Event Hubs', 'observability', 'event-stream', 150, [], ['operations', 'cost'], 'avm/res/event-hub/namespace', 'https://learn.microsoft.com/azure/event-hubs/event-hubs-about', 'Stream of per-request token usage from the gateway for chargeback and analytics.', 'Decouples usage telemetry from request latency.'),
  S('docintel', 'Document Intelligence', 'ai', 'document-ai', 150, [], ['performance'], 'avm/res/cognitive-services/account (FormRecognizer)', 'https://learn.microsoft.com/azure/ai-services/document-intelligence/overview', 'Layout and field extraction for document generation and content processing scenarios.', 'Turns PDFs and scans into structured data for RAG.'),
  S('law', 'Log Analytics workspace', 'observability', 'logging', 300, ['central-logging', 'audit-logging'], ['operations', 'security'], 'avm/res/operational-insights/workspace', 'https://learn.microsoft.com/azure/azure-monitor/logs/log-analytics-overview', 'Workspace receiving diagnostic settings from Foundry, APIM, Firewall, Key Vault, Search and Cosmos DB, plus Activity Log.', 'One query surface for security and operations, with retention policy.'),
  S('appins', 'Application Insights', 'observability', 'tracing', 100, ['tracing'], ['operations', 'performance'], 'avm/res/insights/component', 'https://learn.microsoft.com/azure/azure-monitor/app/app-insights-overview', 'Workspace-based APM with OpenTelemetry traces of prompts, tool calls and token use, and Foundry tracing.', 'Needed to debug non-deterministic agent behavior.'),
].map(([id, t]) => [id, { id, ...t }]));

const N = (key, over) => useNode(AZURE_CATALOG, key, over);
const E = (id, from, to, label, layer, dashed = false) => ({ id, from, to, label, layer, dashed });
const G = (id, label, kind, o = {}) => ({ id, label, kind, ...o });

export const AZURE_REGIONS = [
  ['australiaeast', 'Australia East'], ['eastus', 'East US'], ['francecentral', 'France Central'],
  ['germanywestcentral', 'Germany West Central'], ['japaneast', 'Japan East'], ['koreacentral', 'Korea Central'],
  ['norwayeast', 'Norway East'], ['polandcentral', 'Poland Central'], ['southafricanorth', 'South Africa North'],
  ['southeastasia', 'Southeast Asia'], ['spaincentral', 'Spain Central'], ['swedencentral', 'Sweden Central'],
  ['switzerlandnorth', 'Switzerland North'], ['uaenorth', 'UAE North'], ['uksouth', 'UK South'],
].map(([id, name]) => ({ id, name }));

export const AZURE_USE_CASES = [
  { id: 'chat', name: 'Chat using Azure AI Foundry', desc: 'Grounded chat over enterprise data with Search and Foundry models.' },
  { id: 'agents', name: 'Agents using Azure AI Foundry', desc: 'Autonomous agents with tools on Foundry Agent Service.' },
  { id: 'docgen', name: 'Document generation', desc: 'Generate drafts and reports from templates and source documents.' },
  { id: 'convagent', name: 'Conversational agent', desc: 'Customer or employee assistant with memory and handoff.' },
  { id: 'copilot', name: 'Build your own copilot', desc: 'Embed an assistant into a line of business application.' },
  { id: 'content', name: 'Content processing', desc: 'Extract, classify and validate content from documents at scale.' },
  { id: 'mining', name: 'Conversation knowledge mining', desc: 'Mine call and chat transcripts for insights.' },
  { id: 'modernize', name: 'Modernize your code', desc: 'AI-assisted migration and refactoring of legacy code.' },
];

const sharedDocs = [
  { label: 'Azure AI Landing Zones', url: 'https://azure.github.io/AI-Landing-Zones/' },
  { label: 'Azure/AI-Landing-Zones repo', url: 'https://github.com/Azure/AI-Landing-Zones' },
  { label: 'CAF: AI scenario', url: 'https://learn.microsoft.com/azure/cloud-adoption-framework/scenarios/ai/' },
  { label: 'WAF: AI workloads', url: 'https://learn.microsoft.com/azure/well-architected/ai/' },
];

const paasGroup = (extra = []) =>
  G('paas', 'AI services and data (public access disabled)', 'group', {
    cols: 3,
    nodes: [N('foundry'), N('project'), N('search'), N('cosmos'), N('storage'), N('keyvault'), N('acr'), N('appconfig'), ...extra],
  });

const obsGroup = () => G('obs', 'Monitoring', 'group', { nodes: [N('law'), N('appins')] });
const tenantServices = (extra = []) =>
  G('tenant-svc', 'Tenant and subscription services', 'group', {
    cols: 3,
    nodes: [N('entra'), N('mgmt'), N('defender'), N('purview'), N('costmgmt'), N('avm'), ...extra],
  });

const spokeSubnets = ({ withEdge = true, standalone = true, apimNode = true, agentNodes } = {}) => {
  const sn = [];
  if (withEdge) sn.push(G('sn-appgw', 'AppGatewaySubnet', 'subnet', { nodes: [N('appgw')] }));
  if (standalone) {
    sn.push(G('sn-fw', 'AzureFirewallSubnet', 'subnet', { nodes: [N('firewall')] }));
    sn.push(G('sn-bastion', 'AzureBastionSubnet', 'subnet', { nodes: [N('bastion')] }));
    sn.push(G('sn-jump', 'jumpbox subnet', 'subnet', { nodes: [N('jumpbox')] }));
  }
  if (apimNode) sn.push(G('sn-apim', 'apim subnet', 'subnet', { nodes: [N('apim')] }));
  sn.push(G('sn-agent', 'agent subnet (delegated to Container Apps)', 'subnet', { nodes: agentNodes || [N('aca')] }));
  sn.push(G('sn-pe', 'private endpoints subnet', 'subnet', { nodes: [N('pe'), N('privdns')] }));
  return sn;
};

const regionWrap = (id, label, children) => G(id, label, 'region', { groups: children });

// 1. Standalone AI landing zone
const standalone = {
  id: 'ai-lz-standalone',
  cloud: 'azure',
  name: 'AI Landing Zone (standalone)',
  tagline: 'Self-contained private AI workload with its own firewall, Bastion and DNS.',
  summary: 'Single subscription deployment of the AI landing zone for teams without a platform hub. Includes its own Azure Firewall, Bastion, jumpbox and Private DNS. All PaaS dependencies use private endpoints and Entra authentication. Supported in 15 regions where all required services co-exist.',
  tags: ['rag', 'agents'],
  docs: sharedDocs,
  regions: AZURE_REGIONS,
  useCases: AZURE_USE_CASES,
  root: G('tenant', 'Microsoft Entra tenant', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users')] }),
      G('mg-lz', 'Management group: Landing Zones', 'mgmt', {
        groups: [
          G('sub-ai', 'Subscription: AI landing zone', 'subscription', {
            groups: [
              regionWrap('region', 'Region (one of 15 supported)', [
                G('vnet', 'AI landing zone VNet', 'network', { cols: 2, groups: spokeSubnets() }),
                paasGroup(),
                obsGroup(),
              ]),
            ],
          }),
        ],
      }),
      tenantServices(),
    ],
  }),
  edges: [
    E('e-users-appgw', 'users', 'appgw', 'HTTPS', 'network'),
    E('e-appgw-aca', 'appgw', 'aca', 'routes to app', 'network'),
    E('e-aca-apim', 'aca', 'apim', 'model calls', 'ai'),
    E('e-apim-foundry', 'apim', 'foundry', 'managed identity, private link', 'ai'),
    E('e-aca-search', 'aca', 'search', 'retrieve context', 'data'),
    E('e-aca-cosmos', 'aca', 'cosmos', 'chat history', 'data'),
    E('e-aca-fw', 'aca', 'firewall', 'egress via UDR', 'network'),
    E('e-aca-ai', 'aca', 'appins', 'traces and metrics', 'observability'),
    E('e-search-storage', 'search', 'storage', 'indexer', 'data', true),
    E('e-acr-aca', 'acr', 'aca', 'image pull', 'agents', true),
    E('e-aca-kv', 'aca', 'keyvault', 'secrets', 'security', true),
    E('e-aca-cfg', 'aca', 'appconfig', 'settings and flags', 'governance', true),
    E('e-bastion-jump', 'bastion', 'jumpbox', 'admin session', 'network', true),
    E('e-entra-aca', 'entra', 'aca', 'workload identity', 'identity', true),
    E('e-defender-foundry', 'defender', 'foundry', 'AI threat protection', 'security', true),
    E('e-purview-storage', 'purview', 'storage', 'scan and classify', 'governance', true),
    E('e-foundry-law', 'foundry', 'law', 'diagnostics', 'observability', true),
  ],
  steps: [
    { n: 1, edge: 'e-users-appgw', text: 'A user reaches the public Application Gateway. The WAF inspects the request and DDoS protection covers the public IP.' },
    { n: 2, edge: 'e-appgw-aca', text: 'The gateway forwards traffic to the chat or agent app in Container Apps over the private network.' },
    { n: 3, edge: 'e-aca-apim', text: 'The app sends model requests to API Management so quotas and logging apply.' },
    { n: 4, edge: 'e-apim-foundry', text: 'APIM authenticates to Foundry with its managed identity through the private endpoint.' },
    { n: 5, edge: 'e-aca-search', text: 'The app retrieves grounding passages from AI Search.' },
    { n: 6, edge: 'e-aca-cosmos', text: 'Conversation state is stored in Cosmos DB.' },
    { n: 7, edge: 'e-aca-fw', text: 'Any outbound call leaves through Azure Firewall where FQDN rules apply.' },
    { n: 8, edge: 'e-aca-ai', text: 'Traces, token counts and latency flow to Application Insights.' },
  ],
};

// 2. AI landing zone with platform hub
const withHub = {
  id: 'ai-lz-hub',
  cloud: 'azure',
  name: 'AI Landing Zone with platform hub',
  tagline: 'Application landing zone spoke connected to an Azure Landing Zone platform.',
  summary: 'The AI workload runs as an application landing zone under the Landing Zones management group. Connectivity, DNS, firewall, Bastion and logging come from the Platform management group (hub and spoke). Policy is inherited from management groups, so the spoke carries only workload resources.',
  tags: ['rag', 'agents', 'hub'],
  docs: sharedDocs.concat([{ label: 'Azure Landing Zones', url: 'https://learn.microsoft.com/azure/cloud-adoption-framework/ready/landing-zone/' }]),
  regions: AZURE_REGIONS,
  useCases: AZURE_USE_CASES,
  root: G('tenant', 'Microsoft Entra tenant', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users'), N('onprem')] }),
      G('mg-platform', 'Management group: Platform', 'mgmt', {
        groups: [
          G('sub-conn', 'Subscription: Connectivity', 'subscription', {
            groups: [
              G('hub', 'Hub VNet', 'network', {
                cols: 2,
                groups: [
                  G('sn-hfw', 'AzureFirewallSubnet', 'subnet', { nodes: [N('firewall')] }),
                  G('sn-hbastion', 'AzureBastionSubnet', 'subnet', { nodes: [N('bastion')] }),
                  G('sn-hgw', 'GatewaySubnet', 'subnet', { nodes: [N('hybridgw')] }),
                  G('sn-hdns', 'Private DNS zones', 'subnet', { nodes: [N('privdns'), N('ddos')] }),
                ],
              }),
            ],
          }),
          G('sub-mgmt', 'Subscription: Management', 'subscription', { nodes: [N('law'), N('defender')] }),
        ],
      }),
      G('mg-lz', 'Management group: Landing Zones', 'mgmt', {
        groups: [
          G('sub-ai', 'Subscription: AI application landing zone', 'subscription', {
            groups: [
              regionWrap('region', 'Region (one of 15 supported)', [
                G('vnet', 'AI spoke VNet', 'network', {
                  cols: 2,
                  groups: [
                    G('sn-appgw', 'AppGatewaySubnet', 'subnet', { nodes: [N('appgw')] }),
                    G('sn-apim', 'apim subnet', 'subnet', { nodes: [N('apim')] }),
                    G('sn-agent', 'agent subnet (Container Apps)', 'subnet', { nodes: [N('aca')] }),
                    G('sn-pe', 'private endpoints subnet', 'subnet', { nodes: [N('pe'), N('peering')] }),
                  ],
                }),
                paasGroup(),
                G('obs', 'Workload monitoring', 'group', { nodes: [N('appins')] }),
              ]),
            ],
          }),
        ],
      }),
      G('tenant-svc', 'Tenant and governance services', 'group', {
        cols: 3,
        nodes: [N('entra'), N('mgmt'), N('purview'), N('costmgmt'), N('avm')],
      }),
    ],
  }),
  edges: [
    E('e-users-appgw', 'users', 'appgw', 'HTTPS', 'network'),
    E('e-appgw-aca', 'appgw', 'aca', 'routes to app', 'network'),
    E('e-aca-apim', 'aca', 'apim', 'model calls', 'ai'),
    E('e-apim-foundry', 'apim', 'foundry', 'private link', 'ai'),
    E('e-aca-search', 'aca', 'search', 'retrieve context', 'data'),
    E('e-aca-peering', 'aca', 'peering', 'default route to hub', 'network'),
    E('e-peering-fw', 'peering', 'firewall', 'inspected egress', 'network'),
    E('e-onprem-gw', 'onprem', 'hybridgw', 'ExpressRoute / VPN', 'network'),
    E('e-gw-fw', 'hybridgw', 'firewall', 'inspect hybrid traffic', 'network', true),
    E('e-bastion-pe', 'bastion', 'pe', 'admin via peering', 'network', true),
    E('e-pe-dns', 'pe', 'privdns', 'resolve privatelink', 'network', true),
    E('e-aca-ai', 'aca', 'appins', 'traces', 'observability'),
    E('e-fw-law', 'firewall', 'law', 'firewall logs', 'observability', true),
    E('e-foundry-law', 'foundry', 'law', 'diagnostics', 'observability', true),
    E('e-mgmt-sub', 'mgmt', 'foundry', 'policy: deny public access', 'governance', true),
    E('e-defender-foundry', 'defender', 'foundry', 'AI threat protection', 'security', true),
    E('e-entra-aca', 'entra', 'aca', 'workload identity', 'identity', true),
    E('e-purview-storage', 'purview', 'storage', 'scan and classify', 'governance', true),
  ],
  steps: [
    { n: 1, edge: 'e-users-appgw', text: 'Internet users hit the spoke Application Gateway WAF. Internal users arrive via the hub instead.' },
    { n: 2, edge: 'e-appgw-aca', text: 'Requests reach the app in Container Apps in the agent subnet.' },
    { n: 3, edge: 'e-aca-apim', text: 'Model traffic goes through the APIM AI gateway.' },
    { n: 4, edge: 'e-apim-foundry', text: 'APIM calls Foundry over a private endpoint. Private DNS zones live in the hub and are linked to the spoke.' },
    { n: 5, edge: 'e-aca-search', text: 'The app queries AI Search for grounding data.' },
    { n: 6, edge: 'e-aca-peering', text: 'A user defined route sends 0.0.0.0/0 to the hub through VNet peering.' },
    { n: 7, edge: 'e-peering-fw', text: 'The central Azure Firewall applies platform egress rules and logs to the management subscription.' },
    { n: 8, edge: 'e-onprem-gw', text: 'On-premises sources and users reach private AI endpoints over ExpressRoute or VPN through the hub.' },
  ],
};

// 3. Agent landing zone
const agentLz = {
  id: 'agent-lz',
  cloud: 'azure',
  name: 'Agent Landing Zone',
  tagline: 'Foundry Agent Service with standard setup, MCP tools and agent identity.',
  summary: 'Extends the AI landing zone for agentic workloads. An agent app built with Microsoft Agent Framework runs in Container Apps and calls Foundry Agent Service. Standard agent setup keeps threads, files and vector stores in your own Cosmos DB, Storage and AI Search, with the agent subnet delegated for network injection. Tools are exposed through an APIM MCP gateway. Each agent has its own Entra identity and is evaluated continuously.',
  tags: ['agents', 'rag'],
  docs: sharedDocs.concat([{ label: 'Foundry Agent Service', url: 'https://learn.microsoft.com/azure/ai-foundry/agents/overview' }]),
  regions: AZURE_REGIONS,
  useCases: AZURE_USE_CASES.filter((u) => ['agents', 'convagent', 'copilot', 'content'].includes(u.id)),
  root: G('tenant', 'Microsoft Entra tenant', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users')] }),
      G('mg-platform', 'Management group: Platform (shared)', 'mgmt', {
        groups: [G('plat', 'Hub services', 'subscription', { nodes: [N('firewall'), N('privdns'), N('law')] })],
      }),
      G('mg-lz', 'Management group: Landing Zones', 'mgmt', {
        groups: [
          G('sub-agent', 'Subscription: Agent landing zone', 'subscription', {
            groups: [
              regionWrap('region', 'Region', [
                G('vnet', 'Agent spoke VNet', 'network', {
                  cols: 2,
                  groups: [
                    G('sn-appgw', 'AppGatewaySubnet', 'subnet', { nodes: [N('appgw')] }),
                    G('sn-app', 'app subnet (Container Apps)', 'subnet', { nodes: [N('aca'), N('maf')] }),
                    G('sn-agent', 'agent subnet (delegated Microsoft.App/environments)', 'subnet', { nodes: [N('agentsvc')] }),
                    G('sn-tools', 'tools subnet', 'subnet', { nodes: [N('mcpgw'), N('mcp')] }),
                    G('sn-pe', 'private endpoints subnet', 'subnet', { nodes: [N('pe')] }),
                  ],
                }),
                G('paas', 'Foundry and agent state (public access disabled)', 'group', {
                  cols: 3,
                  nodes: [N('foundry'), N('project'), N('cosmos', { label: 'Cosmos DB (threads)' }), N('storage', { label: 'Storage (files)' }), N('search', { label: 'AI Search (vector stores)' }), N('keyvault'), N('acr'), N('contentsafety'), N('eval')],
                }),
                G('obs', 'Monitoring', 'group', { nodes: [N('appins')] }),
              ]),
            ],
          }),
        ],
      }),
      G('tenant-svc', 'Tenant and governance services', 'group', {
        cols: 3,
        nodes: [N('entra'), N('agentid'), N('mgmt'), N('defender'), N('purview'), N('avm')],
      }),
    ],
  }),
  edges: [
    E('e-users-appgw', 'users', 'appgw', 'HTTPS', 'network'),
    E('e-appgw-aca', 'appgw', 'aca', 'routes to app', 'network'),
    E('e-aca-maf', 'aca', 'maf', 'hosts', 'agents'),
    E('e-maf-agentsvc', 'maf', 'agentsvc', 'create run on thread', 'agents'),
    E('e-agentsvc-foundry', 'agentsvc', 'foundry', 'model inference', 'ai'),
    E('e-agentsvc-search', 'agentsvc', 'search', 'file search / grounding', 'data'),
    E('e-agentsvc-cosmos', 'agentsvc', 'cosmos', 'thread state', 'data'),
    E('e-agentsvc-storage', 'agentsvc', 'storage', 'agent files', 'data'),
    E('e-maf-mcpgw', 'maf', 'mcpgw', 'tool calls', 'agents'),
    E('e-mcpgw-mcp', 'mcpgw', 'mcp', 'authorized MCP request', 'agents'),
    E('e-foundry-safety', 'foundry', 'contentsafety', 'filter prompts and outputs', 'security', true),
    E('e-agentid-agentsvc', 'agentid', 'agentsvc', 'agent identity', 'identity', true),
    E('e-entra-mcpgw', 'entra', 'mcpgw', 'validate OAuth token', 'identity', true),
    E('e-maf-ai', 'maf', 'appins', 'OpenTelemetry traces', 'observability'),
    E('e-eval-agentsvc', 'eval', 'agentsvc', 'evaluate runs', 'ai', true),
    E('e-aca-fw', 'aca', 'firewall', 'egress', 'network', true),
    E('e-defender-foundry', 'defender', 'foundry', 'AI threat protection', 'security', true),
    E('e-acr-aca', 'acr', 'aca', 'image pull', 'agents', true),
  ],
  steps: [
    { n: 1, edge: 'e-users-appgw', text: 'A user message enters through the WAF protected gateway.' },
    { n: 2, edge: 'e-appgw-aca', text: 'The Container Apps front end authenticates the user with Entra and forwards the message.' },
    { n: 3, edge: 'e-aca-maf', text: 'The Microsoft Agent Framework orchestration code runs in the app.' },
    { n: 4, edge: 'e-maf-agentsvc', text: 'The app creates a run on a Foundry Agent Service thread. The agent acts with its own Entra Agent ID.' },
    { n: 5, edge: 'e-agentsvc-foundry', text: 'The agent calls the model deployment. Content filters and Prompt Shields screen input and output.' },
    { n: 6, edge: 'e-agentsvc-search', text: 'File search and grounding query AI Search vector stores owned by the customer.' },
    { n: 7, edge: 'e-maf-mcpgw', text: 'Tool calls go to the APIM MCP gateway which validates the token and applies rate limits.' },
    { n: 8, edge: 'e-mcpgw-mcp', text: 'The gateway forwards approved requests to private MCP servers.' },
    { n: 9, edge: 'e-maf-ai', text: 'Traces for every step land in Application Insights for debugging and evaluation.' },
  ],
};

// 4. AI Gateway landing zone
const gatewayLz = {
  id: 'ai-gateway-lz',
  cloud: 'azure',
  name: 'AI Gateway Landing Zone',
  tagline: 'API Management as the governed front door for all model traffic.',
  summary: 'A dedicated landing zone running API Management as an AI gateway in front of multiple Foundry and Azure OpenAI backends across regions. Policies enforce per-consumer token limits, emit token metrics for chargeback, cache semantically, balance load with circuit breakers and apply content safety. Consumers (apps and agents) authenticate with Entra and never hold model keys. Terraform and Bicep implementations exist in the Azure AI Gateway Landing Zone repos.',
  tags: ['gateway'],
  docs: sharedDocs.concat([
    { label: 'AI gateway capabilities in APIM', url: 'https://learn.microsoft.com/azure/api-management/genai-gateway-capabilities' },
    { label: 'AI Gateway lab samples', url: 'https://github.com/Azure-Samples/AI-Gateway' },
  ]),
  regions: AZURE_REGIONS,
  useCases: [],
  root: G('tenant', 'Microsoft Entra tenant', 'tenant', {
    groups: [
      G('consumers', 'Consumers (apps and agents)', 'external', {
        nodes: [N('users', { id: 'app-a', label: 'App team A' }), N('users', { id: 'app-b', label: 'Agent team B' })],
      }),
      G('mg-lz', 'Management group: Landing Zones', 'mgmt', {
        groups: [
          G('sub-gw', 'Subscription: AI gateway', 'subscription', {
            groups: [
              regionWrap('region-a', 'Primary region', [
                G('vnet', 'Gateway VNet', 'network', {
                  groups: [
                    G('sn-apim', 'apim subnet', 'subnet', { nodes: [N('apim')] }),
                    G('sn-pe', 'private endpoints subnet', 'subnet', { nodes: [N('pe'), N('privdns')] }),
                  ],
                }),
                G('gw-data', 'Gateway data plane', 'group', { nodes: [N('redis'), N('eventhub'), N('keyvault'), N('contentsafety')] }),
                G('be-a', 'Backends (primary)', 'group', {
                  nodes: [N('foundry', { id: 'foundry-a', label: 'Foundry (pay-as-you-go)' }), N('foundry', { id: 'foundry-ptu', label: 'Foundry (provisioned throughput)', cost: 3500 })],
                }),
                G('obs', 'Monitoring', 'group', { nodes: [N('law'), N('appins')] }),
              ]),
              regionWrap('region-b', 'Secondary region', [
                G('be-b', 'Backends (secondary)', 'group', { nodes: [N('foundry', { id: 'foundry-b', label: 'Foundry (failover region)' })] }),
              ]),
            ],
          }),
        ],
      }),
      G('tenant-svc', 'Tenant and governance services', 'group', {
        cols: 3,
        nodes: [N('entra'), N('mgmt'), N('defender'), N('costmgmt'), N('avm')],
      }),
    ],
  }),
  edges: [
    E('e-a-apim', 'app-a', 'apim', 'OAuth token + request', 'network'),
    E('e-b-apim', 'app-b', 'apim', 'OAuth token + request', 'network'),
    E('e-apim-entra', 'apim', 'entra', 'validate-jwt', 'identity', true),
    E('e-apim-redis', 'apim', 'redis', 'semantic cache lookup', 'data'),
    E('e-apim-safety', 'apim', 'contentsafety', 'llm-content-safety', 'security', true),
    E('e-apim-ptu', 'apim', 'foundry-ptu', 'priority backend', 'ai'),
    E('e-apim-fa', 'apim', 'foundry-a', 'spillover on 429', 'ai'),
    E('e-apim-fb', 'apim', 'foundry-b', 'circuit breaker failover', 'ai'),
    E('e-apim-eh', 'apim', 'eventhub', 'token usage events', 'observability'),
    E('e-apim-law', 'apim', 'law', 'gateway logs and metrics', 'observability', true),
    E('e-apim-kv', 'apim', 'keyvault', 'named values', 'security', true),
    E('e-defender-fa', 'defender', 'foundry-a', 'threat protection', 'security', true),
    E('e-cost-eh', 'costmgmt', 'eventhub', 'chargeback by consumer', 'governance', true),
  ],
  steps: [
    { n: 1, edge: 'e-a-apim', text: 'A consumer calls the gateway with an Entra token. No model keys are distributed to teams.' },
    { n: 2, edge: 'e-apim-entra', text: 'The gateway validates the JWT and maps the caller to a product with token quota.' },
    { n: 3, edge: 'e-apim-redis', text: 'A semantic cache lookup returns a stored answer for similar prompts.' },
    { n: 4, edge: 'e-apim-safety', text: 'Content Safety screens the prompt before it reaches a model.' },
    { n: 5, edge: 'e-apim-ptu', text: 'The backend pool prefers provisioned throughput capacity.' },
    { n: 6, edge: 'e-apim-fa', text: 'On HTTP 429 the gateway spills over to pay-as-you-go deployments.' },
    { n: 7, edge: 'e-apim-fb', text: 'If a region is unhealthy, the circuit breaker shifts traffic to the secondary region.' },
    { n: 8, edge: 'e-apim-eh', text: 'Token usage per consumer is emitted to Event Hubs for chargeback and analytics.' },
  ],
};

export const AZURE_ZONES = [standalone, withHub, agentLz, gatewayLz];
