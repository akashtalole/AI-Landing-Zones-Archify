// AWS AI landing zone catalog. Based on the AWS Prescriptive Guidance landing zone strategy,
// AWS Control Tower, Landing Zone Accelerator on AWS, Amazon Bedrock and Bedrock AgentCore.
import { useNode } from './common.js';

const S = (id, label, layer, concept, cost, controls, pillars, iac, doc, desc, why) => [
  id,
  { label, layer, concept, cost, controls, pillars, iac, doc, desc, why },
];

const LZA = 'Landing Zone Accelerator on AWS (CDK)';
const CT = 'AWS Control Tower + Account Factory for Terraform (AFT)';
const TF = 'terraform-aws-modules / CDK L2 constructs';

export const AWS_CATALOG = Object.fromEntries([
  S('users', 'Users and client apps', 'network', 'users', 0, [], ['security'], '-', 'https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html', 'Employees, customers or upstream applications calling the AI workload.', 'Defines the trust boundary: everything from here is untrusted until authenticated.'),
  S('onprem', 'On-premises / other clouds', 'network', 'hybrid', 0, [], ['reliability'], '-', 'https://docs.aws.amazon.com/directconnect/latest/UserGuide/Welcome.html', 'Corporate network reaching private AI endpoints through Direct Connect or VPN into the Transit Gateway.', 'Keeps internal AI traffic off the internet.'),
  S('orgs', 'AWS Organizations + SCPs', 'governance', 'policy', 0, ['policy-guardrails'], ['security', 'operations'], LZA + ' / ' + CT, 'https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html', 'Organization root with OUs (Security, Infrastructure, Workloads, Sandbox) and service control policies such as deny non-approved Regions, deny disabling CloudTrail, restrict Bedrock model access.', 'SCPs set the maximum permissions for every AI account, even for admins.'),
  S('controltower', 'AWS Control Tower', 'governance', 'landing-zone-automation', 0, ['policy-guardrails', 'iac'], ['operations', 'security'], CT, 'https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html', 'Managed landing zone: creates Log Archive and Audit accounts, applies preventive, detective and proactive controls, and vends accounts with Account Factory.', 'Fastest path to a well-governed multi-account baseline. AI accounts inherit it.'),
  S('lza', 'Landing Zone Accelerator on AWS', 'governance', 'landing-zone-automation', 0, ['iac'], ['operations'], LZA, 'https://aws.amazon.com/solutions/implementations/landing-zone-accelerator-on-aws/', 'Open source solution deploying a customizable, compliance-aligned foundation as YAML configuration on top of Control Tower (network, security services, SCPs, Bedrock related guardrails).', 'Config-as-code for multi-account networking and security at scale.'),
  S('idc', 'IAM Identity Center', 'identity', 'identity', 0, ['sso-mfa'], ['security'], 'aws_ssoadmin_* (Terraform) / LZA identityCenter', 'https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html', 'Workforce SSO with permission sets across accounts, federated to Entra ID or another IdP, MFA enforced.', 'No long-lived IAM users. Short-lived role credentials for people.'),
  S('iamroles', 'IAM roles and permission boundaries', 'identity', 'managed-identity', 0, ['managed-identity'], ['security'], TF, 'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html', 'Task and execution roles per service with least privilege bedrock:InvokeModel scoped to approved model ARNs and permission boundaries.', 'Replaces static keys for service to service access.'),
  S('cognito', 'Amazon Cognito / OIDC IdP', 'identity', 'identity', 50, ['sso-mfa'], ['security'], TF, 'https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html', 'Customer or employee sign in for the AI app, issuing JWTs consumed by API Gateway and AgentCore.', 'Application-level identity separate from workforce identity.'),
  S('budgets', 'AWS Budgets and Cost Explorer', 'governance', 'cost', 0, ['cost-governance'], ['cost'], 'aws_budgets_budget / LZA budgets', 'https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html', 'Per-account budgets, cost allocation tags and Bedrock application inference profiles for attribution.', 'Token spend is variable. Budgets alert before it becomes an incident.'),
  S('cloudtrail', 'CloudTrail (organization trail)', 'observability', 'audit', 20, ['audit-logging'], ['security', 'operations'], LZA + ' / Control Tower managed', 'https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html', 'Organization trail with management and Bedrock data events delivered to the Log Archive bucket.', 'Immutable record of who invoked which model and changed what.'),
  S('config', 'AWS Config', 'governance', 'config-compliance', 60, ['audit-logging'], ['operations', 'security'], LZA + ' / Control Tower detective controls', 'https://docs.aws.amazon.com/config/latest/developerguide/WhatIsConfig.html', 'Records resource configuration and evaluates conformance packs in every account, aggregated in Audit.', 'Detects drift such as public buckets or unencrypted OpenSearch collections.'),
  S('guardduty', 'Amazon GuardDuty', 'security', 'threat-protection', 150, ['threat-protection'], ['security'], LZA + ' (delegated admin)', 'https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html', 'Threat detection over CloudTrail, VPC flow, DNS, S3 and runtime. Delegated administrator in the Audit account.', 'Spots anomalous credential use and exfiltration paths around AI workloads.'),
  S('securityhub', 'AWS Security Hub', 'security', 'cspm', 100, ['cspm'], ['security'], LZA + ' (delegated admin)', 'https://docs.aws.amazon.com/securityhub/latest/userguide/what-is-securityhub.html', 'Aggregates findings and runs CSPM standards (AWS FSBP, CIS) across accounts.', 'Single posture view for all AI accounts.'),
  S('macie', 'Amazon Macie', 'governance', 'data-governance', 150, ['data-governance'], ['responsible', 'security'], LZA, 'https://docs.aws.amazon.com/macie/latest/user/what-is-macie.html', 'Discovers and classifies sensitive data in S3 buckets that feed knowledge bases and training.', 'Stops PII from being indexed or sent to models unnoticed.'),
  S('logarchive', 'Log Archive S3 buckets', 'observability', 'logging', 80, ['central-logging', 'backup'], ['security', 'operations'], 'Control Tower managed', 'https://docs.aws.amazon.com/controltower/latest/userguide/accounts.html', 'Write-once bucket in the Log Archive account holding CloudTrail, Config and VPC flow logs with Object Lock.', 'Tamper resistant evidence store separate from workload admins.'),
  S('cloudwatch', 'CloudWatch Logs and metrics', 'observability', 'logging', 250, ['central-logging'], ['operations'], TF, 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html', 'Bedrock model invocation logging, application logs, metrics and alarms, with cross-account observability.', 'Operational view and alerting for token usage, latency and errors.'),
  S('appsignals', 'CloudWatch Application Signals / X-Ray', 'observability', 'tracing', 80, ['tracing'], ['operations', 'performance'], 'ADOT / OpenTelemetry', 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch-Application-Monitoring-Sections.html', 'Distributed tracing with OpenTelemetry for app and agent calls.', 'Needed to follow multi-step agent behavior.'),
  S('tgw', 'Transit Gateway', 'network', 'hub-network', 150, [], ['reliability'], LZA + ' network config / terraform-aws-modules/transit-gateway', 'https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html', 'Regional hub in the Network account connecting workload VPCs, inspection VPC and on-premises. Route tables segment prod, non-prod and shared.', 'Equivalent of the Azure hub. Centralizes inspection and hybrid.'),
  S('netfw', 'AWS Network Firewall', 'network', 'firewall', 650, ['egress-control'], ['security'], LZA + ' inspection VPC', 'https://docs.aws.amazon.com/network-firewall/latest/developerguide/what-is-aws-network-firewall.html', 'Stateful domain-list filtering and IPS in a centralized inspection VPC for egress from AI workloads.', 'Blocks agents and apps from reaching arbitrary domains.'),
  S('r53', 'Route 53 private zones and Resolver', 'network', 'private-dns', 20, [], ['reliability', 'security'], 'aws_route53_zone / Resolver rules', 'https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/hosted-zones-private.html', 'Private hosted zones shared across VPCs and Resolver endpoints for hybrid DNS so interface endpoints resolve privately.', 'Private DNS must resolve bedrock-runtime and other service names to endpoint ENIs.'),
  S('vpce', 'VPC interface endpoints (PrivateLink)', 'network', 'private-endpoint', 200, ['private-endpoints'], ['security'], 'aws_vpc_endpoint (bedrock, bedrock-runtime, bedrock-agent-runtime, secretsmanager, ecr, logs, s3 gateway)', 'https://docs.aws.amazon.com/bedrock/latest/userguide/vpc-interface-endpoints.html', 'Interface endpoints with endpoint policies for Bedrock runtime and agent runtime, Secrets Manager, ECR and CloudWatch, plus an S3 gateway endpoint.', 'Model traffic never traverses the internet. Endpoint policies restrict which models and accounts are reachable.'),
  S('ssm', 'Systems Manager Session Manager', 'network', 'bastion', 0, ['secure-admin'], ['security', 'operations'], TF, 'https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html', 'Shell access to private instances without inbound ports or bastion hosts, logged to S3 and CloudWatch.', 'Removes SSH from the attack surface.'),
  S('waf', 'AWS WAF', 'network', 'waf', 60, ['waf'], ['security'], 'aws_wafv2_web_acl / Firewall Manager', 'https://docs.aws.amazon.com/waf/latest/developerguide/waf-chapter.html', 'Managed rule groups, bot control and rate limiting attached to CloudFront or the load balancer.', 'Hardened public entry for chat and API surfaces.'),
  S('shield', 'AWS Shield Advanced', 'network', 'ddos', 3000, ['ddos'], ['security', 'reliability'], 'aws_shield_protection', 'https://docs.aws.amazon.com/waf/latest/developerguide/shield-chapter.html', 'Enhanced DDoS protection with response team support on CloudFront and load balancers.', 'Protects availability of the public AI front end.'),
  S('cloudfront', 'Amazon CloudFront', 'network', 'edge', 100, [], ['performance', 'security'], 'aws_cloudfront_distribution', 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html', 'Global edge with TLS, VPC origins to a private ALB and WAF integration.', 'Single public front door with private origins.'),
  S('alb', 'Application Load Balancer', 'network', 'edge', 40, ['zone-redundancy'], ['reliability'], 'aws_lb', 'https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html', 'Multi-AZ ALB in public or private subnets routing to Fargate tasks.', 'Distributes traffic across Availability Zones.'),
  S('apigw', 'Amazon API Gateway', 'network', 'api-gateway', 100, ['tool-gateway'], ['security', 'cost'], 'aws_apigatewayv2_api / SAM', 'https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html', 'REST or HTTP API with JWT authorizers, usage plans and throttling in front of the AI backend.', 'Authentication, throttling and quotas at the edge of the workload.'),
  S('aigw', 'AI gateway service (LiteLLM / custom)', 'network', 'api-gateway', 400, ['ai-gateway', 'token-limits', 'model-failover'], ['cost', 'reliability', 'performance'], 'AWS sample: Guidance for Multi-Provider Generative AI Gateway on AWS (Terraform / CDK)', 'https://aws.amazon.com/solutions/guidance/multi-provider-generative-ai-gateway-on-aws/', 'Containerized gateway on ECS Fargate exposing an OpenAI compatible API, routing to Bedrock and other providers with per-key budgets, rate limits, fallbacks and caching.', 'AWS has no first-party AI gateway, so this pattern centralizes quotas, routing and logging.'),
  S('bedrock', 'Amazon Bedrock', 'ai', 'model-platform', 1500, ['managed-identity'], ['performance', 'security'], 'aws_bedrock_* (Terraform) / CDK generative-ai-cdk-constructs', 'https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html', 'Managed foundation models (Anthropic, Amazon Nova, Meta, Mistral and others) via Converse and InvokeModel with IAM auth and no data used for training.', 'The model plane. Model access is restricted by IAM and SCP.'),
  S('xregion', 'Cross-Region inference profiles', 'ai', 'model-platform', 0, ['model-failover'], ['reliability', 'performance'], 'aws_bedrock_inference_profile', 'https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles.html', 'System and application inference profiles that route requests across Regions for throughput and enable per-application cost tags.', 'Absorbs throttling and regional capacity limits.'),
  S('guardrails', 'Bedrock Guardrails', 'security', 'content-safety', 120, ['content-safety'], ['responsible', 'security'], 'aws_bedrock_guardrail', 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html', 'Configurable filters for harmful content, prompt attacks, denied topics, PII redaction and contextual grounding checks. Usable with any model through ApplyGuardrail.', 'Consistent safety policy on inputs and outputs.'),
  S('kb', 'Bedrock Knowledge Bases', 'data', 'vector-search', 50, ['retrieval'], ['performance'], 'aws_bedrockagent_knowledge_base', 'https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html', 'Managed RAG: ingests from S3, chunks, embeds and retrieves from a vector store.', 'Grounds answers in enterprise content with citations.'),
  S('oss', 'OpenSearch Serverless (vector)', 'data', 'vector-search', 700, ['retrieval', 'zone-redundancy', 'private-endpoints'], ['performance', 'reliability'], 'aws_opensearchserverless_collection', 'https://docs.aws.amazon.com/opensearch-service/latest/developerguide/serverless-vector-search.html', 'Vector collection with network policy limited to a VPC endpoint, encryption policy using KMS and data access policy.', 'Scalable vector store backing the knowledge base.'),
  S('s3', 'Amazon S3', 'data', 'object-storage', 40, ['backup', 'zone-redundancy'], ['reliability', 'security'], 'aws_s3_bucket (versioning, SSE-KMS, block public access)', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html', 'Document source for ingestion, artifacts and model data with SSE-KMS, versioning and bucket policies.', 'Durable source of truth for RAG content.'),
  S('ddb', 'Amazon DynamoDB', 'data', 'nosql', 100, ['backup', 'zone-redundancy'], ['reliability'], 'aws_dynamodb_table (PITR)', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html', 'Conversation history, session state and gateway quota counters with point-in-time recovery.', 'Single digit millisecond state across AZs.'),
  S('kms', 'AWS KMS', 'security', 'secrets', 10, ['key-management'], ['security'], 'aws_kms_key (customer managed)', 'https://docs.aws.amazon.com/kms/latest/developerguide/overview.html', 'Customer managed keys encrypting S3, OpenSearch, DynamoDB, Bedrock custom resources and logs.', 'Key policy gives you control and revocation.'),
  S('secrets', 'AWS Secrets Manager', 'security', 'secrets', 5, ['key-management'], ['security'], 'aws_secretsmanager_secret', 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html', 'Third party tool and provider credentials with rotation, retrieved over PrivateLink.', 'Keeps credentials out of code and images.'),
  S('ecr', 'Amazon ECR', 'agents', 'registry', 10, [], ['security', 'operations'], 'aws_ecr_repository (scan on push)', 'https://docs.aws.amazon.com/AmazonECR/latest/userguide/what-is-ecr.html', 'Private registry for app and agent images with image scanning.', 'Supply chain control for agent containers.'),
  S('appconfig', 'AWS AppConfig', 'governance', 'app-config', 5, [], ['operations'], 'aws_appconfig_*', 'https://docs.aws.amazon.com/appconfig/latest/userguide/what-is-appconfig.html', 'Feature flags and prompt or model settings with validated, gradual rollout.', 'Change model or prompt configuration safely without redeploy.'),
  S('fargate', 'ECS on Fargate', 'agents', 'container-platform', 350, ['managed-identity', 'zone-redundancy'], ['reliability', 'operations'], 'aws_ecs_service / CDK ecs-patterns', 'https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html', 'Serverless containers in private subnets across AZs running the chat or orchestration service.', 'No instances to manage with task roles for identity.'),
  S('lambda', 'AWS Lambda (tools)', 'agents', 'functions', 30, ['managed-identity'], ['cost', 'operations'], 'aws_lambda_function / SAM', 'https://docs.aws.amazon.com/lambda/latest/dg/welcome.html', 'Functions implementing tools and actions that agents call, each with its own role.', 'Small isolated tools with minimal permissions.'),
  S('sagemaker', 'Amazon SageMaker AI', 'ai', 'ml-platform', 800, ['private-endpoints'], ['performance', 'cost'], 'aws_sagemaker_* / SageMaker Unified Studio', 'https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html', 'Fine tuning, custom model hosting and MLOps in VPC-only mode with network isolation.', 'For models not available in Bedrock or needing custom training.'),
  S('elasticache', 'ElastiCache for Valkey (semantic cache)', 'data', 'cache', 300, ['semantic-cache'], ['performance', 'cost'], 'aws_elasticache_replication_group', 'https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/vector-search.html', 'Vector capable cache for semantic response caching in the gateway.', 'Reduces repeated inference cost and latency.'),
  S('firehose', 'Kinesis Data Firehose', 'observability', 'event-stream', 60, [], ['operations', 'cost'], 'aws_kinesis_firehose_delivery_stream', 'https://docs.aws.amazon.com/firehose/latest/dev/what-is-this-service.html', 'Streams request and token usage records to S3 for analytics and chargeback.', 'Decouples usage metering from request latency.'),
  S('acruntime', 'AgentCore Runtime', 'agents', 'agent-service', 300, ['managed-identity'], ['operations', 'security', 'performance'], 'aws_bedrockagentcore_agent_runtime / AgentCore CLI / CDK', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html', 'Serverless, session-isolated hosting for agents and tools (any framework, model, protocol) with microVM isolation, long-running sessions and VPC support.', 'Secure per-session isolation without managing infrastructure.'),
  S('acgateway', 'AgentCore Gateway', 'network', 'tool-gateway', 100, ['tool-gateway'], ['security', 'operations'], 'aws_bedrockagentcore_gateway', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html', 'Converts APIs, Lambda functions and OpenAPI specs into MCP tools with inbound and outbound auth and semantic tool search.', 'Governed single endpoint for agent tool access.'),
  S('acmemory', 'AgentCore Memory', 'data', 'agent-memory', 80, [], ['performance', 'operations'], 'aws_bedrockagentcore_memory', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/memory.html', 'Short-term and long-term memory with extraction strategies, encrypted with KMS.', 'Managed agent state, no custom store to run.'),
  S('acidentity', 'AgentCore Identity', 'identity', 'agent-identity', 20, ['agent-identity'], ['security'], 'aws_bedrockagentcore_workload_identity', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/identity.html', 'Workload identities for agents, inbound auth with your IdP (Cognito, Entra) and a token vault for outbound OAuth to third party tools.', 'Each agent acts with scoped, auditable delegated access.'),
  S('acobs', 'AgentCore Observability', 'observability', 'tracing', 60, ['tracing'], ['operations'], 'ADOT + CloudWatch GenAI observability', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/observability.html', 'OpenTelemetry traces, metrics and session dashboards for agents in CloudWatch.', 'Debug agent reasoning and tool calls end to end.'),
  S('aceval', 'AgentCore Evaluations / Bedrock Evaluations', 'ai', 'evaluation', 50, ['evaluation'], ['responsible', 'operations'], 'AgentCore evaluators / Bedrock evaluation jobs', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html', 'Built-in and custom evaluators for correctness, tool selection and safety on sampled sessions.', 'Regression gate for prompts, models and agents.'),
  S('strands', 'Agent code (Strands Agents SDK)', 'agents', 'agent-framework', 0, ['managed-identity'], ['operations'], 'strands-agents (Python) deployed with AgentCore CLI', 'https://strandsagents.com/latest/', 'Open source agent SDK defining the model loop, tools and MCP clients packaged as a container for AgentCore Runtime.', 'Model driven framework with first class tracing and Bedrock integration.'),
  S('tools', 'Third-party and internal tools', 'agents', null, 0, [], ['security'], '-', 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway-targets.html', 'SaaS APIs, internal REST services and MCP servers reached as gateway targets.', 'Each external tool is a distinct blast radius.'),
].map(([id, t]) => [id, { id, ...t }]));

const N = (key, over) => useNode(AWS_CATALOG, key, over);
const E = (id, from, to, label, layer, dashed = false) => ({ id, from, to, label, layer, dashed });
const G = (id, label, kind, o = {}) => ({ id, label, kind, ...o });

export const AWS_REGIONS_NOTE = 'Bedrock model availability varies by Region. Use cross-Region inference profiles where a model is not in your home Region.';

const sharedDocs = [
  { label: 'AWS Prescriptive Guidance: landing zone', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/strategy-migration/aws-landing-zone.html' },
  { label: 'AWS Control Tower', url: 'https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html' },
  { label: 'Landing Zone Accelerator on AWS', url: 'https://aws.amazon.com/solutions/implementations/landing-zone-accelerator-on-aws/' },
  { label: 'AWS multi-account strategy', url: 'https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html' },
  { label: 'Generative AI Lens (Well-Architected)', url: 'https://docs.aws.amazon.com/wellarchitected/latest/generative-ai-lens/generative-ai-lens.html' },
];

// 1. Control Tower multi-account AI landing zone
const controlTower = {
  id: 'aws-control-tower-lz',
  cloud: 'aws',
  name: 'Multi-account landing zone for AI',
  tagline: 'Control Tower foundation with Security, Infrastructure, Workloads and Sandbox OUs.',
  summary: 'The AWS landing zone is a multi-account environment: a management account runs Organizations, Control Tower, IAM Identity Center and billing. A Security OU holds the Log Archive and Audit accounts. An Infrastructure OU owns shared networking (Transit Gateway, inspection VPC, DNS). AI workloads live in dedicated accounts under Workloads, and a Sandbox OU gives builders a budget-capped place to experiment with Bedrock. Landing Zone Accelerator customizes the baseline as code.',
  tags: ['hub'],
  docs: sharedDocs,
  root: G('org', 'AWS Organization (root)', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users'), N('onprem')] }),
      G('mgmt-acct', 'Management account', 'account', {
        cols: 3,
        nodes: [N('orgs'), N('controltower'), N('idc'), N('lza'), N('budgets')],
      }),
      G('ou-sec', 'OU: Security', 'ou', {
        groups: [
          G('acct-log', 'Log Archive account', 'account', { nodes: [N('logarchive'), N('cloudtrail')] }),
          G('acct-audit', 'Audit / Security Tooling account', 'account', { cols: 2, nodes: [N('securityhub'), N('guardduty'), N('config'), N('macie')] }),
        ],
      }),
      G('ou-infra', 'OU: Infrastructure', 'ou', {
        groups: [
          G('acct-net', 'Network account', 'account', {
            groups: [G('region-net', 'Region', 'region', { groups: [G('vpc-insp', 'Inspection VPC', 'network', { nodes: [N('tgw'), N('netfw'), N('r53')] })] })],
          }),
          G('acct-shared', 'Shared services account', 'account', { nodes: [N('ecr'), N('appconfig')] }),
        ],
      }),
      G('ou-work', 'OU: Workloads', 'ou', {
        groups: [
          G('acct-ai-prod', 'AI workload account (prod)', 'account', {
            groups: [G('region-prod', 'Region', 'region', { groups: [G('vpc-prod', 'Workload VPC', 'network', { nodes: [N('vpce'), N('fargate')] })], nodes: [N('bedrock'), N('guardrails'), N('kms'), N('cloudwatch')] })],
          }),
          G('acct-ai-dev', 'AI workload account (non-prod)', 'account', { nodes: [N('bedrock', { id: 'bedrock-np', label: 'Bedrock (non-prod)', cost: 300 })] }),
        ],
      }),
      G('ou-sbx', 'OU: Sandbox', 'ou', {
        groups: [G('acct-sbx', 'Builder sandbox accounts', 'account', { nodes: [N('bedrock', { id: 'bedrock-sbx', label: 'Bedrock (budget capped)', cost: 100 }), N('sagemaker')] })],
      }),
    ],
  }),
  edges: [
    E('e-orgs-ct', 'orgs', 'controltower', 'organizes OUs', 'governance'),
    E('e-ct-log', 'controltower', 'logarchive', 'creates and governs', 'governance'),
    E('e-idc-fargate', 'idc', 'fargate', 'SSO permission sets', 'identity', true),
    E('e-lza-ct', 'lza', 'controltower', 'extends baseline', 'governance'),
    E('e-orgs-bedrock', 'orgs', 'bedrock', 'SCP: approved models and Regions', 'governance', true),
    E('e-trail-log', 'cloudtrail', 'logarchive', 'org trail delivery', 'observability'),
    E('e-gd-hub', 'guardduty', 'securityhub', 'findings', 'security'),
    E('e-config-hub', 'config', 'securityhub', 'compliance findings', 'security'),
    E('e-macie-hub', 'macie', 'securityhub', 'sensitive data findings', 'security', true),
    E('e-vpce-tgw', 'vpce', 'tgw', 'attach VPC', 'network'),
    E('e-tgw-netfw', 'tgw', 'netfw', 'inspect egress', 'network'),
    E('e-onprem-tgw', 'onprem', 'tgw', 'Direct Connect / VPN', 'network'),
    E('e-fargate-vpce', 'fargate', 'vpce', 'bedrock-runtime', 'network'),
    E('e-vpce-bedrock', 'vpce', 'bedrock', 'PrivateLink', 'ai'),
    E('e-bedrock-guard', 'bedrock', 'guardrails', 'apply guardrail', 'security'),
    E('e-budgets-sbx', 'budgets', 'bedrock-sbx', 'cap spend', 'governance', true),
  ],
  steps: [
    { n: 1, edge: 'e-orgs-ct', text: 'The management account organizes OUs and Control Tower applies preventive, detective and proactive controls.' },
    { n: 2, edge: 'e-ct-log', text: 'Control Tower vends the Log Archive and Audit accounts into the Security OU.' },
    { n: 3, edge: 'e-lza-ct', text: 'Landing Zone Accelerator layers custom network, SCP and security service configuration as code.' },
    { n: 4, edge: 'e-orgs-bedrock', text: 'SCPs limit which Regions and Bedrock models workload accounts may use.' },
    { n: 5, edge: 'e-vpce-tgw', text: 'The AI workload VPC attaches to the Transit Gateway in the Network account.' },
    { n: 6, edge: 'e-tgw-netfw', text: 'Egress is inspected by AWS Network Firewall in the inspection VPC.' },
    { n: 7, edge: 'e-fargate-vpce', text: 'The workload calls Bedrock through a PrivateLink interface endpoint.' },
    { n: 8, edge: 'e-trail-log', text: 'The organization trail records API activity, including Bedrock invocations, in the Log Archive account.' },
    { n: 9, edge: 'e-gd-hub', text: 'GuardDuty, Config and Macie findings aggregate in Security Hub in the Audit account.' },
  ],
};

// 2. GenAI / Bedrock workload account
const genai = {
  id: 'aws-genai-workload',
  cloud: 'aws',
  name: 'GenAI workload account (Bedrock)',
  tagline: 'Private Bedrock RAG application in a dedicated workload account.',
  summary: 'A workload account under the Workloads OU hosts a RAG chat application. CloudFront and WAF form the public edge with a VPC origin to a private ALB. The app runs on Fargate in private subnets and reaches Bedrock, Secrets Manager and ECR through PrivateLink endpoints. Bedrock Knowledge Bases index S3 content into OpenSearch Serverless, Guardrails filter content, and KMS encrypts the data layer. Organization services supply logging, posture and threat detection.',
  tags: ['rag'],
  docs: sharedDocs,
  root: G('org', 'AWS Organization', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users')] }),
      G('org-svc', 'Organization and security accounts', 'group', {
        cols: 3,
        nodes: [N('orgs'), N('idc'), N('cloudtrail'), N('config'), N('guardduty'), N('securityhub'), N('macie'), N('budgets'), N('lza')],
      }),
      G('acct-net', 'Network account (shared)', 'account', { nodes: [N('tgw'), N('netfw')] }),
      G('acct-ai', 'Account: GenAI workload (Workloads OU)', 'account', {
        groups: [
          G('edge', 'Edge', 'group', { nodes: [N('cloudfront'), N('waf'), N('shield'), N('cognito')] }),
          G('region', 'Region', 'region', {
            groups: [
              G('vpc', 'Workload VPC', 'network', {
                cols: 2,
                groups: [
                  G('sn-pub', 'private subnets (ALB, VPC origin)', 'subnet', { nodes: [N('alb')] }),
                  G('sn-app', 'private app subnets (3 AZs)', 'subnet', { nodes: [N('fargate'), N('lambda')] }),
                  G('sn-ep', 'endpoint subnets', 'subnet', { nodes: [N('vpce'), N('r53'), N('ssm')] }),
                ],
              }),
              G('ai', 'Bedrock and data layer', 'group', {
                cols: 3,
                nodes: [N('bedrock'), N('guardrails'), N('kb'), N('oss'), N('s3'), N('ddb'), N('kms'), N('secrets'), N('ecr'), N('appconfig'), N('sagemaker')],
              }),
              G('obs', 'Observability', 'group', { nodes: [N('cloudwatch'), N('appsignals')] }),
            ],
          }),
        ],
      }),
    ],
  }),
  edges: [
    E('e-users-cf', 'users', 'cloudfront', 'HTTPS', 'network'),
    E('e-cf-alb', 'cloudfront', 'alb', 'VPC origin', 'network'),
    E('e-alb-fargate', 'alb', 'fargate', 'forward', 'network'),
    E('e-fargate-vpce', 'fargate', 'vpce', 'bedrock-runtime', 'network'),
    E('e-vpce-bedrock', 'vpce', 'bedrock', 'InvokeModel / Converse', 'ai'),
    E('e-fargate-kb', 'fargate', 'kb', 'Retrieve', 'data'),
    E('e-kb-oss', 'kb', 'oss', 'vector query', 'data'),
    E('e-kb-s3', 'kb', 's3', 'ingest documents', 'data'),
    E('e-fargate-ddb', 'fargate', 'ddb', 'session history', 'data'),
    E('e-fargate-lambda', 'fargate', 'lambda', 'tool invoke', 'agents', true),
    E('e-bedrock-guard', 'bedrock', 'guardrails', 'apply guardrail', 'security', true),
    E('e-fargate-secrets', 'fargate', 'secrets', 'credentials', 'security', true),
    E('e-kms-s3', 'kms', 's3', 'SSE-KMS', 'security', true),
    E('e-fargate-tgw', 'fargate', 'tgw', 'egress route', 'network', true),
    E('e-tgw-netfw', 'tgw', 'netfw', 'inspect', 'network', true),
    E('e-fargate-cw', 'fargate', 'cloudwatch', 'logs and traces', 'observability'),
    E('e-waf-cf', 'waf', 'cloudfront', 'web ACL', 'security', true),
    E('e-cognito-alb', 'cognito', 'alb', 'JWT sign in', 'identity', true),
    E('e-macie-s3', 'macie', 's3', 'classify objects', 'governance', true),
    E('e-orgs-bedrock', 'orgs', 'bedrock', 'SCP model allow list', 'governance', true),
  ],
  steps: [
    { n: 1, edge: 'e-users-cf', text: 'A user reaches CloudFront. AWS WAF and Shield protect the edge and Cognito issues the sign in token.' },
    { n: 2, edge: 'e-cf-alb', text: 'CloudFront forwards to a private ALB through a VPC origin, so no public load balancer is exposed.' },
    { n: 3, edge: 'e-alb-fargate', text: 'The ALB routes to the chat service on Fargate across three AZs.' },
    { n: 4, edge: 'e-fargate-kb', text: 'The service retrieves grounding context from Bedrock Knowledge Bases.' },
    { n: 5, edge: 'e-kb-oss', text: 'The knowledge base queries the OpenSearch Serverless vector collection reachable only through its VPC endpoint.' },
    { n: 6, edge: 'e-fargate-vpce', text: 'The service calls Bedrock runtime through the PrivateLink endpoint, restricted by an endpoint policy.' },
    { n: 7, edge: 'e-vpce-bedrock', text: 'Bedrock generates the answer. Guardrails filter the prompt and the response.' },
    { n: 8, edge: 'e-fargate-ddb', text: 'Session history is stored in DynamoDB, encrypted with KMS.' },
    { n: 9, edge: 'e-fargate-cw', text: 'Logs, metrics, traces and model invocation logs are sent to CloudWatch.' },
  ],
};

// 3. Agentic / AgentCore landing zone
const agentic = {
  id: 'aws-agentic-lz',
  cloud: 'aws',
  name: 'Agentic AI landing zone (AgentCore)',
  tagline: 'Bedrock AgentCore Runtime, Gateway, Memory and Identity in a governed account.',
  summary: 'An agent workload account built on Amazon Bedrock AgentCore. Agent code written with Strands Agents (or any framework) runs on AgentCore Runtime with per-session isolation. AgentCore Gateway turns APIs and Lambda functions into governed MCP tools. AgentCore Identity brokers inbound authentication from your IdP and outbound OAuth to third party tools. AgentCore Memory stores state, and Observability and Evaluations feed CloudWatch. Bedrock models sit behind Guardrails and PrivateLink.',
  tags: ['agents', 'rag'],
  docs: sharedDocs.concat([
    { label: 'Amazon Bedrock AgentCore', url: 'https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html' },
    { label: 'Strands Agents SDK', url: 'https://strandsagents.com/latest/' },
  ]),
  root: G('org', 'AWS Organization', 'tenant', {
    groups: [
      G('clients', 'Clients', 'external', { nodes: [N('users')] }),
      G('org-svc', 'Organization and security accounts', 'group', {
        cols: 3,
        nodes: [N('orgs'), N('idc'), N('cloudtrail'), N('guardduty'), N('securityhub'), N('budgets')],
      }),
      G('acct-agent', 'Account: Agent workload (Workloads OU)', 'account', {
        groups: [
          G('front', 'Front door', 'group', { nodes: [N('apigw'), N('waf'), N('cognito')] }),
          G('region', 'Region', 'region', {
            groups: [
              G('ac', 'Amazon Bedrock AgentCore', 'group', {
                cols: 3,
                nodes: [N('acruntime'), N('strands'), N('acgateway'), N('acmemory'), N('acidentity'), N('acobs'), N('aceval')],
              }),
              G('vpc', 'Workload VPC', 'network', {
                groups: [
                  G('sn-tools', 'private tool subnets', 'subnet', { nodes: [N('lambda', { label: 'Lambda tool functions' }), N('tools')] }),
                  G('sn-ep', 'endpoint subnets', 'subnet', { nodes: [N('vpce')] }),
                ],
              }),
              G('models', 'Models and data', 'group', {
                cols: 3,
                nodes: [N('bedrock'), N('guardrails'), N('kb'), N('s3'), N('ddb'), N('kms'), N('secrets'), N('ecr')],
              }),
              G('obs', 'Observability', 'group', { nodes: [N('cloudwatch'), N('appsignals')] }),
            ],
          }),
        ],
      }),
    ],
  }),
  edges: [
    E('e-users-apigw', 'users', 'apigw', 'HTTPS + JWT', 'network'),
    E('e-apigw-runtime', 'apigw', 'acruntime', 'InvokeAgentRuntime', 'agents'),
    E('e-runtime-strands', 'acruntime', 'strands', 'hosts session', 'agents'),
    E('e-strands-bedrock', 'strands', 'bedrock', 'Converse', 'ai'),
    E('e-bedrock-guard', 'bedrock', 'guardrails', 'apply guardrail', 'security', true),
    E('e-strands-memory', 'strands', 'acmemory', 'read and write memory', 'data'),
    E('e-strands-gateway', 'strands', 'acgateway', 'MCP tool calls', 'agents'),
    E('e-gateway-lambda', 'acgateway', 'lambda', 'invoke target', 'agents'),
    E('e-gateway-tools', 'acgateway', 'tools', 'OpenAPI / MCP target', 'agents'),
    E('e-identity-gateway', 'acidentity', 'acgateway', 'inbound and outbound auth', 'identity', true),
    E('e-cognito-identity', 'cognito', 'acidentity', 'IdP token', 'identity', true),
    E('e-strands-kb', 'strands', 'kb', 'Retrieve', 'data'),
    E('e-kb-s3', 'kb', 's3', 'documents', 'data', true),
    E('e-ecr-runtime', 'ecr', 'acruntime', 'agent image', 'agents', true),
    E('e-runtime-obs', 'acruntime', 'acobs', 'OpenTelemetry', 'observability'),
    E('e-obs-cw', 'acobs', 'cloudwatch', 'traces and metrics', 'observability'),
    E('e-eval-runtime', 'aceval', 'acruntime', 'sampled sessions', 'ai', true),
    E('e-vpce-bedrock', 'vpce', 'bedrock', 'PrivateLink', 'network', true),
    E('e-orgs-runtime', 'orgs', 'acruntime', 'SCP guardrails', 'governance', true),
  ],
  steps: [
    { n: 1, edge: 'e-users-apigw', text: 'A client calls API Gateway with a JWT from the IdP. WAF and throttling apply.' },
    { n: 2, edge: 'e-apigw-runtime', text: 'The API invokes AgentCore Runtime, which allocates an isolated microVM session.' },
    { n: 3, edge: 'e-runtime-strands', text: 'The Strands agent code starts inside the session using the agent workload identity.' },
    { n: 4, edge: 'e-strands-bedrock', text: 'The agent reasons with a Bedrock model. Guardrails screen input and output.' },
    { n: 5, edge: 'e-strands-memory', text: 'Short-term events and long-term memories are read from and written to AgentCore Memory.' },
    { n: 6, edge: 'e-strands-kb', text: 'The agent retrieves knowledge from Bedrock Knowledge Bases when grounding is needed.' },
    { n: 7, edge: 'e-strands-gateway', text: 'Tool calls go to AgentCore Gateway as MCP requests.' },
    { n: 8, edge: 'e-gateway-lambda', text: 'The gateway authorizes the call through AgentCore Identity and invokes the Lambda tool or external API.' },
    { n: 9, edge: 'e-runtime-obs', text: 'Traces and metrics stream to CloudWatch for debugging and evaluation.' },
  ],
};

// 4. AI gateway pattern
const aiGateway = {
  id: 'aws-ai-gateway',
  cloud: 'aws',
  name: 'AI gateway pattern',
  tagline: 'Central gateway account fronting Bedrock for many consumer accounts.',
  summary: 'AWS has no first-party AI gateway service, so this pattern builds one: an ECS Fargate gateway (for example LiteLLM, per the AWS multi-provider gateway guidance) behind API Gateway or an ALB with WAF. It authenticates consumers with JWTs, enforces per-key budgets and rate limits kept in DynamoDB, serves a semantic cache from ElastiCache, applies Bedrock Guardrails, and routes to Bedrock in the home Region with failover through cross-Region inference profiles. Usage records flow through Firehose to S3 for chargeback.',
  tags: ['gateway'],
  docs: sharedDocs.concat([{ label: 'Multi-provider generative AI gateway guidance', url: 'https://aws.amazon.com/solutions/guidance/multi-provider-generative-ai-gateway-on-aws/' }]),
  root: G('org', 'AWS Organization', 'tenant', {
    groups: [
      G('consumers', 'Consumer accounts (apps and agents)', 'external', {
        nodes: [N('users', { id: 'app-a', label: 'App team A account' }), N('users', { id: 'app-b', label: 'Agent team B account' })],
      }),
      G('org-svc', 'Organization services', 'group', { cols: 3, nodes: [N('orgs'), N('idc'), N('guardduty'), N('budgets')] }),
      G('acct-gw', 'Account: AI gateway (Infrastructure or Workloads OU)', 'account', {
        groups: [
          G('edge', 'Edge', 'group', { nodes: [N('apigw'), N('waf'), N('cognito')] }),
          G('region-a', 'Primary Region', 'region', {
            groups: [
              G('vpc', 'Gateway VPC', 'network', {
                groups: [
                  G('sn-gw', 'private gateway subnets (3 AZs)', 'subnet', { nodes: [N('aigw')] }),
                  G('sn-ep', 'endpoint subnets', 'subnet', { nodes: [N('vpce'), N('r53')] }),
                ],
              }),
              G('gw-data', 'Gateway data plane', 'group', { cols: 3, nodes: [N('elasticache'), N('ddb', { label: 'DynamoDB (keys, budgets)' }), N('secrets'), N('kms'), N('firehose'), N('s3', { label: 'S3 (usage records)' })] }),
              G('be-a', 'Model backends', 'group', { nodes: [N('bedrock'), N('guardrails'), N('xregion'), N('sagemaker', { label: 'SageMaker endpoint (custom model)' })] }),
              G('obs', 'Observability', 'group', { nodes: [N('cloudwatch')] }),
            ],
          }),
          G('region-b', 'Secondary Region', 'region', { nodes: [N('bedrock', { id: 'bedrock-b', label: 'Bedrock (failover Region)' })] }),
        ],
      }),
    ],
  }),
  edges: [
    E('e-a-apigw', 'app-a', 'apigw', 'HTTPS + JWT', 'network'),
    E('e-b-apigw', 'app-b', 'apigw', 'HTTPS + JWT', 'network'),
    E('e-apigw-aigw', 'apigw', 'aigw', 'VPC link', 'network'),
    E('e-cognito-apigw', 'cognito', 'apigw', 'JWT authorizer', 'identity', true),
    E('e-aigw-ddb', 'aigw', 'ddb', 'key budget and rate limit', 'governance'),
    E('e-aigw-cache', 'aigw', 'elasticache', 'semantic cache', 'data'),
    E('e-aigw-guard', 'aigw', 'guardrails', 'ApplyGuardrail', 'security', true),
    E('e-aigw-xregion', 'aigw', 'xregion', 'inference profile', 'ai'),
    E('e-xregion-bedrock', 'xregion', 'bedrock', 'primary Region', 'ai'),
    E('e-xregion-b', 'xregion', 'bedrock-b', 'cross-Region failover', 'ai'),
    E('e-aigw-sm', 'aigw', 'sagemaker', 'custom model route', 'ai', true),
    E('e-aigw-vpce', 'aigw', 'vpce', 'PrivateLink', 'network', true),
    E('e-aigw-firehose', 'aigw', 'firehose', 'usage records', 'observability'),
    E('e-firehose-s3', 'firehose', 's3', 'deliver', 'observability'),
    E('e-aigw-cw', 'aigw', 'cloudwatch', 'logs and metrics', 'observability', true),
    E('e-aigw-secrets', 'aigw', 'secrets', 'provider keys', 'security', true),
    E('e-budgets-s3', 'budgets', 's3', 'chargeback reports', 'governance', true),
    E('e-waf-apigw', 'waf', 'apigw', 'web ACL', 'security', true),
  ],
  steps: [
    { n: 1, edge: 'e-a-apigw', text: 'A consumer account calls the gateway with a JWT. Consumers never hold model access in their own accounts.' },
    { n: 2, edge: 'e-cognito-apigw', text: 'API Gateway validates the token with the JWT authorizer and WAF filters the request.' },
    { n: 3, edge: 'e-apigw-aigw', text: 'The request is forwarded over a VPC link to the gateway service on Fargate.' },
    { n: 4, edge: 'e-aigw-ddb', text: 'The gateway checks the virtual key budget and rate limit stored in DynamoDB.' },
    { n: 5, edge: 'e-aigw-cache', text: 'A semantic cache lookup may return a stored answer for similar prompts.' },
    { n: 6, edge: 'e-aigw-guard', text: 'Bedrock Guardrails are applied to the prompt and the response.' },
    { n: 7, edge: 'e-aigw-xregion', text: 'The gateway calls Bedrock through a cross-Region inference profile.' },
    { n: 8, edge: 'e-xregion-b', text: 'Under throttling or a regional issue, traffic is served from the secondary Region.' },
    { n: 9, edge: 'e-aigw-firehose', text: 'Token usage per consumer is streamed through Firehose to S3 for chargeback.' },
  ],
};

export const AWS_ZONES = [controlTower, genai, agentic, aiGateway];
