// Shared schema, pillars, layers, review rules and cross-cloud equivalents.
//
// ZONE SCHEMA (plain JSON-like objects, no functions):
// zone = {
//   id, cloud: 'azure'|'aws', name, tagline, summary,
//   tags: string[],            // e.g. 'agents', 'gateway', 'hub'; drives which review checks apply
//   docs: [{label, url}],
//   root: Group,               // nested tree of groups and nodes
//   edges: Edge[],
//   steps: Step[],             // numbered flow, each step references an edge
//   regions?: string[], useCases?: [{id,name,desc}]
// }
// Group = { id, label, kind, sub?, cols?, groups?: Group[], nodes?: Node[] }
//   kind: tenant | mgmt | subscription | account | ou | region | network | subnet | zone | external | group
//   cols: preferred column count when auto laying out children
// Node = { id, label, layer, concept?, desc, why, pillars: Pillar[], iac, doc,
//          cost (rough USD per month at "prod" scale), controls: string[] }
// Edge = { id, from, to, label, layer, dashed? }
// Step = { n, edge, text }

export const PILLARS = {
  reliability: { label: 'Reliability', color: '#2f7fd8' },
  security: { label: 'Security', color: '#d83b3b' },
  cost: { label: 'Cost optimization', color: '#2a9d5c' },
  operations: { label: 'Operational excellence', color: '#8a5cd6' },
  performance: { label: 'Performance efficiency', color: '#e08a1e' },
  responsible: { label: 'Responsible AI', color: '#c2478f' },
};

export const LAYERS = {
  identity: { label: 'Identity and access', color: '#8a5cd6' },
  network: { label: 'Network and edge', color: '#2f7fd8' },
  data: { label: 'Data and storage', color: '#2a9d5c' },
  ai: { label: 'AI models and platform', color: '#e08a1e' },
  agents: { label: 'Agents and compute', color: '#c2478f' },
  security: { label: 'Security and protection', color: '#d83b3b' },
  observability: { label: 'Observability', color: '#0e9aa7' },
  governance: { label: 'Governance and cost', color: '#6b7280' },
};

export const CLOUDS = {
  azure: { label: 'Microsoft Azure', short: 'Azure' },
  aws: { label: 'Amazon Web Services', short: 'AWS' },
};

export const SCALES = {
  dev: { label: 'Dev / PoC', factor: 0.35 },
  prod: { label: 'Production', factor: 1 },
  enterprise: { label: 'Enterprise multi-region', factor: 2.6 },
};

export const DISCLAIMER =
  'Independent research project. Not affiliated with, endorsed by or sponsored by Microsoft or Amazon Web Services. Costs are rough heuristics, not quotes.';

// Review checks. A check passes when at least one visible node in the zone provides `control`.
// `when` (optional): check applies only if the zone has one of these tags.
export const REVIEW_CHECKS = [
  { id: 'sec-private', pillar: 'security', weight: 5, control: 'private-endpoints', title: 'PaaS services reachable only through private endpoints', fix: 'Add private endpoints (PrivateLink) for AI, data and secrets services and disable public access.' },
  { id: 'sec-edge', pillar: 'security', weight: 4, control: 'waf', title: 'Internet-facing entry is protected by a WAF', fix: 'Front public endpoints with Application Gateway WAF or AWS WAF.' },
  { id: 'sec-egress', pillar: 'security', weight: 4, control: 'egress-control', title: 'Egress is inspected and restricted', fix: 'Route outbound traffic through a firewall with FQDN or domain rules.' },
  { id: 'sec-keys', pillar: 'security', weight: 4, control: 'key-management', title: 'Customer-managed keys and secrets are held in a vault', fix: 'Add Key Vault or KMS and Secrets Manager.' },
  { id: 'sec-identity', pillar: 'security', weight: 5, control: 'managed-identity', title: 'Workloads use managed identity, not static keys', fix: 'Use managed identities (Azure) or IAM roles (AWS) for service to service access.' },
  { id: 'sec-sso', pillar: 'security', weight: 3, control: 'sso-mfa', title: 'Central identity with SSO and MFA', fix: 'Add Microsoft Entra ID or IAM Identity Center.' },
  { id: 'sec-threat', pillar: 'security', weight: 4, control: 'threat-protection', title: 'Threat detection covers AI workloads', fix: 'Enable Defender for Cloud AI threat protection or GuardDuty.' },
  { id: 'sec-cspm', pillar: 'security', weight: 3, control: 'cspm', title: 'Continuous posture management', fix: 'Enable Defender CSPM or Security Hub.' },
  { id: 'sec-ddos', pillar: 'security', weight: 2, control: 'ddos', title: 'DDoS protection on public endpoints', fix: 'Add DDoS Protection or AWS Shield Advanced.' },
  { id: 'sec-admin', pillar: 'security', weight: 2, control: 'secure-admin', title: 'Secure administrative access (no public RDP/SSH)', fix: 'Add Azure Bastion or Systems Manager Session Manager.' },
  { id: 'sec-agentid', pillar: 'security', weight: 4, control: 'agent-identity', when: ['agents'], title: 'Agents have their own scoped identity', fix: 'Give each agent a distinct identity (Entra Agent ID, AgentCore Identity) with least privilege tool access.' },
  { id: 'sec-toolgw', pillar: 'security', weight: 3, control: 'tool-gateway', when: ['agents'], title: 'Tool and MCP access is mediated by a gateway', fix: 'Expose tools through APIM or AgentCore Gateway with authN/Z.' },
  { id: 'rel-zone', pillar: 'reliability', weight: 4, control: 'zone-redundancy', title: 'Zone-redundant or multi-AZ services', fix: 'Use zone-redundant SKUs and multi-AZ deployments.' },
  { id: 'rel-backup', pillar: 'reliability', weight: 3, control: 'backup', title: 'Backup and recovery for stateful data', fix: 'Enable backups, soft delete and versioning for data stores.' },
  { id: 'rel-failover', pillar: 'reliability', weight: 3, control: 'model-failover', when: ['gateway'], title: 'Model backends can fail over', fix: 'Configure backend pools with circuit breakers or cross-region inference.' },
  { id: 'ops-logs', pillar: 'operations', weight: 4, control: 'central-logging', title: 'Centralized logs and metrics', fix: 'Send diagnostics to Log Analytics or CloudWatch / a log archive.' },
  { id: 'ops-apm', pillar: 'operations', weight: 3, control: 'tracing', title: 'Application and agent tracing', fix: 'Add Application Insights / OpenTelemetry tracing or AgentCore Observability.' },
  { id: 'ops-iac', pillar: 'operations', weight: 3, control: 'iac', title: 'Deployed from reusable infrastructure as code', fix: 'Use Azure Verified Modules or Landing Zone Accelerator.' },
  { id: 'ops-audit', pillar: 'operations', weight: 3, control: 'audit-logging', title: 'Immutable audit trail of control plane activity', fix: 'Enable Activity Log export or an organization CloudTrail.' },
  { id: 'gov-policy', pillar: 'security', weight: 4, control: 'policy-guardrails', title: 'Preventive policy guardrails at management scope', fix: 'Apply Azure Policy at management groups or SCPs and Control Tower controls.' },
  { id: 'gov-data', pillar: 'responsible', weight: 3, control: 'data-governance', title: 'Data classification and governance', fix: 'Add Microsoft Purview or Amazon Macie / DataZone.' },
  { id: 'rai-safety', pillar: 'responsible', weight: 5, control: 'content-safety', title: 'Content safety filters on prompts and responses', fix: 'Enable Foundry content filters / Prompt Shields or Bedrock Guardrails.' },
  { id: 'rai-eval', pillar: 'responsible', weight: 3, control: 'evaluation', when: ['agents'], title: 'Continuous evaluation of model and agent quality', fix: 'Add Foundry evaluations or Bedrock / AgentCore evaluations.' },
  { id: 'cost-budget', pillar: 'cost', weight: 3, control: 'cost-governance', title: 'Budgets, tagging and cost attribution', fix: 'Add Cost Management budgets or AWS Budgets and Cost Explorer.' },
  { id: 'cost-quota', pillar: 'cost', weight: 4, control: 'token-limits', when: ['gateway'], title: 'Token quotas per consumer', fix: 'Enforce token rate limits and quotas in the gateway.' },
  { id: 'perf-cache', pillar: 'performance', weight: 2, control: 'semantic-cache', when: ['gateway'], title: 'Semantic caching reduces repeat inference', fix: 'Add semantic caching backed by a vector capable cache.' },
  { id: 'perf-retrieval', pillar: 'performance', weight: 3, control: 'retrieval', when: ['rag'], title: 'Managed retrieval layer for grounding', fix: 'Add Azure AI Search or Bedrock Knowledge Bases with OpenSearch.' },
  { id: 'perf-gateway', pillar: 'performance', weight: 3, control: 'ai-gateway', title: 'Shared gateway for model traffic', fix: 'Route model calls through an AI gateway to balance load and apply policy.' },
];

// Cross-cloud equivalents. Every concept has both clouds. Nodes reference these by `concept`.
export const EQUIVALENTS = {
  'org-hierarchy': { label: 'Organization hierarchy', azure: 'Management groups and subscriptions', aws: 'AWS Organizations OUs and accounts', note: 'Azure scopes policy by management group, AWS by OU with SCPs.' },
  'landing-zone-automation': { label: 'Landing zone automation', azure: 'Azure Verified Modules / ALZ accelerator', aws: 'Control Tower with Landing Zone Accelerator', note: 'Both ship opinionated multi-account foundations as code.' },
  'policy': { label: 'Preventive policy', azure: 'Azure Policy', aws: 'SCPs and Control Tower controls', note: 'Azure Policy can audit, deny and remediate. SCPs only set maximum permissions.' },
  'identity': { label: 'Workforce identity', azure: 'Microsoft Entra ID', aws: 'IAM Identity Center', note: 'Identity Center commonly federates to Entra ID.' },
  'managed-identity': { label: 'Workload identity', azure: 'Managed identities', aws: 'IAM roles', note: 'No stored credentials for service access.' },
  'agent-identity': { label: 'Agent identity', azure: 'Microsoft Entra Agent ID', aws: 'AgentCore Identity', note: 'Distinct identity and delegated tokens per agent.' },
  'hub-network': { label: 'Hub connectivity', azure: 'Hub VNet and VNet peering', aws: 'Transit Gateway', note: 'Azure Virtual WAN is the managed alternative.' },
  'hybrid': { label: 'Hybrid link', azure: 'ExpressRoute / VPN Gateway', aws: 'Direct Connect / Site-to-Site VPN', note: '' },
  'vnet': { label: 'Private network', azure: 'Virtual Network', aws: 'Amazon VPC', note: '' },
  'private-endpoint': { label: 'Private service access', azure: 'Private Endpoint', aws: 'AWS PrivateLink interface endpoint', note: '' },
  'private-dns': { label: 'Private name resolution', azure: 'Private DNS zones', aws: 'Route 53 private hosted zones and Resolver', note: '' },
  'firewall': { label: 'Network firewall', azure: 'Azure Firewall', aws: 'AWS Network Firewall', note: 'Both can filter by FQDN.' },
  'waf': { label: 'Web application firewall', azure: 'Application Gateway WAF / Front Door WAF', aws: 'AWS WAF', note: '' },
  'edge': { label: 'Public entry', azure: 'Application Gateway / Front Door', aws: 'CloudFront / Application Load Balancer', note: '' },
  'ddos': { label: 'DDoS protection', azure: 'Azure DDoS Protection', aws: 'AWS Shield Advanced', note: '' },
  'bastion': { label: 'Secure admin access', azure: 'Azure Bastion', aws: 'Systems Manager Session Manager', note: '' },
  'api-gateway': { label: 'API management / AI gateway', azure: 'API Management (AI gateway)', aws: 'API Gateway or LiteLLM / custom gateway on ECS', note: 'AWS has no first-party AI gateway product; patterns use API Gateway, Lambda or an OSS gateway.' },
  'model-platform': { label: 'Foundation model platform', azure: 'Microsoft Foundry (Azure OpenAI and model catalog)', aws: 'Amazon Bedrock', note: '' },
  'agent-service': { label: 'Managed agent runtime', azure: 'Foundry Agent Service', aws: 'Bedrock AgentCore Runtime', note: '' },
  'agent-framework': { label: 'Agent framework', azure: 'Microsoft Agent Framework', aws: 'Strands Agents SDK', note: 'Both are open source SDKs.' },
  'tool-gateway': { label: 'Tool / MCP gateway', azure: 'API Management MCP servers', aws: 'AgentCore Gateway', note: '' },
  'agent-memory': { label: 'Agent memory', azure: 'Foundry thread storage on Cosmos DB', aws: 'AgentCore Memory', note: '' },
  'content-safety': { label: 'Content safety', azure: 'Foundry content filters and Prompt Shields', aws: 'Bedrock Guardrails', note: '' },
  'evaluation': { label: 'Evaluation', azure: 'Foundry evaluations', aws: 'Bedrock evaluations / AgentCore Evaluations', note: '' },
  'ml-platform': { label: 'ML platform', azure: 'Azure Machine Learning', aws: 'Amazon SageMaker AI', note: '' },
  'vector-search': { label: 'Retrieval / vector search', azure: 'Azure AI Search', aws: 'OpenSearch Serverless / Bedrock Knowledge Bases', note: '' },
  'nosql': { label: 'NoSQL store', azure: 'Azure Cosmos DB', aws: 'Amazon DynamoDB', note: '' },
  'object-storage': { label: 'Object storage', azure: 'Azure Blob Storage', aws: 'Amazon S3', note: '' },
  'cache': { label: 'In-memory cache', azure: 'Azure Managed Redis', aws: 'ElastiCache / MemoryDB', note: '' },
  'secrets': { label: 'Secrets and keys', azure: 'Azure Key Vault', aws: 'KMS and Secrets Manager', note: '' },
  'registry': { label: 'Container registry', azure: 'Azure Container Registry', aws: 'Amazon ECR', note: '' },
  'app-config': { label: 'App configuration', azure: 'Azure App Configuration', aws: 'AppConfig / SSM Parameter Store', note: '' },
  'container-platform': { label: 'Serverless containers', azure: 'Azure Container Apps', aws: 'ECS on Fargate', note: '' },
  'functions': { label: 'Functions', azure: 'Azure Functions', aws: 'AWS Lambda', note: '' },
  'threat-protection': { label: 'Threat detection', azure: 'Defender for Cloud (AI threat protection)', aws: 'Amazon GuardDuty', note: '' },
  'cspm': { label: 'Posture management', azure: 'Defender CSPM', aws: 'AWS Security Hub CSPM', note: '' },
  'data-governance': { label: 'Data governance', azure: 'Microsoft Purview', aws: 'Amazon Macie and DataZone', note: '' },
  'logging': { label: 'Central logging', azure: 'Log Analytics workspace', aws: 'CloudWatch Logs and log archive account', note: '' },
  'tracing': { label: 'Tracing and APM', azure: 'Application Insights', aws: 'CloudWatch Application Signals / X-Ray', note: '' },
  'audit': { label: 'Control plane audit', azure: 'Activity Log export', aws: 'AWS CloudTrail (organization trail)', note: '' },
  'config-compliance': { label: 'Configuration compliance', azure: 'Azure Policy compliance', aws: 'AWS Config', note: '' },
  'cost': { label: 'Cost governance', azure: 'Cost Management budgets', aws: 'AWS Budgets and Cost Explorer', note: '' },
  'event-stream': { label: 'Event streaming', azure: 'Event Hubs', aws: 'Kinesis Data Firehose / Streams', note: '' },
  'document-ai': { label: 'Document extraction', azure: 'Azure Document Intelligence', aws: 'Amazon Textract', note: '' },
  'users': { label: 'Clients', azure: 'Users and apps', aws: 'Users and apps', note: '' },
};

// Helper used by the cloud data files. Builds a node from a catalog template.
export function useNode(catalog, key, over = {}) {
  const t = catalog[key];
  if (!t) throw new Error(`Unknown catalog entry: ${key}`);
  return { ...t, id: key, ...over };
}
