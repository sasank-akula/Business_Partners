using { API_BUSINESS_PARTNER as bp } from './external/API_BUSINESS_PARTNER.csn';

service mcpService @(path:'/mcps') {
    entity A_AddressEmailAddress as projection on bp.A_AddressEmailAddress;
}