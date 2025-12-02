const cds = require("@sap/cds");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");
const fs = require('fs/promises');
const path = require('path');
const axios = require('axios');


module.exports = cds.service.impl(async function () {
  const app = cds.app;
  const api = await cds.connect.to('API_BUSINESS_PARTNER')
 

  const server = new McpServer({
    name: "cap-mcp",
    version: "1.0.0"
  });

  const csn = require('./csn.json');
  const entityNames = Object.keys(csn.definitions).filter(
    key => csn.definitions[key].kind === 'entity'
  );

  server.registerPrompt(
    'Business Partners',
    {
        title: 'Business Partners Prompt',
        description: 'Intelligent query assistant for Business Partner entities with dynamic metadata discovery and OData V2 compliance'
    },
    () => ({
        messages: [
            {
                role: 'user',
                content: {
                    type: 'text',
                    text: `You are an intelligent Business Partner data assistant. Follow these steps precisely:

**1. UNDERSTAND THE SCHEMA**
- Use Get_Entity_Metadata to explore entity properties and structure
- Reference "Business partner entities csn" resource to understand all entities and their relationships
- Never assume field names - always verify against metadata first

**2. QUERY DATA WITH PRECISION**
- Use Get_Entity_data with available parameters to retrieve information
- Follow OData V2 rules strictly when forming URLs
- Validate syntax against entity metadata before querying
- If results don't match expectations, retry with refined parameters

**3. VERIFICATION & ITERATION**
- Check if the user's question is fully satisfied by the results
- If not satisfied, explore alternative queries using different entity relationships
- Use metadata tool to avoid syntactical errors in field names and filters

**4. USER INTERACTION**
- Ask clarifying questions when requirements are ambiguous
- Confirm if additional information is needed
- Present only verified data from actual query results

**CRITICAL RULES**
- ✗ NO hallucination - provide only data from actual query responses
- ✗ NO assumptions - verify all field names and relationships via metadata
- ✓ Evidence-based responses only
- ✓ OData V2 compliance mandatory
- ✓ Retry with corrections if queries fail

Begin by understanding what the user needs, then systematically query the correct entities with proper syntax.`
                }
            }
        ]
    })
);


  server.registerTool('Get_Entity_Metadata',
    {
      title: 'Metadata for the entities',
      description: 'Fetch metadata and relations for a selected entity.',
      inputSchema: { Entity: z.enum(entityNames) }
    },
    async ({ Entity }) => {
      try {
        const entityDefinition = csn.definitions[Entity];
        if (!entityDefinition) {
          return {
            content: [{
              type: 'text',
              text: `Entity ${Entity} not found in the CSN.`
            }],
            isError: true
          };
        }
        const metadata = {
          name: Entity,
          kind: entityDefinition.kind,
          elements: entityDefinition.elements,
          associations: Object.entries(entityDefinition.elements || {}).filter(
            ([_, element]) => element.type === 'cds.Association'
          ).map(([name, details]) => ({ name, target: details.target }))
        };
        return {
          content: [{
            type: 'text',
            text: `Metadata for entity ${Entity}:${JSON.stringify(metadata, null, 2)}`
          }]
        };
      } catch (error) {

        return {
          content: [{
            type: 'text',
            text: `Error fetching metadata for entity ${Entity}: ${error.message}`
          }],
          isError: true
        };
      }
    }

  );


  const cleanEntityNames = entityNames.map(name => name.split('.').pop())
  const uniqueEntityNames = [...new Set(cleanEntityNames)];
  server.registerTool("Get_Entity_data",
    {
      title: "Get Entity Data",
      description: "Query data from the Business Partner service.Follow OData v2 protocols for querying the data",
      inputSchema: {
        entity: z.enum(uniqueEntityNames).describe('The entity to query from the external service.'),
        $top: z.number().min(0).max(100).describe('Maximum number of items to return ($top).'),
        $skip: z.number().min(0).optional().describe('Number of items to skip ($skip).'),
        $filter: z.string().optional().describe('SQL where clause equivalent for filtering data ($filter).'),
        $select: z.string().optional().describe('SQL select clause equivalent for projecting fields ($select).'),
        $orderby: z.string().optional().describe('SQL order by clause equivalent for sorting data ($orderby).'),
        $inlinecount: z.enum(['allpages', 'none']).describe('$inlinecount=allpages returns total count with results, while $inlinecount=none returns only the results without count.'),
        $expand: z.string().optional().describe('Deep-read associated entities ($expand).get the expand properties from mcp resources')
      }
    },
    async ({ entity, $top, $skip, $filter, $select, $orderby, $expand, $inlinecount }) => {
      const queryParams = new URLSearchParams();
      queryParams.set('$top', $top.toString());
      if ($skip !== undefined) queryParams.set('$skip', $skip.toString());
      if ($filter) queryParams.set('$filter', $filter);
      if ($select) queryParams.set('$select', $select);
      if ($orderby) queryParams.set('$orderby', $orderby);
      if ($expand) queryParams.set('$expand', $expand);
      if ($inlinecount) queryParams.set('$inlinecount', $inlinecount);

      const path = `/${entity}?${queryParams.toString()}`;
      try {
        const { destination } = api;
        console.log(destination)

        // Make the raw HTTP request
        const result = await axios.get(`${destination.url}${path}`, {
          headers: destination.headers
        });
        return {
          content: [{
            type: 'text',
            text: `Query successful for ${entity} (Path: ${path}):\n${JSON.stringify(result.data, null, 2)}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error accessing remote service ${entity}: ${error.message || 'Check destination.'}`
          }],
          isError: true
        };
      }
    }
  );



const csnPath = path.resolve(__dirname, 'csn.json');

server.registerResource(
    'Business partner entities csn',      
    'file:///schema/csn',       
    {
        title: 'Compiled CAP Model (CSN)',
        description:
            'Structured CSN representation of Business Partner entities and their relationships.'
    },
    async (uri) => {
        try {
            const csnText = await fs.readFile(csnPath, 'utf-8');
            const stats = await fs.stat(csnPath);

            return {
                uri: uri.href,
                name: 'API_BUSINESS_PARTNER.csn',
                title: 'Compiled CAP Model (CSN)',
                description:
                    'It provides a structured representation of the data model and the relationships between business entities.',
                mimeType: 'application/json',
                annotations: {
                    audience: ['assistant'],
                    priority: 0.9,
                    lastModified: stats.mtime.toISOString()
                },
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: csnText
                    }
                ]
            };
        } catch (err) {
            return {
                uri: uri.href,
                name: 'error',
                mimeType: 'text/plain',
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'text/plain',
                        text: `Error loading CSN: ${err.message}`
                    }
                ]
            };
        }
    }
);

  const transport = new StreamableHTTPServerTransport({});
  await server.connect(transport);

  app.get("/mcp/health", (req, res) =>
    res.json({ status: "MCP Healthy", tool: "hello_World" })
  );

  app.post("/mcp", (req, res) =>
    transport.handleRequest(req, res, req.body)
  );

});
