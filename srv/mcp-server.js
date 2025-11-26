const cds = require("@sap/cds");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const { z } = require("zod");


module.exports = cds.service.impl(async function () {

  const app = cds.app;
  const api = cds.connect.to('API_BUSINESS_PARTNER')
  
   const server = new McpServer({
    name: "cap-mcp",
    version: "1.0.0"
  });


server.tool(
    "Get_Entity_data", 
    "Queries data from the BUsiness partner service via an external OData-v2 API.Follow OData v2 protocols for querying the data. Use this tool to **retrieve specific data records**, **apply complex filtering**, **sort results**, or perform **data aggregation** (using $apply). All standard OData v4 query parameters are supported.", 
    {
        entity:  z.enum(['A_BusinessPartner']).describe('The entity to query from the external service.'),
        $top: z.number().min(1).max(100).default(5).describe('Maximum number of items to return ($top).'),
        $skip: z.number().min(0).optional().describe('Number of items to skip ($skip).'),
        $filter: z.string().optional().describe('SQL where clause equivalent for filtering data ($filter).'),
        $select: z.string().optional().describe('SQL select clause equivalent for projecting fields ($select).'),
        $orderby: z.string().optional().describe('SQL order by clause equivalent for sorting data ($orderby).'),
        $count: z.boolean().optional().describe('Include the total number of rows in the result ($count).'),
        $apply: z.string().optional().describe('For data aggregation using aggregate functions ($apply).'),
        $expand: z.string().optional().describe('Deep-read associated entities ($expand).'),
        $search: z.string().optional().describe('Search in text elements ($search).'),
        $value: z.boolean().optional().describe('If true, retrieves single row/value ($value).')
    },
    async ({ entity, $top, $skip, $filter, $select, $orderby, $count, $apply, $expand, $search, $value }) => {

        // Use URLSearchParams to safely construct the query string
        const queryParams = new URLSearchParams();

        // 1. Mandatory Parameters (used $top, $skip from arguments)
        queryParams.set('$top', $top.toString()); 
        if ($skip !== undefined) {
            queryParams.set('$skip', $skip.toString());
        }

        // 2. Optional String Parameters (check for existence and set)
        if ($filter) queryParams.set('$filter', $filter);
        if ($select) queryParams.set('$select', $select);
        if ($orderby) queryParams.set('$orderby', $orderby);
        if ($apply) queryParams.set('$apply', $apply);
        if ($expand) queryParams.set('$expand', $expand);
        if ($search) queryParams.set('$search', $search);

        // 3. Optional Boolean Parameters (set only if true)
        if ($count === true) queryParams.set('$count', 'true');
        // Note: $value often requires a specific path structure, but for general use, 
        // passing it as a query parameter is sufficient.
        if ($value === true) queryParams.set('$value', 'true'); 

        // Construct the final path
        const path = `/${entity}?${queryParams.toString()}`;

        try {
            const result = await api.send({
                method: "GET",
                path: path
            });
            
            return {
                content: [{
                    type: 'text',
                    text: `Query successful for ${entity} (Path: ${path}):\n${JSON.stringify(result, null, 2)}`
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



 
  const transport = new StreamableHTTPServerTransport({});
  await server.connect(transport);


  app.get("/mcp/health", (req, res) =>
    res.json({ status: "MCP Healthy", tool: "hello_World" })
  );

  app.post("/mcp", (req, res) =>
    transport.handleRequest(req, res, req.body)
  );

});
