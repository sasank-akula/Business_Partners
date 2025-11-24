# Consume Business Partner API in CAP

Download the EDMX file from https://api.sap.com/api/API_BUSINESS_PARTNER/overview (API Specification → EDMX) and place it inside `srv/external/`. Then run:

```bash
cds import srv/external/API_BUSINESS_PARTNER.edmx
Create srv/service.cds:

cds
Copy code
using { API_BUSINESS_PARTNER as external } from './external/API_BUSINESS_PARTNER';

service BusinessPartnerService @(path: '/api') {
    @readonly entity A_BusinessPartner as projection on external.A_BusinessPartner;
    @readonly entity A_BusinessPartnerAddress as projection on external.A_BusinessPartnerAddress;
}
Create srv/service.js:

javascript
Copy code
const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
    const bp = await cds.connect.to('API_BUSINESS_PARTNER');

    this.on('READ', 'A_BusinessPartner', req => bp.run(req.query));
    this.on('READ', 'A_BusinessPartnerAddress', req => bp.run(req.query));
});
Add credentials in package.json (URL from Configuration Details → Sandbox URL and API Key from the same page):

json

{
  "cds": {
    "requires": {
      "API_BUSINESS_PARTNER": {
        "kind": "rest",
        "credentials": {
          "url": "YOUR_SANDBOX_URL",
          "headers": {
            "apikey": "YOUR_API_KEY"
          }
        }
      }
    }
  }
}
Run the CAP service:

bash
Copy code
cds watch
Access the API:

bash

http://localhost:4004/api/A_BusinessPartner
Your CAP service is now consuming the Business Partner API from SAP API Business Hub.

