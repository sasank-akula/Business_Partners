const cds = require('@sap/cds')

module.exports = async function () {
    const api = cds.connect.to('API_BUSINESS_PARTNER')

    this.on('READ', '*', async (req) => {
        console.log(req)
        return (await api).run(req.query);
    })


    
}