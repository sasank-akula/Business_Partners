using { API_BUSINESS_PARTNER as bp } from './external/API_BUSINESS_PARTNER.csn';


service PartnerService@(path:'/partners'){
    entity Foo as projection on bp.A_SupplierWithHoldingTax;
    entity A_BusinessPartner                as projection on bp.A_BusinessPartner;
    entity A_BusinessPartnerAddress         as projection on bp.A_BusinessPartnerAddress;
    entity A_AddressEmailAddress            as projection on bp.A_AddressEmailAddress;
    entity A_AddressPhoneNumber             as projection on bp.A_AddressPhoneNumber;
    entity A_AddressFaxNumber               as projection on bp.A_AddressFaxNumber;
    entity A_AddressHomePageURL             as projection on bp.A_AddressHomePageURL;
  

    entity A_BusinessPartnerBank            as projection on bp.A_BusinessPartnerBank;
    entity A_BusinessPartnerContact         as projection on bp.A_BusinessPartnerContact;
    entity A_BPContactToAddress             as projection on bp.A_BPContactToAddress;
    entity A_BPContactToFuncAndDept         as projection on bp.A_BPContactToFuncAndDept;

    entity A_BusinessPartnerRole            as projection on bp.A_BusinessPartnerRole;
    entity A_BusinessPartnerTaxNumber       as projection on bp.A_BusinessPartnerTaxNumber;

    entity A_BuPaIndustry                   as projection on bp.A_BuPaIndustry;


}