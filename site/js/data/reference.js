// Generated reference diagrams copied from akashtalole/archify-azure and akashtalole/archify-aws (MIT).
// Each entry has site/reference/<cloud>/<file>.html (self-contained viewer) and <file>.svg.
export const REFERENCE = {
  "azure": [
    {
      "file": "agent-tool-call.sequence",
      "title": "Agent tool call with content safety and approval"
    },
    {
      "file": "clinical-notes.dataflow",
      "title": "Clinical notes pipeline"
    },
    {
      "file": "dynamics365-fabric-analytics-architecture",
      "title": "Dynamics 365 Business Central and customer engagement apps: operational data to Microsoft Fabric analytics"
    },
    {
      "file": "dynamics365-fabric-analytics-data-mirroring.dataflow",
      "title": "Dynamics 365 data to Fabric analytics: three ways in, one lakehouse"
    },
    {
      "file": "enterprise-agentic-copilot-architecture",
      "title": "Claims and customer operations: Copilot Studio, Power Automate, Azure AI Foundry and Microsoft Fabric"
    },
    {
      "file": "enterprise-agentic-copilot-claim-run.sequence",
      "title": "Claim question to approved payout across Copilot Studio, Power Automate, Foundry and Fabric"
    },
    {
      "file": "enterprise-agentic-copilot-data-platform.dataflow",
      "title": "Claims data platform on Microsoft Fabric feeding agents and reports"
    },
    {
      "file": "genai-rag",
      "title": "RAG chat assistant on Azure OpenAI"
    },
    {
      "file": "multi-agent-foundry-fabric-copilot",
      "title": "Multi-agent assistant: Copilot Studio, Azure AI Foundry and Microsoft Fabric"
    },
    {
      "file": "product-catalog-search",
      "title": "Enterprise product catalog search on Azure"
    },
    {
      "file": "serverless-api",
      "title": "Serverless API with asynchronous processing"
    },
    {
      "file": "three-tier",
      "title": "Highly available three-tier web application"
    }
  ],
  "aws": [
    {
      "file": "agent-tool-call",
      "title": "Agent tool call through AgentCore Gateway and Policy"
    },
    {
      "file": "clinical-notes",
      "title": "Clinical notes ingestion and retrieval pipeline"
    },
    {
      "file": "compliance-agentcore-architecture",
      "title": "Compliance review assistant on Amazon Bedrock AgentCore"
    },
    {
      "file": "compliance-agentcore-review-run",
      "title": "One review run on AgentCore: parallel checks, human decision, policy-gated final decision"
    },
    {
      "file": "compliance-architecture",
      "title": "Compliance review assistant: 100 checks per document, human-in-the-loop on AWS"
    },
    {
      "file": "compliance-lifecycle",
      "title": "Check-library lifecycle: author, evaluate, human approval, deploy, monitor"
    },
    {
      "file": "compliance-review-run",
      "title": "One document review: 100 checks, then a human decision where needed"
    },
    {
      "file": "genai-rag",
      "title": "RAG chat assistant on Amazon Bedrock"
    },
    {
      "file": "healthcare-agentcore-services",
      "title": "Healthcare agentic platform: Amazon Bedrock AgentCore shared services and use-case onboarding"
    },
    {
      "file": "healthcare-agentic-platform",
      "title": "Healthcare enterprise agentic AI platform on AWS"
    },
    {
      "file": "healthcare-governance",
      "title": "Healthcare agentic platform: multi-account governance and data foundation"
    },
    {
      "file": "product-catalog-search",
      "title": "Enterprise product catalog search on AWS"
    },
    {
      "file": "serverless-api",
      "title": "Serverless REST API with asynchronous processing"
    },
    {
      "file": "three-tier",
      "title": "Highly available three-tier web application"
    }
  ]
};

export function referenceKind(file) {
  if (file.endsWith(".sequence") || file.endsWith("-run") || file === "agent-tool-call") return "Sequence";
  if (file.endsWith(".dataflow") || file.endsWith("lifecycle") || file === "clinical-notes") return "Data flow";
  return "Architecture";
}
