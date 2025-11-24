const cds = require('@sap/cds')

module.exports=  async function () {
    const api = cds.connect.to('API_BUSINESS_PARTNER')
    this.on('READ','A_AddressEmailAddress',async(req)=>{
       return  (await api).run(req.query);
    })
}